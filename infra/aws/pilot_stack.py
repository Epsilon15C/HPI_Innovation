"""Generate the HPI pilot stack. No AWS credentials or network access here."""
import argparse
import json
from datetime import timedelta, timezone

ACCOUNT = '237153683941'
REGION = 'us-east-1'
GROUP = 'hpi-pilot'
LIMA = timezone(timedelta(hours=-5))


def should_run(instant):
    if instant.tzinfo is None:
        raise ValueError('An aware timestamp is required')
    return 6 <= instant.astimezone(LIMA).hour < 22


def build_template(account, vpc, subnet, ami):
    if account != ACCOUNT:
        raise ValueError('This stack is restricted to the personal AWS account')
    tags = [{'Key':'Project','Value':'HPI-Innovation'}, {'Key':'Environment','Value':'pilot'}]
    resources = {
        'SecurityGroup': {'Type':'AWS::EC2::SecurityGroup','Properties':{
            'GroupDescription':'HPI pilot - SSM only; no public application access yet',
            'VpcId':vpc, 'SecurityGroupIngress':[], 'Tags':tags}},
        'InstanceRole': {'Type':'AWS::IAM::Role','Properties':{
            'AssumeRolePolicyDocument':{'Version':'2012-10-17','Statement':[{
                'Effect':'Allow','Principal':{'Service':'ec2.amazonaws.com'},'Action':'sts:AssumeRole'}]},
            'ManagedPolicyArns':['arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore'], 'Tags':tags}},
        'InstanceProfile':{'Type':'AWS::IAM::InstanceProfile','Properties':{'Roles':[{'Ref':'InstanceRole'}]}},
        'Instance':{'Type':'AWS::EC2::Instance','Properties':{
            'ImageId':ami,'InstanceType':'t3a.medium','SubnetId':subnet,
            'SecurityGroupIds':[{'Fn::GetAtt':['SecurityGroup','GroupId']}],
            'IamInstanceProfile':{'Ref':'InstanceProfile'},
            'MetadataOptions':{'HttpTokens':'required','HttpEndpoint':'enabled','HttpPutResponseHopLimit':1},
            'CreditSpecification':{'CPUCredits':'standard'},
            'InstanceInitiatedShutdownBehavior':'stop',
            'BlockDeviceMappings':[{'DeviceName':'/dev/xvda','Ebs':{
                'VolumeType':'gp3','VolumeSize':80,'Encrypted':True,'DeleteOnTermination':False}}],
            'Tags':tags + [{'Key':'Name','Value':'hpi-informes-pilot'},
                          {'Key':'Schedule','Value':'06:00-22:00 America/Lima'}],
            'UserData':{'Fn::Base64':'''#!/bin/bash
set -euo pipefail
exec > >(tee -a /var/log/hpi-bootstrap.log) 2>&1
timedatectl set-timezone America/Lima
dnf install -y docker
systemctl enable --now docker
install -d -m 0700 /opt/hpi /var/lib/hpi
printf 'HPI pilot bootstrap completed\\n' > /var/lib/hpi/bootstrap-ready
'''}}},
        'PublicIp':{'Type':'AWS::EC2::EIP','Properties':{
            'Domain':'vpc','InstanceId':{'Ref':'Instance'},'Tags':tags}},
        'ScheduleGroup':{'Type':'AWS::Scheduler::ScheduleGroup','Properties':{'Name':GROUP,'Tags':tags}},
        'ScheduleErrors':{'Type':'AWS::SQS::Queue','Properties':{
            'MessageRetentionPeriod':1209600,'SqsManagedSseEnabled':True,'Tags':tags}}
    }
    for title, action, hour in [('Stop','stopInstances',22), ('Start','startInstances',6)]:
        role = title + 'Role'
        resources[role] = {'Type':'AWS::IAM::Role','Properties':{
            'AssumeRolePolicyDocument':{'Version':'2012-10-17','Statement':[{
                'Effect':'Allow','Principal':{'Service':'scheduler.amazonaws.com'},'Action':'sts:AssumeRole',
                'Condition':{'StringEquals':{'aws:SourceAccount':ACCOUNT},'ArnEquals':{
                    'aws:SourceArn':{'Fn::GetAtt':['ScheduleGroup','Arn']}}}}]},
            'Policies':[{'PolicyName':'SingleInstanceSchedule','PolicyDocument':{
                'Version':'2012-10-17','Statement':[
                    {'Effect':'Allow','Action':['ec2:'+action[0].upper()+action[1:]],
                     'Resource':{'Fn::Sub':'arn:aws:ec2:${AWS::Region}:${AWS::AccountId}:instance/${Instance}'}},
                    {'Effect':'Allow','Action':['sqs:SendMessage'],
                     'Resource':{'Fn::GetAtt':['ScheduleErrors','Arn']}}]}}], 'Tags':tags}}
        resources[title+'Schedule'] = {'Type':'AWS::Scheduler::Schedule','Properties':{
            'Name':'hpi-pilot-'+title.lower(), 'GroupName':{'Ref':'ScheduleGroup'},
            'Description':f'{title} HPI pilot daily at {hour:02d}:00 Peru',
            'ScheduleExpression':f'cron(0 {hour} * * ? *)',
            'ScheduleExpressionTimezone':'America/Lima', 'FlexibleTimeWindow':{'Mode':'OFF'},
            'State':'ENABLED','Target':{
                'Arn':'arn:aws:scheduler:::aws-sdk:ec2:'+action,
                'RoleArn':{'Fn::GetAtt':[role,'Arn']},
                'Input':{'Fn::Sub':'{"InstanceIds":["${Instance}"]}'},
                'RetryPolicy':{'MaximumEventAgeInSeconds':300,'MaximumRetryAttempts':2},
                'DeadLetterConfig':{'Arn':{'Fn::GetAtt':['ScheduleErrors','Arn']}}}}}
    return {'AWSTemplateFormatVersion':'2010-09-09',
        'Description':'HPI personal EC2 pilot, 2 vCPU 4 GiB, daily 22-06 Lima downtime',
        'Resources':resources,'Outputs':{
            'InstanceId':{'Value':{'Ref':'Instance'}},
            'PublicIp':{'Value':{'Ref':'PublicIp'}},
            'ScheduleGroup':{'Value':{'Ref':'ScheduleGroup'}},
            'ScheduleErrorsQueue':{'Value':{'Ref':'ScheduleErrors'}}}}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    for arg in ['account','vpc','subnet','ami']:
        parser.add_argument('--'+arg, required=True)
    args=parser.parse_args()
    print(json.dumps(build_template(**vars(args)), indent=2))
