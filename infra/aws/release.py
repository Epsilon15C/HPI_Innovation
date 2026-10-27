"""Release protocol shared by the GitHub runner and the EC2 controller."""
import argparse
import hashlib
import io
import json
import re
import tarfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

ACCOUNT='237153683941'
REGION='us-east-1'
REGISTRY=ACCOUNT+'.dkr.ecr.'+REGION+'.amazonaws.com'
BUCKET='hpi-informes-releases-'+ACCOUNT+'-'+REGION
INSTANCE='i-0fa2da4f23fb64c84'
DOCUMENT='HpiDeployMain'
SERVICES=('db','api','web','vectorizer')

def test_tmp():
    path=Path(__file__).resolve().parents[2]/'.local/validation/r176'
    path.mkdir(parents=True,exist_ok=True)
    return path

def validate_pointer(value):
    for key,pattern in [('commit',r'[a-f0-9]{40}'),('runId',r'[0-9]{1,20}-[0-9]{1,4}'),('sha256',r'[a-f0-9]{64}')]:
        if not isinstance(value.get(key),str) or not re.fullmatch(pattern,value[key]):
            raise ValueError('Invalid release '+key)
    return value

def validate_manifest(value):
    validate_pointer({**value,'sha256':'0'*64})
    if value.get('schemaVersion')!=1 or set(value.get('images',{}))!=set(SERVICES):
        raise ValueError('Invalid manifest schema/services')
    for service,image in value['images'].items():
        if not re.fullmatch(re.escape(REGISTRY+'/hpi/'+service+'@sha256:')+r'[a-f0-9]{64}',image):
            raise ValueError('Untrusted image or mutable tag')
    return value

def deploy_window(instant):
    if instant.tzinfo is None:
        raise ValueError('Timezone required')
    # Current Peruvian operating schedule is UTC-5, without DST.
    lima=instant.astimezone(timezone(timedelta(hours=-5)))
    return 6*60 <= lima.hour*60+lima.minute < 21*60+40

def package(commit,run_id,images,compose,output):
    manifest=validate_manifest({'schemaVersion':1,'commit':commit,'runId':run_id,'images':images})
    with tarfile.open(output,'w:gz') as archive:
        for name,data in [('manifest.json',json.dumps(manifest,sort_keys=True).encode()),('compose.yaml',compose.read_bytes())]:
            entry=tarfile.TarInfo(name)
            entry.size=len(data)
            entry.mode=0o600
            entry.mtime=0
            archive.addfile(entry,io.BytesIO(data))
    return validate_pointer({'commit':commit,'runId':run_id,'sha256':hashlib.sha256(output.read_bytes()).hexdigest()})

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--commit',required=True)
    parser.add_argument('--run-id',required=True)
    parser.add_argument('--images',type=Path,required=True)
    parser.add_argument('--compose',type=Path,default=Path('infra/aws/compose.production.yaml'))
    parser.add_argument('--output',type=Path,required=True)
    args=parser.parse_args()
    print(json.dumps(package(args.commit,args.run_id,json.loads(args.images.read_text()),args.compose,args.output)))
