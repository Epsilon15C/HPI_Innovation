import importlib.util
import json
import sys
import os
import tarfile
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path

def module(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name+'.py'))
    value = importlib.util.module_from_spec(spec)
    sys.modules[name] = value
    spec.loader.exec_module(value)
    return value

release = module('release')
cicd = module('cicd_stack')
setup = module('setup_host')
if sys.platform=='linux':
    host = module('deploy_host')

class ReleaseContract(unittest.TestCase):
    def test_pack_only_public_manifest_and_compose(self):
        with tempfile.TemporaryDirectory(dir=release.test_tmp()) as folder:
            root=Path(folder)
            compose=root/'compose.yaml'
            compose.write_text('services: {}', encoding='utf-8')
            images={s:release.REGISTRY+'/hpi/'+s+'@sha256:'+'a'*64 for s in release.SERVICES}
            result=release.package('b'*40,'123-1',images,compose,root/'out.tar.gz')
            with tarfile.open(root/'out.tar.gz') as archive:
                self.assertEqual(sorted(archive.getnames()), ['compose.yaml','manifest.json'])
                self.assertEqual(json.load(archive.extractfile('manifest.json'))['images'], images)
            self.assertEqual(len(result['sha256']),64)
            with self.assertRaises(ValueError):
                release.package('../bad','123-1',images,compose,root/'bad.tar.gz')
            images['web']='foreign.example/web:latest'
            with self.assertRaises(ValueError):
                release.package('b'*40,'123-1',images,compose,root/'bad.tar.gz')

    def test_deploy_window_peru_and_cutoff(self):
        for hour,minute,expected in [(10,59,False),(11,0,True),(2,39,True),(2,40,False),(3,0,False)]:
            self.assertEqual(release.deploy_window(datetime(2026,10,28,hour,minute,tzinfo=timezone.utc)), expected)
        with self.assertRaises(ValueError):
            release.validate_pointer({'commit':'x; shutdown','runId':'1','sha256':'a'*64})

class CicdPermissions(unittest.TestCase):
    def test_main_oidc_only_and_scoped_deploy(self):
        t=cicd.build_template('real-instance-role')
        r=t['Resources']
        trust=r['GitHubRole']['Properties']['AssumeRolePolicyDocument']['Statement'][0]
        claims=trust['Condition']['StringEquals']
        self.assertEqual(claims['token.actions.githubusercontent.com:sub'], 'repo:Epsilon15C@164443389/HPI_Innovation@1421378208:ref:refs/heads/main')
        statements=r['GitHubRole']['Properties']['Policies'][0]['PolicyDocument']['Statement']
        send=[s for s in statements if 'ssm:SendCommand' in s['Action']][0]
        self.assertEqual(len(send['Resource']),2)
        self.assertNotIn('AWS-RunShellScript', json.dumps(send))
        self.assertIn('i-0fa2da4f23fb64c84',json.dumps(send))
        self.assertFalse(any(a.startswith('ec2:Start') or a.startswith('ec2:Stop') for s in statements for a in s['Action']))
        reads=[s for s in statements if 's3:GetObject' in s['Action']]
        self.assertNotIn('backups/',json.dumps(reads))

class PrivateHostConfiguration(unittest.TestCase):
    def test_host_secrets_valid_and_never_overwritten(self):
        with tempfile.TemporaryDirectory(dir=release.test_tmp()) as folder:
            root=Path(folder)
            (root/'auth').mkdir()
            code=setup.SECRET_SETUP.replace('/etc/hpi',root.as_posix())
            previous=os.umask(0o077)
            try:
                exec(code,{})
                values=(root/'runtime.env').read_text().splitlines()
                self.assertEqual([line.split('=')[0] for line in values],['HPI_DB_PASSWORD','HPI_RAG_ADMIN_KEY','PUBLIC_BASE_URL'])
                before=(root/'auth/worker.json').read_bytes()
                credentials=(root/'worker-credentials.json').read_bytes()
                exec(code,{})
                self.assertEqual(before,(root/'auth/worker.json').read_bytes())
                self.assertEqual(credentials,(root/'worker-credentials.json').read_bytes())
            finally:
                os.umask(previous)

@unittest.skipUnless(sys.platform=='linux','EC2 release controller uses Linux flock/symlinks')
class HostDeployment(unittest.TestCase):
    def exercise(self,fail_health):
        with tempfile.TemporaryDirectory(dir=release.test_tmp()) as folder:
            root=Path(folder)
            paths=host.Paths(root/'home',root/'etc',root/'data',root/'backups')
            paths.home.mkdir()
            previous=paths.home/'old'
            previous.mkdir()
            (paths.home/'current').symlink_to(previous)
            candidate=paths.home/'new'
            candidate.mkdir()
            (candidate/'compose.yaml').write_text('services: {}')
            manifest={'schemaVersion':1,'commit':'b'*40,'runId':'123-1',
                'images':{s:release.REGISTRY+'/hpi/'+s+'@sha256:'+'a'*64 for s in release.SERVICES}}
            calls=[]
            def execute(command,**kwargs):
                calls.append(command)
                if 'pg_dump' in command:
                    kwargs['stdout'].write(b'private-backup')
                if fail_health and '900' in command:
                    raise RuntimeError('Health failed')
            if fail_health:
                with self.assertRaises(RuntimeError):
                    host.apply_release(paths,candidate,manifest,execute)
                self.assertEqual((paths.home/'current').resolve(),previous)
                self.assertTrue((candidate/'FAILED').exists())
                self.assertFalse((candidate/'SUCCESS.json').exists())
            else:
                host.apply_release(paths,candidate,manifest,execute)
                self.assertEqual((paths.home/'current').resolve(),candidate)
                self.assertTrue((candidate/'SUCCESS.json').exists())
            dumps=list(paths.backups.glob('*/database.dump'))
            self.assertEqual(len(dumps),1)
            self.assertEqual(dumps[0].read_bytes(),b'private-backup')
            dump_index=next(i for i,c in enumerate(calls) if 'pg_dump' in c)
            upload_index=next(i for i,c in enumerate(calls) if c[:3]==['aws','s3','cp'])
            start_index=next(i for i,c in enumerate(calls) if '900' in c)
            self.assertLess(dump_index,upload_index)
            self.assertLess(upload_index,start_index)
            self.assertFalse(any('dropdb' in c or 'down' in c for c in calls))
    def test_success_only_after_backup_and_health(self):
        self.exercise(False)
    def test_health_failure_does_not_replace_current(self):
        self.exercise(True)

if __name__ == '__main__':
    unittest.main()
