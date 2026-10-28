"""HPI public edge and migration guards; no credentials or private data here."""
import copy
import json
import re
from pathlib import Path

DOMAIN='hpimanufacturing.bmachuca-dev.com'
IMAGE='caddy@sha256:eb4d35b7452d1ab6171fbdbe8d9275b2301dad6dad92115d91e19fb9b24d510f'
BUSINESS_TABLES=('sources','reports','saved_evaluations','work_orders','customers','report_files','client_deliveries','client_portals')

def enable_https(template):
    result=copy.deepcopy(template)
    group=result['Resources']['SecurityGroup']
    if group['Type']!='AWS::EC2::SecurityGroup':
        raise ValueError('Unexpected security group')
    group['Properties']['SecurityGroupIngress']=[
        {'IpProtocol':'tcp','FromPort':port,'ToPort':port,'CidrIp':'0.0.0.0/0',
         'Description':'HTTP ACME and redirect' if port==80 else 'HPI HTTPS'}
        for port in (80,443)]
    return result

def edge_compose(image=IMAGE):
    if not re.fullmatch(r'caddy@sha256:[a-f0-9]{64}',image):
        raise ValueError('Use an immutable official Caddy image')
    return {'name':'hpi-edge','services':{'edge':{
        'image':image,'restart':'unless-stopped','mem_limit':'128m',
        'ports':['80:80','443:443'],
        'volumes':['/etc/hpi/edge:/etc/caddy:ro',
                   '/var/lib/hpi/caddy-data:/data','/var/lib/hpi/caddy-config:/config'],
        'networks':['hpi'],
        'logging':{'driver':'json-file','options':{'max-size':'10m','max-file':'3'}}}},
        'networks':{'hpi':{'external':True,'name':'hpi-informes-pilot_default'}}}

def caddyfile(maintenance=False):
    common='{\n\tservers {\n\t\tprotocols h1 h2\n\t}\n}\n\n'+DOMAIN+' {\n\tencode zstd gzip\n\theader -Server\n\theader Strict-Transport-Security "max-age=31536000"\n'
    if maintenance:
        return common+'\trespond "Preparando los informes. Vuelve en unos minutos." 503\n}\n'
    return common+''' @api path /api/*
 handle @api {
  request_body {
   max_size 43MB
  }
  reverse_proxy api:3000
 }
 handle {
  reverse_proxy web:80
 }
}
'''

def verify_restoration(source,target):
    if source['sequences']!=target['sequences'] or set(source['tables'])!=set(target['tables']):
        raise ValueError('Schema/sequence mismatch')
    for name,expected in source['tables'].items():
        actual=target['tables'][name]
        if name in ('local_hpi.access_sessions','local_hpi.client_portal_sessions'):
            if actual['rows']!=0:
                raise ValueError('Do not import local access sessions')
        elif expected!=actual:
            raise ValueError('Restoration mismatch: '+name)

def require_empty_target(counts):
    if not counts or any(not isinstance(n,int) or n!=0 for n in counts.values()):
        raise ValueError('Destination contains business data; do not overwrite it')

if __name__=='__main__':
    import argparse
    parser=argparse.ArgumentParser()
    parser.add_argument('directory',type=Path)
    args=parser.parse_args()
    args.directory.mkdir(parents=True,exist_ok=True)
    (args.directory/'compose.edge.json').write_text(json.dumps(edge_compose(),indent=2))
    (args.directory/'Caddyfile').write_text(caddyfile())
    (args.directory/'Caddyfile.maintenance').write_text(caddyfile(True))
