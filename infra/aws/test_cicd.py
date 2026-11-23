import importlib.util
import hashlib
import io
import json
import sys
import os
import tarfile
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from subprocess import TimeoutExpired
from unittest.mock import patch

def module(name):
    spec = importlib.util.spec_from_file_location(name, Path(__file__).with_name(name+'.py'))
    value = importlib.util.module_from_spec(spec)
    sys.modules[name] = value
    spec.loader.exec_module(value)
    return value

release = module('release')
cicd = module('cicd_stack')
setup = module('setup_host')
fixture = module('ci_fixture')
dispatch = module('dispatch_deploy')
publisher = module('publish_release')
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

class RunnerDeployment(unittest.TestCase):
    def test_direct_deployment_cannot_use_another_runs_release(self):
        pointer={'commit':'a'*40,'runId':'100-1','sha256':'b'*64}
        with tempfile.TemporaryDirectory(dir=release.test_tmp()) as folder:
            path=Path(folder)/'pointer.json'
            path.write_text(json.dumps(pointer))
            self.assertEqual(dispatch.direct_pointer(path,'a'*40,'100-1'),pointer)
            with self.assertRaisesRegex(ValueError,'ejecución'):
                dispatch.direct_pointer(path,'c'*40,'101-1')

    def test_reads_retry_the_same_command_until_success(self):
        states=[TimeoutExpired('aws',1),{'Status':'InProgress'},{'Status':'Success','ResponseCode':0}]
        with patch.object(dispatch,'aws',side_effect=states) as aws, patch.object(dispatch.time,'sleep'):
            dispatch.wait_for_command('cmd-123')
        self.assertEqual(aws.call_count,3)
        for args,_ in aws.call_args_list:
            self.assertIn('cmd-123',args)

    def test_timeout_names_the_command_without_dispatching_again(self):
        with patch.object(dispatch,'aws') as aws:
            with self.assertRaisesRegex(RuntimeError,'cmd-123'):
                dispatch.wait_for_command('cmd-123',wait_seconds=0)
        aws.assert_not_called()

    def test_publication_requires_tested_image_ids_of_this_commit(self):
        with tempfile.TemporaryDirectory(dir=release.test_tmp()) as folder:
            path=Path(folder)/'images.json'
            images={name:'sha256:'+'a'*64 for name in release.SERVICES}
            path.write_text(json.dumps({'commit':'b'*40,'images':images}))
            self.assertEqual(publisher.read_tested_images(path,'b'*40),images)
            with self.assertRaisesRegex(ValueError,'commit'):
                publisher.read_tested_images(path,'c'*40)
            images['web']='hpi-web:untested'
            path.write_text(json.dumps({'commit':'b'*40,'images':images}))
            with self.assertRaisesRegex(ValueError,'web'):
                publisher.read_tested_images(path,'b'*40)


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

class JwtHostUpgrade(unittest.TestCase):
    def test_legacy_identity_is_preserved_when_signing_key_is_added(self):
        with tempfile.TemporaryDirectory(dir=release.test_tmp()) as folder:
            root=Path(folder);(root/'auth').mkdir()
            identity={'username':'existing','salt':'a'*64,'hash':'b'*128}
            (root/'auth/worker.json').write_text(json.dumps(identity))
            code=setup.SECRET_SETUP.replace('/etc/hpi',root.as_posix())
            exec(code,{})
            upgraded=json.loads((root/'auth/worker.json').read_text())
            self.assertEqual({k:upgraded[k] for k in identity},identity)
            self.assertRegex(upgraded['jwtKey'],r'^[a-f0-9]{64}$')
            before=(root/'auth/worker.json').read_bytes();exec(code,{})
            self.assertEqual(before,(root/'auth/worker.json').read_bytes())

class CiInputIsolation(unittest.TestCase):
    def test_cannot_target_working_data(self):
        with tempfile.TemporaryDirectory(dir=release.test_tmp()) as folder:
            destination=Path(folder)/'data'
            with self.assertRaises(ValueError):
                fixture.prepare(destination)
            self.assertFalse(destination.exists())
    def test_isolated_mounts_do_not_create_a_seed_or_credentials(self):
        with tempfile.TemporaryDirectory(dir=release.test_tmp()) as folder:
            root=Path(folder)/'ci-fixture'
            target=fixture.prepare(root)
            volumes=json.loads(target.read_text())['services']['api']['volumes']
            self.assertEqual([mount['target'] for mount in volumes],['/data','/run/hpi-auth'])
            self.assertTrue(all(mount['read_only'] for mount in volumes))
            self.assertEqual(list((root/'data').iterdir()),[])
            self.assertEqual(list((root/'auth').iterdir()),[])

@unittest.skipUnless(sys.platform=='linux','EC2 release controller uses Linux flock/symlinks')
class HostDeployment(unittest.TestCase):
    def test_bad_bundle_does_not_extract(self):
        with tempfile.TemporaryDirectory(dir=release.test_tmp()) as folder:
            root=Path(folder)
            bundle=root/'bundle.tar.gz'
            bundle.write_bytes(b'untrusted archive')
            with self.assertRaisesRegex(ValueError,'checksum'):
                host.unpack(bundle,root/'unpacked',{'commit':'b'*40,'runId':'123-1','sha256':'0'*64})
            self.assertFalse((root/'unpacked').exists())
    def test_archive_traversal_rejected(self):
        with tempfile.TemporaryDirectory(dir=release.test_tmp()) as folder:
            root=Path(folder)
            bundle=root/'bundle.tar.gz'
            with tarfile.open(bundle,'w:gz') as archive:
                member=tarfile.TarInfo('../outside')
                member.size=4
                archive.addfile(member,io.BytesIO(b'test'))
            with self.assertRaisesRegex(ValueError,'members'):
                host.unpack(bundle,root/'unpacked',{'commit':'b'*40,'runId':'123-1','sha256':hashlib.sha256(bundle.read_bytes()).hexdigest()})
            self.assertFalse((root/'outside').exists())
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
