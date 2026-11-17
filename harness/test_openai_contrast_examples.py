import unittest
from openai_contrast_examples import augment_examples
class ContrastTests(unittest.TestCase):
 def row(self,ot='100',text='Rellenar y barrenar.',sha='a'):
  return {'id':ot,'source':{'id':'s'+ot,'ot':ot,'sha256':sha,'page':2},'heading':'CILINDRO','scopeKey':'camisa','recommendations':[text]}
 def label(self,ot='100',text='Rellenar y barrenar.',sha='a',level='work'):
  return {'id':'e'+ot+level,'text':text,'level':level,'source':{'id':'s'+ot,'sha256':sha,'page':2}}
 def test_excludes_test_documents_and_requires_source_page_and_text(self):
  records=[self.row(),self.row('2323',sha='b')]
  labels=[self.label(),self.label('2323',sha='b'),self.label(sha='wrong'),self.label(text='Fabricar otra cosa.')]
  result=augment_examples(records,labels,{'2323'},[])
  self.assertEqual(len(result['examples']),1);self.assertEqual(result['examples'][0]['text'],'Rellenar y barrenar.')
 def test_conflicting_labels_are_not_voted_or_assigned(self):
  result=augment_examples([self.row()],[self.label(),self.label(level='minor')],set(),[])
  self.assertEqual(result['examples'],[]);self.assertEqual(len(result['conflicts']),1)
 def test_unlabelled_regular_honing_is_not_automatically_labelled(self):
  result=augment_examples([self.row(text='Dar bruñido regular.')],[],set(),[])
  self.assertEqual(result['examples'],[])
if __name__=='__main__':unittest.main()
