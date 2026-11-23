"""Empty, dedicated mounts for CI; production data and credentials stay outside the test runner."""
import argparse
import json
from pathlib import Path

def prepare(root=None, api_image=None, db_image=None):
    root=(root or Path(__file__).resolve().parents[2]/'.local/ci-fixture').resolve()
    if root.name!='ci-fixture':
        raise ValueError('Use a dedicated ci-fixture directory')
    for name in ('data','auth'):
        (root/name).mkdir(parents=True,exist_ok=True)
    override={'services':{'api':{'volumes':[
        {'type':'bind','source':str(root/'data'),'target':'/data','read_only':True},
        {'type':'bind','source':str(root/'auth'),'target':'/run/hpi-auth','read_only':True}]}}}
    if api_image and db_image:
        override['services']['api']['image'] = api_image
        override['services']['test-db'] = {'image': db_image}
    elif api_image or db_image:
        raise ValueError('Both CI images are required')
    target=root/'compose.fixture.json'
    target.write_text(json.dumps(override))
    return target

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--root',type=Path)
    parser.add_argument('--api-image')
    parser.add_argument('--db-image')
    args=parser.parse_args()
    print(prepare(args.root,args.api_image,args.db_image))
