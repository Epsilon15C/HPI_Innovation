"""Root-owned EC2 release controller. GitHub cannot select a shell command."""
import fcntl
import hashlib
import json
import os
import subprocess
import sys
import tarfile
from datetime import datetime, timezone
from pathlib import Path
from release import BUCKET, REGION, REGISTRY, deploy_window, validate_manifest, validate_pointer

def run(command, **options):
    return subprocess.run(command,check=True,**options)

class Paths:
    def __init__(self,home=Path('/opt/hpi'),etc=Path('/etc/hpi'),data=Path('/var/lib/hpi'),backups=Path('/var/backups/hpi')):
        self.home,self.etc,self.data,self.backups=home,etc,data,backups

def compose(paths,release):
    return ['docker','compose','--project-name','hpi-informes-pilot',
            '--env-file',str(paths.etc/'runtime.env'),'--env-file',str(release/'images.env'),
            '-f',str(release/'compose.yaml')]

def unpack(bundle,destination,pointer):
    validate_pointer(pointer)
    if hashlib.sha256(bundle.read_bytes()).hexdigest()!=pointer['sha256']:
        raise ValueError('Bundle checksum mismatch')
    with tarfile.open(bundle,'r:gz') as archive:
        members=archive.getmembers()
        if len(members)!=2 or {m.name for m in members}!={'manifest.json','compose.yaml'} or any(not m.isfile() or m.size>100_000 for m in members):
            raise ValueError('Unexpected bundle members')
        manifest=validate_manifest(json.load(archive.extractfile('manifest.json')))
        if any(manifest[key]!=pointer[key] for key in ('commit','runId')):
            raise ValueError('Manifest identity mismatch')
        destination.mkdir(parents=True,exist_ok=True,mode=0o700)
        for member in members:
            target=destination/member.name
            if target.is_symlink():
                raise ValueError('Symlink in release directory')
            target.write_bytes(archive.extractfile(member).read())
            target.chmod(0o600)
    return manifest

def apply_release(paths,directory,manifest,execute=run):
    """Freeze writers and back up before migrations; fail closed on unhealthy release."""
    manifest=validate_manifest(manifest)
    current=paths.home/'current'
    previous=current.resolve() if current.is_symlink() else None
    (directory/'images.env').write_text(''.join('HPI_'+key.upper()+'_IMAGE='+value+'\n' for key,value in manifest['images'].items()))
    (directory/'images.env').chmod(0o600)
    candidate=compose(paths,directory)
    execute(candidate+['config','--quiet'])
    execute(candidate+['pull','--quiet'])
    changed=False
    try:
        if previous:
            old=compose(paths,previous)
            execute(old+['stop','-t','120','web','api','rag-worker'])
            execute(old+['up','-d','--wait','--wait-timeout','120','db'])
            stamp=datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
            backup=paths.backups/stamp
            backup.mkdir(parents=True,mode=0o700)
            with (backup/'database.dump').open('wb') as output:
                execute(old+['exec','-T','db','pg_dump','-U','hpi_local','-d','hpi_local','-Fc','--no-owner'],stdout=output)
            execute(['tar','-czf',str(backup/'files.tar.gz'),'-C',str(paths.data/'data'),'.'])
            (backup/'receipt.json').write_text(json.dumps({'previous':previous.name,'next':directory.name,'commit':manifest['commit']}))
            execute(['aws','s3','cp',str(backup),'s3://'+BUCKET+'/backups/'+stamp+'/',
                     '--recursive','--sse','AES256','--only-show-errors','--region',REGION])
        # Web is stopped until backend, migrations and the embedding service are healthy.
        execute(candidate+['up','-d','--wait','--wait-timeout','900','db','api','vectorizer','rag-worker'])
        execute(candidate+['exec','-T','api','node','-e',
            "fetch('http://127.0.0.1:3000/api/local/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"])
        execute(candidate+['up','-d','--wait','--wait-timeout','120','web'])
        execute(['curl','--fail','--silent','--output','/dev/null','http://127.0.0.1:5183/ingreso/'])
        pending=paths.home/'current.next'
        pending.unlink(missing_ok=True)
        pending.symlink_to(directory)
        pending.replace(current)
        changed=True
        execute(['systemctl','start','hpi.service'])
        (directory/'SUCCESS.json').write_text(json.dumps({'commit':manifest['commit'],'runId':manifest['runId'],'images':manifest['images']}))
    except Exception:
        # Do not drop a DB or silently reverse an unknown migration.
        try:
            execute(candidate+['stop','-t','120','web','api','rag-worker'])
        finally:
            if changed:
                current.unlink(missing_ok=True)
                if previous:
                    current.symlink_to(previous)
            (directory/'FAILED').write_text('Deployment failed; writers stopped; inspect backups before recovery.\n')
        raise

def main(commit,run_id,digest):
    pointer=validate_pointer({'commit':commit,'runId':run_id,'sha256':digest})
    if os.geteuid()!=0:
        raise RuntimeError('Root controller required')
    if not deploy_window(datetime.now(timezone.utc)):
        raise RuntimeError('Outside deployment window; keep pending until morning')
    paths=Paths()
    with (paths.home/'deploy.lock').open('w') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        # Refresh even on replay, so a missing local image can be pulled safely.
        token=run(['aws','ecr','get-login-password','--region',REGION],capture_output=True,text=True).stdout
        run(['docker','login','--username','AWS','--password-stdin',REGISTRY],input=token,text=True,stdout=subprocess.DEVNULL)
        release_dir=paths.home/'releases'/(commit+'-'+run_id)
        if (release_dir/'SUCCESS.json').exists() and (paths.home/'current').resolve()==release_dir:
            run(compose(paths,release_dir)+['up','-d','--wait','--wait-timeout','900'])
            print(json.dumps({'status':'already-current','commit':commit}))
            return
        incoming=paths.home/'incoming'
        incoming.mkdir(exist_ok=True,mode=0o700)
        bundle=incoming/(commit+'-'+run_id+'.tar.gz')
        run(['aws','s3','cp','s3://'+BUCKET+'/releases/'+commit+'/'+run_id+'.tar.gz',str(bundle),'--only-show-errors','--region',REGION])
        manifest=unpack(bundle,release_dir,pointer)
        apply_release(paths,release_dir,manifest)
        print(json.dumps({'status':'deployed','commit':commit,'runId':run_id}))

if __name__=='__main__':
    if len(sys.argv)!=4:
        raise SystemExit('Expected commit, run id, bundle sha256')
    main(*sys.argv[1:])
