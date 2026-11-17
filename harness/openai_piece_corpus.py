"""Read-only PDF piece extraction for the bounded OpenAI pilot; no API or database."""
import hashlib,json,re,sys,unicodedata
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def norm(value):return re.sub(r'\s+',' ',''.join(c for c in unicodedata.normalize('NFD',value.lower()) if unicodedata.category(c)!='Mn')).strip()
def heading(line):
 value=norm(line).rstrip(':').strip();value=re.sub(r'\s+n[°ºo]?\s*parte.*$','',value).strip()
 if value in ['cilindro','camisa','cilindro / camisa']:return ('camisa',None)
 if value in ['vastago','tapa','tapa principal','tapa y sobre tapa','piston','embolo']:
  return ({'vastago':'vastago','tapa':'tapa','tapa principal':'tapa','tapa y sobre tapa':'tapa','piston':'piston','embolo':'piston'}[value],None)
 match=re.fullmatch(r'cuerpo intermedio\s+(\d+)',value)
 if match:return ('intermedio',int(match.group(1)))
 return None
def bullets(text):
 chunks=re.split(r'(?m)^\s*[•●◦]\s*',text)
 return [re.sub(r'\s+',' ',chunk).strip() for chunk in chunks if chunk.strip()]
def parse_page(text):
 lines=text.splitlines();starts=[(i,heading(line)) for i,line in enumerate(lines) if heading(line)]
 rows=[]
 for index,(start,piece) in enumerate(starts):
  end=starts[index+1][0] if index+1<len(starts) else len(lines)
  section=[]
  for line in lines[start+1:end]:
   if re.search(r'@|https?://|\bwww\.|^\s*(?:CALLE |PHONE:|6\.\s*CONTROL)',line,re.I):break
   if line.strip().endswith(':') and line.strip()==line.strip().upper() and not re.fullmatch(r'(COMENTARIOS|RECOMENDACIONES)\s*:',line.strip(),re.I):break
   section.append(line)
  body='\n'.join(section);comments=re.search(r'COMENTARIOS\s*:',body,re.I);recommendation=re.search(r'RECOMENDACIONES\s*:',body,re.I)
  if not comments or not recommendation or recommendation.start()<comments.end():continue
  observations=bullets(body[comments.end():recommendation.start()]);recommendations=bullets(body[recommendation.end():])
  if not observations or not recommendations or '\ufffd' in body:continue
  family,stage=piece
  variant=':principal' if norm(lines[start]).startswith('tapa principal') else ':conjunto' if norm(lines[start]).startswith('tapa y sobre tapa') else ''
  rows.append({'heading':lines[start].strip(),'family':family,'stage':stage,'scopeKey':family+(f':{stage}' if stage is not None else variant),'observations':observations,'recommendations':recommendations,'rawSection':body.strip()})
 return rows
def digest(data):return hashlib.sha256(data).hexdigest()
def build():
 sys.path.insert(0,str(ROOT/'.local/tools/pdf-research'));import pymupdf
 seed=json.loads((ROOT/'.local/data/seed.json').read_text(encoding='utf-8'));records=[];unmapped=0
 for source in seed['sources']:
  path=ROOT/'.local/data/originals'/(source['sha256']+'.pdf')
  if digest(path.read_bytes())!=source['sha256']:raise ValueError('source_hash')
  with pymupdf.open(path) as document:
   for page in document:
    text=page.get_text(sort=True);rows=parse_page(text)
    if 'RECOMENDACIONES' in text and not rows:unmapped+=1
    for row in rows:
     identity=[source['sha256'],page.number+1,row['heading'],row['rawSection']]
     row.update({'id':digest(json.dumps(identity,ensure_ascii=False).encode()),'source':{'id':source['id'],'sha256':source['sha256'],'ot':source['report']['ot'],'page':page.number+1},'extraction':'pdf-heading-bounded-v1','associationReview':'literal_heading_extracted; four source pages visually checked; others pending','blockSha256':digest(row['rawSection'].encode())})
     records.append(row)
 holdouts={'2321','2323','2328','2115'};examples=[];seen=set()
 for row in records:
  if row['source']['ot'] in holdouts:continue
  for text in row['recommendations']:
   value=norm(text);level='minor' if 'brunid' in value and 'minim' in value else 'work' if re.search(r'\bfabric(?:ar|acion)\b',value) else None
   if not level or len(text)>300 or value in seen or re.search(r'\b(no|si|solo si|evaluar)\b',value):continue
   if level=='minor' and sum(e['level']=='minor' for e in examples)>=5:continue
   if level=='work' and sum(e['level']=='work' for e in examples)>=4:continue
   seen.add(value);examples.append({'id':'pdf-'+row['id'][:14]+'-'+str(len(examples)),'text':text,'level':level,'source':{**row['source'],'heading':row['heading'],'scopeKey':row['scopeKey'],'blockId':row['id']},'reviewStatus':'proposed_existing_policy; technical_review_pending'})
 target=ROOT/'.local/data/openai-piece-corpus-v1.json'
 result={'schemaVersion':1,'records':records,'examples':examples,'heldOutOts':sorted(holdouts),'unmappedRecommendationPages':unmapped,'limits':'Heading-bounded extraction; no accuracy/technical-review claim; exact repeated phrases can overlap held-out documents.'}
 target.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
 print(json.dumps({'records':len(records),'examples':len(examples),'sourceDocuments':len(set(r['source']['sha256'] for r in records)),'trainingOts':sorted(set(e['source']['ot'] for e in examples)),'heldOutOts':sorted(holdouts),'unmappedPages':unmapped,'target':str(target)},ensure_ascii=True))
if __name__=='__main__':build()
