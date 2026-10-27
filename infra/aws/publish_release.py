"""Build on GitHub, publish images by immutable digest, then publish the tested pointer."""
import json
import os
import subprocess
import secrets
from pathlib import Path
from release import ACCOUNT,REGION,REGISTRY,BUCKET,SERVICES,package
from ci_fixture import prepare

def run(args,**kwargs):
    return subprocess.run(args,check=True,**kwargs)

def main():
    if os.environ.get('GITHUB_REF')!='refs/heads/main':
        raise RuntimeError('Only main can publish releases')
    commit=os.environ['GITHUB_SHA']
    run_id=os.environ['GITHUB_RUN_ID']+'-'+os.environ['GITHUB_RUN_ATTEMPT']
    tag=commit+'-'+run_id
    identity=json.loads(run(['aws','sts','get-caller-identity','--output','json'],capture_output=True,text=True).stdout)
    if identity['Account']!=ACCOUNT:
        raise RuntimeError('Wrong AWS account')
    password=run(['aws','ecr','get-login-password','--region',REGION],capture_output=True,text=True).stdout
    run(['docker','login','--username','AWS','--password-stdin',REGISTRY],input=password,text=True)
    dockerfiles={'db':'backend/Dockerfile.db','api':'backend/Dockerfile.local',
                 'web':'frontend/Dockerfile.local','vectorizer':'vectorizer/Dockerfile'}
    tagged={}
    for service in SERVICES:
        uri=REGISTRY+'/hpi/'+service+':'+tag
        run(['docker','build','--pull','-f',dockerfiles[service],'-t',uri,'.'])
        tagged[service]=uri
    # Test the exact API/DB images that will be published, not a previous build.
    directory=Path('.local/release')
    directory.mkdir(parents=True,exist_ok=True)
    override=directory/'test-compose.json'
    override.write_text(json.dumps({'services':{'api':{'image':tagged['api']},'test-db':{'image':tagged['db']}}}))
    test_env={**os.environ,'HPI_DB_PASSWORD':secrets.token_hex(32),'HPI_RAG_ADMIN_KEY':secrets.token_hex(32)}
    fixture=prepare()
    cmd=['docker','compose','-p','hpi-release-tests','-f','compose.yaml','-f',str(fixture),'-f',str(override),'--profile','test']
    try:
        run(cmd+['up','-d','--wait','test-db'],env=test_env)
        run(cmd+['run','--rm','--no-deps','api','node','tests/run-isolated.mjs'],env=test_env)
    finally:
        log=Path('.local/validation/release-test-db.log')
        log.parent.mkdir(parents=True,exist_ok=True)
        try:
            with log.open('w') as output:
                run(cmd+['logs','--no-color','test-db'],env=test_env,stdout=output,stderr=subprocess.STDOUT)
        finally:
            run(cmd+['rm','-s','-f','test-db'],env=test_env)
    images={}
    for service,uri in tagged.items():
        run(['docker','push',uri])
        details=json.loads(run(['aws','ecr','describe-images','--repository-name','hpi/'+service,
            '--image-ids','imageTag='+tag,'--region',REGION,'--output','json'],capture_output=True,text=True).stdout)
        images[service]=REGISTRY+'/hpi/'+service+'@'+details['imageDetails'][0]['imageDigest']
    archive=directory/'release.tar.gz'
    pointer=package(commit,run_id,images,Path('infra/aws/compose.production.yaml'),archive)
    latest=directory/'latest.json'
    latest.write_text(json.dumps(pointer))
    for source,key in [(archive,'releases/'+commit+'/'+run_id+'.tar.gz'),(latest,'latest.json')]:
        run(['aws','s3','cp',str(source),'s3://'+BUCKET+'/'+key,'--sse','AES256','--only-show-errors','--region',REGION])
    print('Published tested main release '+commit+' · '+run_id)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as output:
            output.write('Release publicado: '+commit+' · '+run_id+'\n')

if __name__=='__main__':
    main()
