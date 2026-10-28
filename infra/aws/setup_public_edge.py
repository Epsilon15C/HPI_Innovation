"""Build a verified, code-only edge installation package for SSM."""
import base64
import hashlib
import io
import json
import tarfile
from pathlib import Path
from public_https import IMAGE,caddyfile,edge_compose
from release import BUCKET,INSTANCE,REGION

UNIT='''[Unit]
Description=HPI public HTTPS proxy
Requires=docker.service
After=docker.service hpi.service network-online.target
Wants=hpi.service network-online.target
[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/bin/docker compose -p hpi-edge -f /etc/hpi/edge/compose.edge.json up -d --wait
ExecStop=/usr/bin/docker compose -p hpi-edge -f /etc/hpi/edge/compose.edge.json stop -t 30
TimeoutStartSec=180
TimeoutStopSec=60
[Install]
WantedBy=multi-user.target
'''

def build(root):
    root.mkdir(parents=True,exist_ok=True)
    archive=root/'edge-bootstrap.tar.gz'
    files={'compose.edge.json':json.dumps(edge_compose(),indent=2),'Caddyfile.active':caddyfile(),
           'Caddyfile.maintenance':caddyfile(True),'hpi-edge.service':UNIT}
    with tarfile.open(archive,'w:gz') as bundle:
        for name,value in files.items():
            data=value.encode()
            member=tarfile.TarInfo(name);member.size=len(data);member.mode=0o644
            bundle.addfile(member,io.BytesIO(data))
    digest=hashlib.sha256(archive.read_bytes()).hexdigest()
    key='releases/edge-bootstrap/'+digest+'.tar.gz'
    commands=[
        'set -eu','umask 077',
        'install -d -m 0755 /etc/hpi/edge',
        'install -d -m 0700 /var/lib/hpi/caddy-data /var/lib/hpi/caddy-config',
        'aws s3 cp s3://'+BUCKET+'/'+key+' /opt/hpi/edge-bootstrap.tar.gz --only-show-errors --region '+REGION,
        'echo "'+digest+'  /opt/hpi/edge-bootstrap.tar.gz" | sha256sum -c -',
        'tar --no-same-owner -xzf /opt/hpi/edge-bootstrap.tar.gz -C /etc/hpi/edge compose.edge.json Caddyfile.active Caddyfile.maintenance hpi-edge.service',
        'docker pull '+IMAGE,
        'docker run --rm -v /etc/hpi/edge:/edge '+IMAGE+' caddy fmt --overwrite /edge/Caddyfile.active',
        'docker run --rm -v /etc/hpi/edge:/edge '+IMAGE+' caddy fmt --overwrite /edge/Caddyfile.maintenance',
        # Do not put a previously public site back into maintenance on replay.
        'test -f /etc/hpi/edge/Caddyfile || cp /etc/hpi/edge/Caddyfile.maintenance /etc/hpi/edge/Caddyfile',
        'install -m 0644 /etc/hpi/edge/hpi-edge.service /etc/systemd/system/hpi-edge.service',
        'systemctl daemon-reload','systemctl enable --now hpi-edge.service',
        'systemctl is-active hpi-edge.service']
    payload={'InstanceIds':[INSTANCE],'DocumentName':'AWS-RunShellScript','Comment':'Install HPI HTTPS proxy in maintenance until data cutover',
             'Parameters':{'commands':commands,'executionTimeout':['600']},'TimeoutSeconds':600}
    (root/'edge-command.json').write_text(json.dumps(payload))
    (root/'edge-pointer.json').write_text(json.dumps({'key':key,'sha256':digest}))
    return {'key':key,'sha256':digest}

if __name__=='__main__':
    import sys
    print(json.dumps(build(Path(sys.argv[1]))))
