"""GitHub runner: deploy the last tested main release, respecting the EC2 schedule."""
import json
import os
import subprocess
import time
from datetime import datetime,timezone
from pathlib import Path
from release import ACCOUNT,BUCKET,DOCUMENT,INSTANCE,REGION,deploy_window,validate_pointer

def aws(*args):
    result=subprocess.run(['aws',*args,'--region',REGION,'--output','json'],capture_output=True,text=True,check=True)
    return json.loads(result.stdout)

def summary(message):
    print(message)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'],'a') as handle:
            handle.write(message+'\n')

def main():
    if os.environ.get('GITHUB_REF')!='refs/heads/main':
        raise RuntimeError('Only main may deploy')
    if aws('sts','get-caller-identity')['Account']!=ACCOUNT:
        raise RuntimeError('Wrong AWS account')
    if not deploy_window(datetime.now(timezone.utc)):
        summary('Release pendiente: despliegue permitido 06:00–21:40 Perú. Se reintentará a las 06:15; no se enciende la EC2.')
        return
    state=aws('ec2','describe-instances','--instance-ids',INSTANCE)['Reservations'][0]['Instances'][0]['State']['Name']
    if state!='running':
        summary('Release pendiente: EC2 '+state+'. No se modifica su horario; reintento diario 06:15 Perú.')
        return
    local=Path('latest-release.json')
    subprocess.run(['aws','s3','cp','s3://'+BUCKET+'/latest.json',str(local),'--only-show-errors','--region',REGION],check=True)
    pointer=validate_pointer(json.loads(local.read_text()))
    command=aws('ssm','send-command','--document-name',DOCUMENT,'--instance-ids',INSTANCE,
                '--parameters',json.dumps({'Commit':[pointer['commit']],'RunId':[pointer['runId']],'BundleSha256':[pointer['sha256']]}),
                '--timeout-seconds','1200','--comment','GitHub main release '+pointer['commit'])['Command']['CommandId']
    summary('SSM: '+command+' · commit '+pointer['commit'])
    for _ in range(125):
        time.sleep(15)
        try:
            result=aws('ssm','get-command-invocation','--command-id',command,'--instance-id',INSTANCE)
        except subprocess.CalledProcessError as error:
            if 'InvocationDoesNotExist' in error.stderr:
                continue
            raise
        if result['Status'] in ('Pending','InProgress','Delayed'):
            continue
        if result['Status']!='Success':
            # Do not publish raw application/backup logs into Actions.
            raise RuntimeError('Deployment '+result['Status']+'; inspect SSM '+command)
        summary('Desplegado y saludable: '+pointer['commit']+' · '+pointer['runId'])
        return
    raise RuntimeError('Timed out waiting for SSM; inspect command before retrying')

if __name__=='__main__':
    main()
