"""Build contrastive pilot examples from existing labels and literal PDF piece blocks."""
import json,re,hashlib,unicodedata
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def canon(text):return re.sub(r'[^a-z0-9]+',' ',unicodedata.normalize('NFKD',text).encode('ascii','ignore').decode().lower()).strip()
def augment_examples(records,labelled,holdouts,base):
 groups={};rejected=0
 for label in [*base,*labelled]:
  source=label.get('source') or {};matches=[]
  for row in records:
   if row['source']['ot'] in holdouts:continue
   if any(row['source'].get(key)!=source.get(key) for key in ['id','sha256','page']):continue
   for text in row['recommendations']:
    if canon(text)==canon(label['text']):matches.append((row,text))
  if not matches or label.get('level') not in ['good','minor','work']:rejected+=1;continue
  for row,text in matches:
   key=canon(text);group=groups.setdefault(key,[])
   group.append({'text':text,'level':label['level'],'source':{**row['source'],'heading':row['heading'],'scopeKey':row['scopeKey'],'blockId':row['id']},'labelOrigin':label['id']})
 examples=[];conflicts=[]
 for key,group in groups.items():
  levels=sorted(set(row['level'] for row in group))
  if len(levels)!=1:conflicts.append({'text':group[0]['text'],'levels':levels,'sources':[row['source'] for row in group]});continue
  first=group[0];examples.append({'id':'contrast-'+hashlib.sha256(key.encode()).hexdigest()[:16],**first,'supportingSources':[row['source'] for row in group],'reviewStatus':'inherited_operational_label; technical_review_pending'})
 return {'examples':examples,'conflicts':conflicts,'rejectedLabelRecords':rejected}
def build():
 corpus_path=ROOT/'.local/data/openai-piece-corpus-v1.json';labels_path=ROOT/'.local/data/classifier-examples-v2.json'
 corpus=json.loads(corpus_path.read_text(encoding='utf-8'));registry=json.loads(labels_path.read_text(encoding='utf-8'))['config']['examples'];holdouts=set(corpus['heldOutOts'])|{'2351'}
 result=augment_examples(corpus['records'],registry,holdouts,corpus['examples']);result.update({'schemaVersion':2,'parentCorpusSha256':hashlib.sha256(corpus_path.read_bytes()).hexdigest(),'labelRegistrySha256':hashlib.sha256(labels_path.read_bytes()).hexdigest(),'heldOutOts':sorted(holdouts),'limits':'Existing operational labels only; no technical approval. Deduplicated literal phrases can overlap test text. Regular and unspecified honing not newly labelled.'})
 target=ROOT/'.local/data/openai-contrast-examples-v2.json';encoded=json.dumps(result,ensure_ascii=False,indent=2)
 if target.exists() and target.read_text(encoding='utf-8')!=encoded:raise ValueError('Existing dataset differs; create a new version instead of overwriting')
 target.write_text(encoded,encoding='utf-8')
 print(json.dumps({'examples':len(result['examples']),'conflicts':len(result['conflicts']),'trainingDocuments':len(set(e['source']['sha256'] for e in result['examples'])),'levels':{level:sum(e['level']==level for e in result['examples']) for level in ['good','minor','work']},'holdouts':sorted(holdouts),'target':str(target)},ensure_ascii=True))
if __name__=='__main__':build()
