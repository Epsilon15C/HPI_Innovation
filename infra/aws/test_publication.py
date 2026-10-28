import importlib.util
import sys
import unittest
from pathlib import Path

spec=importlib.util.spec_from_file_location('public_https',Path(__file__).with_name('public_https.py'))
publication=importlib.util.module_from_spec(spec)
sys.modules['public_https']=publication
spec.loader.exec_module(publication)

class PublicDeployment(unittest.TestCase):
    def test_ingress_change_preserves_instance(self):
        original={'Resources':{'SecurityGroup':{'Type':'AWS::EC2::SecurityGroup','Properties':{'SecurityGroupIngress':[]}},
            'Instance':{'Type':'AWS::EC2::Instance','Properties':{'ImageId':'keep','InstanceType':'t3a.medium'}}}}
        changed=publication.enable_https(original)
        self.assertEqual(changed['Resources']['Instance'],original['Resources']['Instance'])
        self.assertEqual(original['Resources']['SecurityGroup']['Properties']['SecurityGroupIngress'],[])
        rules=changed['Resources']['SecurityGroup']['Properties']['SecurityGroupIngress']
        self.assertEqual({r['FromPort'] for r in rules},{80,443})
        self.assertTrue(all(r['IpProtocol']=='tcp' and r['FromPort']==r['ToPort'] for r in rules))

    def test_fingerprints_reject_changed_content_with_equal_counts(self):
        before={'tables':{'local_hpi.reports':{'rows':2,'fingerprint':'a'},
                          'local_hpi.access_sessions':{'rows':3,'fingerprint':'old'}},'sequences':{'seq':4}}
        after={'tables':{'local_hpi.reports':{'rows':2,'fingerprint':'a'},
                         'local_hpi.access_sessions':{'rows':0,'fingerprint':'empty'}},'sequences':{'seq':4}}
        publication.verify_restoration(before,after)
        after['tables']['local_hpi.reports']['fingerprint']='changed'
        with self.assertRaises(ValueError): publication.verify_restoration(before,after)
        after['tables']['local_hpi.reports']['fingerprint']='a'
        after['tables']['local_hpi.access_sessions']['rows']=1
        with self.assertRaises(ValueError): publication.verify_restoration(before,after)
        after['tables']['local_hpi.access_sessions']['rows']=0
        before['tables']['local_hpi.client_portal_sessions']={'rows':2,'fingerprint':'old'}
        after['tables']['local_hpi.client_portal_sessions']={'rows':0,'fingerprint':'empty'}
        publication.verify_restoration(before,after)
        after['tables']['local_hpi.client_portal_sessions']['rows']=1
        with self.assertRaises(ValueError): publication.verify_restoration(before,after)

    def test_refuse_to_replace_existing_business_data(self):
        publication.require_empty_target({'sources':0,'saved_evaluations':0})
        with self.assertRaises(ValueError):
            publication.require_empty_target({'sources':0,'saved_evaluations':1})
        with self.assertRaises(ValueError):
            publication.edge_compose('untrusted.example/proxy:latest')

if __name__=='__main__': unittest.main()
