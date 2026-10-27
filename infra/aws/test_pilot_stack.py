import importlib.util
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

module_path = Path(__file__).with_name('pilot_stack.py')
spec = importlib.util.spec_from_file_location('pilot_stack', module_path)
pilot = importlib.util.module_from_spec(spec)
spec.loader.exec_module(pilot)

class PilotContract(unittest.TestCase):
    def test_all_week_boundaries(self):
        lima = timezone(timedelta(hours=-5))
        monday = datetime(2026, 10, 26, tzinfo=lima)
        for day in range(7):
            for hour, minute, running in [(0,0,False),(5,59,False),(6,0,True),(21,59,True),(22,0,False),(23,59,False)]:
                instant = monday + timedelta(days=day, hours=hour, minutes=minute)
                self.assertEqual(pilot.should_run(instant.astimezone(timezone.utc)), running)

    def test_schedule_payloads_and_permissions(self):
        t = pilot.build_template('237153683941', 'vpc-test', 'subnet-test', 'ami-test')
        resources = t['Resources']
        for logical, action, hour in [('StopSchedule','stopInstances',22),('StartSchedule','startInstances',6)]:
            props = resources[logical]['Properties']
            self.assertEqual(props['ScheduleExpression'], f'cron(0 {hour} * * ? *)')
            self.assertEqual(props['ScheduleExpressionTimezone'], 'America/Lima')
            self.assertEqual(props['FlexibleTimeWindow'], {'Mode':'OFF'})
            self.assertEqual(props['Target']['Arn'], f'arn:aws:scheduler:::aws-sdk:ec2:{action}')
            self.assertEqual(props['Target']['Input'], {'Fn::Sub':'{\"InstanceIds\":[\"${Instance}\"]}'})
        for name, action in [('StopRole','ec2:StopInstances'),('StartRole','ec2:StartInstances')]:
            statements=resources[name]['Properties']['Policies'][0]['PolicyDocument']['Statement']
            self.assertEqual(statements[0]['Action'], [action])
            self.assertIn('${Instance}', statements[0]['Resource']['Fn::Sub'])
            self.assertEqual(len(statements), 2)

    def test_instance_secure_and_data_persistent(self):
        r = pilot.build_template('237153683941','vpc-test','subnet-test','ami-test')['Resources']
        p = r['Instance']['Properties']
        self.assertEqual(p['InstanceType'],'t3a.medium')
        self.assertEqual(p['MetadataOptions']['HttpTokens'],'required')
        self.assertEqual(p['CreditSpecification']['CPUCredits'],'standard')
        self.assertFalse(p['BlockDeviceMappings'][0]['Ebs']['DeleteOnTermination'])
        self.assertTrue(p['BlockDeviceMappings'][0]['Ebs']['Encrypted'])
        self.assertEqual(r['SecurityGroup']['Properties']['SecurityGroupIngress'], [])
        with self.assertRaises(ValueError):
            pilot.build_template('478989801504','vpc-test','subnet-test','ami-test')

if __name__ == '__main__':
    unittest.main()
