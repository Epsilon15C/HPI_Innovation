"""Read-only audit of the deployed HPI pilot. Uses explicit personal AWS profile."""
import argparse
import json
import subprocess


def audit(aws_binary, public_https=False):
    def aws(*args):
        result = subprocess.run([aws_binary, *args, '--profile','ontime-pdf','--region','us-east-1','--output','json'], check=True, capture_output=True, text=True)
        return json.loads(result.stdout)
    identity = aws('sts','get-caller-identity')
    if identity['Account'] != '237153683941':
        raise RuntimeError('Wrong account: audit stopped')
    stack = aws('cloudformation','describe-stacks','--stack-name','hpi-informes-pilot')['Stacks'][0]
    assert stack['StackStatus'] in ('CREATE_COMPLETE','UPDATE_COMPLETE'), stack['StackStatus']
    assert stack['EnableTerminationProtection']
    outputs = {entry['OutputKey']:entry['OutputValue'] for entry in stack['Outputs']}
    instance_id = outputs['InstanceId']
    ec2 = aws('ec2','describe-instances','--instance-ids',instance_id)['Reservations'][0]['Instances'][0]
    assert ec2['InstanceType'] == 't3a.medium'
    assert ec2['MetadataOptions']['HttpTokens'] == 'required'
    assert not ec2['BlockDeviceMappings'][0]['Ebs']['DeleteOnTermination']
    credits=aws('ec2','describe-instance-credit-specifications','--instance-ids',instance_id)['InstanceCreditSpecifications'][0]
    assert credits['CpuCredits'] == 'standard'
    disk_id=ec2['BlockDeviceMappings'][0]['Ebs']['VolumeId']
    disk = aws('ec2','describe-volumes','--volume-ids',disk_id)['Volumes'][0]
    assert disk['Encrypted'] and disk['VolumeType']=='gp3' and disk['Size']==80
    groups = aws('ec2','describe-security-groups','--group-ids',*[g['GroupId'] for g in ec2['SecurityGroups']])['SecurityGroups']
    rules=[rule for group in groups for rule in group['IpPermissions']]
    if public_https:
        assert len(rules)==2
        assert {rule['FromPort'] for rule in rules}=={80,443}
        assert all(rule['IpProtocol']=='tcp' and rule['FromPort']==rule['ToPort']
                   and [item['CidrIp'] for item in rule.get('IpRanges',[])]==['0.0.0.0/0']
                   and not rule.get('Ipv6Ranges') and not rule.get('UserIdGroupPairs')
                   and not rule.get('PrefixListIds') for rule in rules)
    else:
        assert not rules
    schedules=[]
    for label, action, hour in [('stop','stopInstances',22),('start','startInstances',6)]:
        schedule = aws('scheduler','get-schedule','--name','hpi-pilot-'+label,'--group-name','hpi-pilot')
        assert schedule['State']=='ENABLED'
        assert schedule['ScheduleExpression']==f'cron(0 {hour} * * ? *)'
        assert schedule['ScheduleExpressionTimezone']=='America/Lima'
        assert schedule['FlexibleTimeWindow']['Mode']=='OFF'
        assert schedule['Target']['Arn']=='arn:aws:scheduler:::aws-sdk:ec2:'+action
        assert json.loads(schedule['Target']['Input'])=={'InstanceIds':[instance_id]}
        role_name=schedule['Target']['RoleArn'].split('/')[-1]
        role=aws('iam','get-role','--role-name',role_name)['Role']
        trust=role['AssumeRolePolicyDocument']['Statement'][0]
        assert trust['Principal']=={'Service':'scheduler.amazonaws.com'}
        assert trust['Condition']['StringEquals']['aws:SourceAccount']=='237153683941'
        assert trust['Condition']['ArnEquals']['aws:SourceArn'].endswith(':schedule-group/hpi-pilot')
        policy=aws('iam','get-role-policy','--role-name',role_name,'--policy-name','SingleInstanceSchedule')['PolicyDocument']['Statement'][0]
        assert policy['Action']==['ec2:'+action[0].upper()+action[1:]]
        assert policy['Resource']==f'arn:aws:ec2:us-east-1:237153683941:instance/{instance_id}'
        schedules.append({key:schedule[key] for key in ['Name','State','ScheduleExpression','ScheduleExpressionTimezone','FlexibleTimeWindow','Target']})
    info=aws('ssm','describe-instance-information','--filters','Key=InstanceIds,Values='+instance_id)['InstanceInformationList']
    assert info and info[0]['PingStatus']=='Online'
    return {'account':identity['Account'],'stack':stack['StackStatus'], 'instance':instance_id,
            'state':ec2['State']['Name'],'type':ec2['InstanceType'],'publicIp':outputs['PublicIp'],
            'volume':disk_id,'encrypted':disk['Encrypted'],'diskGiB':disk['Size'],
            'inboundRules':len(rules),'publicHttps':public_https,'ssm':'Online','schedules':schedules}


if __name__ == '__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--aws-binary', required=True)
    parser.add_argument('--public-https', action='store_true')
    args=parser.parse_args()
    print(json.dumps(audit(args.aws_binary,args.public_https), indent=2))
