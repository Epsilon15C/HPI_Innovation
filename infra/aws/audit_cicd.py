"""Operator read-only audit. Not run with the more limited GitHub deployment role."""
import argparse
import json
import subprocess
from concurrent.futures import ThreadPoolExecutor
from release import ACCOUNT,BUCKET,DOCUMENT,SERVICES,INSTANCE
from cicd_stack import SUBJECT

def audit(binary):
    def aws(*args):
        value=subprocess.run([binary,*args,'--profile','ontime-pdf','--region','us-east-1','--output','json'],check=True,capture_output=True,text=True)
        return json.loads(value.stdout)
    if aws('sts','get-caller-identity')['Account']!=ACCOUNT:
        raise RuntimeError('Wrong personal AWS account')
    requests=[
        ('role',('iam','get-role','--role-name','hpi-github-main-deploy')),
        ('policy',('iam','get-role-policy','--role-name','hpi-github-main-deploy','--policy-name','HpiMainRelease')),
        ('public',('s3api','get-public-access-block','--bucket',BUCKET)),
        ('versioning',('s3api','get-bucket-versioning','--bucket',BUCKET)),
        ('encryption',('s3api','get-bucket-encryption','--bucket',BUCKET)),
        ('document',('ssm','get-document','--name',DOCUMENT)),
        ('repositories',('ecr','describe-repositories','--repository-names',*['hpi/'+s for s in SERVICES])),
        ('stack',('cloudformation','describe-stacks','--stack-name','hpi-informes-cicd'))
    ]
    with ThreadPoolExecutor(max_workers=4) as executor:
        futures={key:executor.submit(aws,*args) for key,args in requests}
        result={key:future.result() for key,future in futures.items()}
    trust=result['role']['Role']['AssumeRolePolicyDocument']['Statement'][0]['Condition']['StringEquals']
    assert trust['token.actions.githubusercontent.com:aud']=='sts.amazonaws.com'
    assert trust['token.actions.githubusercontent.com:sub']==SUBJECT
    statements=result['policy']['PolicyDocument']['Statement']
    send=next(s for s in statements if 'ssm:SendCommand' in s['Action'])
    assert set(send['Resource'])=={
        'arn:aws:ec2:us-east-1:'+ACCOUNT+':instance/'+INSTANCE,
        'arn:aws:ssm:us-east-1:'+ACCOUNT+':document/'+DOCUMENT}
    reads=next(s for s in statements if 's3:GetObject' in s['Action'])
    assert reads['Resource']==['arn:aws:s3:::'+BUCKET+'/latest.json']
    assert not any(a.startswith('ec2:Start') or a.startswith('ec2:Stop') for s in statements for a in s['Action'])
    assert all(result['public']['PublicAccessBlockConfiguration'].values())
    assert result['versioning']['Status']=='Enabled'
    assert result['encryption']['ServerSideEncryptionConfiguration']['Rules'][0]['ApplyServerSideEncryptionByDefault']['SSEAlgorithm']=='AES256'
    document=json.loads(result['document']['Content'])
    assert set(document['parameters'])=={'Commit','RunId','BundleSha256'}
    assert all(p['interpolationType']=='ENV_VAR' for p in document['parameters'].values())
    assert all(r['imageTagMutability']=='IMMUTABLE' for r in result['repositories']['repositories'])
    stack=result['stack']['Stacks'][0]
    assert stack['StackStatus']=='CREATE_COMPLETE' and stack['EnableTerminationProtection']
    return {'account':ACCOUNT,'oidcSubject':SUBJECT,'stack':stack['StackStatus'],'instance':INSTANCE,
            'document':DOCUMENT,'bucketPrivate':True,'bucketVersioned':True,'encryption':'AES256',
            'repositories':[r['repositoryName'] for r in result['repositories']['repositories']],
            'githubCanReadBackups':False,'githubCanStartStopEc2':False}

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--aws-binary',required=True)
    print(json.dumps(audit(parser.parse_args().aws_binary),indent=2))
