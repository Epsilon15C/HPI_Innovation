"""Dedicated stack: adds CI/CD permissions without replacing the pilot EC2."""
import argparse
import json
from release import ACCOUNT,REGION,BUCKET,INSTANCE,DOCUMENT,SERVICES

SUBJECT='repo:Epsilon15C@164443389/HPI_Innovation@1421378208:ref:refs/heads/main'
ROLE_NAME='hpi-github-main-deploy'

def build_template(instance_role):
    repo_arns=['arn:aws:ecr:'+REGION+':'+ACCOUNT+':repository/hpi/'+s for s in SERVICES]
    bucket_arn='arn:aws:s3:::'+BUCKET
    document_arn='arn:aws:ssm:'+REGION+':'+ACCOUNT+':document/'+DOCUMENT
    instance_arn='arn:aws:ec2:'+REGION+':'+ACCOUNT+':instance/'+INSTANCE
    tags=[{'Key':'Project','Value':'HPI-Innovation'},{'Key':'Environment','Value':'pilot'}]
    def allow(actions,resources):
        return {'Effect':'Allow','Action':actions,'Resource':resources}
    resources={
        'GitHubProvider':{'Type':'AWS::IAM::OIDCProvider','DeletionPolicy':'Retain','UpdateReplacePolicy':'Retain','Properties':{
            'Url':'https://token.actions.githubusercontent.com','ClientIdList':['sts.amazonaws.com'],'Tags':tags}},
        'ReleaseBucket':{'Type':'AWS::S3::Bucket','DeletionPolicy':'Retain','UpdateReplacePolicy':'Retain','Properties':{
            'BucketName':BUCKET,'VersioningConfiguration':{'Status':'Enabled'},
            'BucketEncryption':{'ServerSideEncryptionConfiguration':[{'ServerSideEncryptionByDefault':{'SSEAlgorithm':'AES256'}}]},
            'PublicAccessBlockConfiguration':{'BlockPublicAcls':True,'IgnorePublicAcls':True,'BlockPublicPolicy':True,'RestrictPublicBuckets':True},
            'OwnershipControls':{'Rules':[{'ObjectOwnership':'BucketOwnerEnforced'}]},
            'LifecycleConfiguration':{'Rules':[{'Id':'backups-14-days','Prefix':'backups/','Status':'Enabled',
                'ExpirationInDays':14,'NoncurrentVersionExpiration':{'NoncurrentDays':14}}]},'Tags':tags}},
        'ReleaseBucketPolicy':{'Type':'AWS::S3::BucketPolicy','Properties':{'Bucket':{'Ref':'ReleaseBucket'},'PolicyDocument':{
            'Version':'2012-10-17','Statement':[{'Effect':'Deny','Principal':'*','Action':'s3:*',
            'Resource':[bucket_arn,bucket_arn+'/*'],'Condition':{'Bool':{'aws:SecureTransport':'false'}}}]}}},
        'DeployDocument':{'Type':'AWS::SSM::Document','Properties':{
            'Name':DOCUMENT,'DocumentType':'Command','UpdateMethod':'NewVersion','Content':{
                'schemaVersion':'2.2','description':'Deploy a verified main release to the HPI pilot only',
                'parameters':{key:{'type':'String','allowedPattern':pattern,'interpolationType':'ENV_VAR'}
                    for key,pattern in [('Commit','^[a-f0-9]{40}$'),('RunId','^[0-9]{1,20}-[0-9]{1,4}$'),('BundleSha256','^[a-f0-9]{64}$')]},
                'mainSteps':[{'action':'aws:runShellScript','name':'deployHpi','inputs':{
                    'timeoutSeconds':'1800','runCommand':[
                        'set -eu',
                        'exec python3 /opt/hpi/bin/deploy_host.py "$SSM_Commit" "$SSM_RunId" "$SSM_BundleSha256"']}}]},'Tags':tags}},
        'InstanceReleaseAccess':{'Type':'AWS::IAM::Policy','Properties':{
            'PolicyName':'HpiReleasePullAndBackup','Roles':[instance_role],'PolicyDocument':{'Version':'2012-10-17','Statement':[
                allow(['ecr:GetAuthorizationToken'],'*'),
                allow(['ecr:BatchGetImage','ecr:GetDownloadUrlForLayer','ecr:BatchCheckLayerAvailability'],repo_arns),
                allow(['s3:GetObject'],[bucket_arn+'/releases/*']),
                allow(['s3:PutObject'],[bucket_arn+'/backups/*'])]}}},
        'GitHubRole':{'Type':'AWS::IAM::Role','Properties':{'RoleName':ROLE_NAME,'MaxSessionDuration':3600,
            'AssumeRolePolicyDocument':{'Version':'2012-10-17','Statement':[{'Effect':'Allow',
                'Principal':{'Federated':{'Ref':'GitHubProvider'}},'Action':'sts:AssumeRoleWithWebIdentity',
                'Condition':{'StringEquals':{'token.actions.githubusercontent.com:aud':'sts.amazonaws.com',
                                            'token.actions.githubusercontent.com:sub':SUBJECT}}}]},
            'Policies':[{'PolicyName':'HpiMainRelease','PolicyDocument':{'Version':'2012-10-17','Statement':[
                allow(['ecr:GetAuthorizationToken'],'*'),
                allow(['ecr:BatchGetImage','ecr:DescribeImages','ecr:BatchCheckLayerAvailability','ecr:CompleteLayerUpload',
                       'ecr:InitiateLayerUpload','ecr:PutImage','ecr:UploadLayerPart','ecr:GetDownloadUrlForLayer'],repo_arns),
                allow(['s3:PutObject'],[bucket_arn+'/releases/*',bucket_arn+'/latest.json']),
                allow(['s3:GetObject'],[bucket_arn+'/latest.json']),
                allow(['ssm:SendCommand'],[document_arn,instance_arn]),
                allow(['ssm:GetCommandInvocation','ec2:DescribeInstances'],'*')]} }],'Tags':tags}}
    }
    for service in SERVICES:
        resources[service.title()+'Repository']={'Type':'AWS::ECR::Repository','DeletionPolicy':'Retain','UpdateReplacePolicy':'Retain',
            'Properties':{'RepositoryName':'hpi/'+service,'ImageTagMutability':'IMMUTABLE',
                          'EncryptionConfiguration':{'EncryptionType':'AES256'},'ImageScanningConfiguration':{'ScanOnPush':True},'Tags':tags}}
    return {'AWSTemplateFormatVersion':'2010-09-09','Description':'HPI main-only GitHub OIDC, private release storage and SSM deployment',
            'Resources':resources,'Outputs':{'GitHubRoleArn':{'Value':{'Fn::GetAtt':['GitHubRole','Arn']}},
                'ReleaseBucket':{'Value':{'Ref':'ReleaseBucket'}},'DeployDocument':{'Value':{'Ref':'DeployDocument'}}}}

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--instance-role',required=True)
    args=parser.parse_args()
    print(json.dumps(build_template(args.instance_role),indent=2))
