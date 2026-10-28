"""Create a public-code-only SSM bootstrap payload; secrets are generated on EC2."""
import base64
import hashlib
import io
import json
import tarfile
from pathlib import Path
from release import BUCKET,INSTANCE,REGION

COMPOSE_VERSION='v5.6.1'
COMPOSE_SHA='47737f4236e6d3ccea7291995203f8f018058783b4c3a9469119811a0b5db8c0'
UNIT='''[Unit]
Description=HPI Docker application
After=docker.service network-online.target
Requires=docker.service
Wants=network-online.target
ConditionPathExists=/opt/hpi/current/compose.yaml
[Service]
Type=oneshot
RemainAfterExit=yes
WorkingDirectory=/opt/hpi
ExecStart=/usr/bin/docker compose --project-name hpi-informes-pilot --env-file /etc/hpi/runtime.env --env-file /opt/hpi/current/images.env -f /opt/hpi/current/compose.yaml up -d --wait --wait-timeout 900
ExecStop=/usr/bin/docker compose --project-name hpi-informes-pilot --env-file /etc/hpi/runtime.env --env-file /opt/hpi/current/images.env -f /opt/hpi/current/compose.yaml stop -t 120
TimeoutStartSec=1000
TimeoutStopSec=180
[Install]
WantedBy=multi-user.target
'''
SECRET_SETUP='''import hashlib,json,secrets,os
from pathlib import Path
os.umask(0o077)
config=Path('/etc/hpi/runtime.env')
if not config.exists():
    config.write_text('HPI_DB_PASSWORD='+secrets.token_hex(32)+'\\nHPI_RAG_ADMIN_KEY='+secrets.token_hex(32)+'\\nPUBLIC_BASE_URL=http://127.0.0.1:5183\\n')
auth=Path('/etc/hpi/auth/worker.json')
if not auth.exists():
    password=secrets.token_urlsafe(30)
    salt=secrets.token_hex(32)
    value={'schemaVersion':1,'username':'admin@hpimanufacturing','role':'admin','jwtKey':secrets.token_hex(32),'salt':salt,'hash':hashlib.scrypt(password.encode(),salt=salt.encode(),n=32768,r=8,p=1,dklen=64,maxmem=64*1024*1024).hex()}
    auth.write_text(json.dumps(value))
    Path('/etc/hpi/worker-credentials.json').write_text(json.dumps({'username':'admin@hpimanufacturing','password':password}))
else:
    value=json.loads(auth.read_text())
    if not value.get('jwtKey'):
        value['jwtKey']=secrets.token_hex(32)
        auth.write_text(json.dumps(value))
for p in (config,auth,Path('/etc/hpi/worker-credentials.json')):
    if p.exists(): p.chmod(0o600)
'''

def build(directory):
    directory.mkdir(parents=True,exist_ok=True)
    bundle=directory/'host-bootstrap.tar.gz'
    with tarfile.open(bundle,'w:gz') as archive:
        for name in ('release.py','deploy_host.py'):
            data=Path(__file__).with_name(name).read_bytes()
            member=tarfile.TarInfo(name);member.size=len(data);member.mode=0o600
            archive.addfile(member,io.BytesIO(data))
    digest=hashlib.sha256(bundle.read_bytes()).hexdigest()
    key='releases/bootstrap/'+digest+'.tar.gz'
    unit64=base64.b64encode(UNIT.encode()).decode()
    secrets64=base64.b64encode(SECRET_SETUP.encode()).decode()
    script=[
        'set -eu',
        'umask 077',
        'command -v aws >/dev/null; command -v python3 >/dev/null',
        'install -d -m 0700 /opt/hpi/bin /opt/hpi/releases /opt/hpi/incoming /etc/hpi/auth /var/lib/hpi/data /var/lib/hpi/imports /var/lib/hpi/models /var/backups/hpi',
        'aws s3 cp s3://'+BUCKET+'/'+key+' /opt/hpi/host-bootstrap.tar.gz --only-show-errors --region '+REGION,
        'echo "'+digest+'  /opt/hpi/host-bootstrap.tar.gz" | sha256sum -c -',
        'tar --no-same-owner -xzf /opt/hpi/host-bootstrap.tar.gz -C /opt/hpi/bin release.py deploy_host.py',
        'chmod 0600 /opt/hpi/bin/release.py /opt/hpi/bin/deploy_host.py',
        'install -d -m 0755 /usr/local/lib/docker/cli-plugins',
        'curl --proto "=https" --tlsv1.2 -fsSL --retry 3 --max-time 180 https://github.com/docker/compose/releases/download/'+COMPOSE_VERSION+'/docker-compose-linux-x86_64 -o /opt/hpi/docker-compose',
        'echo "'+COMPOSE_SHA+'  /opt/hpi/docker-compose" | sha256sum -c -',
        'install -m 0755 /opt/hpi/docker-compose /usr/local/lib/docker/cli-plugins/docker-compose',
        'echo '+unit64+' | base64 -d > /etc/systemd/system/hpi.service',
        'echo '+secrets64+' | base64 -d | python3',
        'chmod 0644 /etc/systemd/system/hpi.service',
        'systemctl daemon-reload',
        'systemctl enable hpi.service',
        'docker compose version',
        'systemd-analyze verify /etc/systemd/system/hpi.service',
        'printf "HPI controller ready; private configuration stays on host\\\\n"'
    ]
    payload={'InstanceIds':[INSTANCE],'DocumentName':'AWS-RunShellScript',
             'Comment':'Install HPI main release controller and private host configuration',
             'Parameters':{'commands':script,'executionTimeout':['600']},'TimeoutSeconds':600}
    (directory/'setup-command.json').write_text(json.dumps(payload))
    (directory/'bootstrap-pointer.json').write_text(json.dumps({'key':key,'sha256':digest}))
    return {'key':key,'sha256':digest}

if __name__=='__main__':
    import sys
    print(json.dumps(build(Path(sys.argv[1]))))
