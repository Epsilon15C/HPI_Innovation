"""Empty, dedicated mounts for CI; production data and credentials stay outside the test runner."""
import json
from pathlib import Path

def prepare(root=None):
    root=(root or Path(__file__).resolve().parents[2]/'.local/ci-fixture').resolve()
    if root.name!='ci-fixture':
        raise ValueError('Use a dedicated ci-fixture directory')
    for name in ('data','auth'):
        (root/name).mkdir(parents=True,exist_ok=True)
    override={'services':{'api':{'volumes':[
        {'type':'bind','source':str(root/'data'),'target':'/data','read_only':True},
        {'type':'bind','source':str(root/'auth'),'target':'/run/hpi-auth','read_only':True}]}}}
    target=root/'compose.fixture.json'
    target.write_text(json.dumps(override))
    return target

if __name__=='__main__':
    print(prepare())
