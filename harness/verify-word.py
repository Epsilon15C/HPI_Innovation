"""Read-only DOCX/PDF checks; optional marked QA copy never changes the source."""
from pathlib import Path
from zipfile import ZipFile
from lxml import etree as E
from PIL import Image,ImageDraw
import argparse,hashlib,json,posixpath
import pdfplumber

NS={'w':'http://schemas.openxmlformats.org/wordprocessingml/2006/main','a':'http://schemas.openxmlformats.org/drawingml/2006/main','r':'http://schemas.openxmlformats.org/officeDocument/2006/relationships','wp':'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing','dc':'http://purl.org/dc/elements/1.1/'}
p=argparse.ArgumentParser();p.add_argument('docx',type=Path);p.add_argument('--rendered',type=Path);p.add_argument('--photos',type=int);p.add_argument('--code');p.add_argument('--edit-copy',type=Path);p.add_argument('--out',type=Path);args=p.parse_args()
with ZipFile(args.docx) as z:
 assert z.testzip() is None,'ZIP CRC failed'
 for name in z.namelist():
  if name.endswith('.xml') or name.endswith('.rels'):E.fromstring(z.read(name))
 d=E.fromstring(z.read('word/document.xml'));texts=d.xpath('//w:t/text()',namespaces=NS)
 photos=d.xpath('//wp:docPr[starts-with(@name,"Fotografía ")]',namespaces=NS)
 if args.photos is not None:assert len(photos)==args.photos,(len(photos),args.photos)
 protection=E.fromstring(z.read('word/settings.xml')).xpath('//w:documentProtection',namespaces=NS)
 assert not any(item.get('{'+NS['w']+'}enforcement') in ['1','true','on'] for item in protection),'Editing protection enabled'
 links={item.get('Id'):item.get('Target') for item in E.fromstring(z.read('word/_rels/document.xml.rels'))}
 for blip in d.xpath('//a:blip',namespaces=NS):
  rid=blip.get('{'+NS['r']+'}embed');target=links.get(rid)
  assert target and posixpath.normpath('word/'+target) in z.namelist(),rid
 identity=' '.join(E.fromstring(z.read('docProps/core.xml')).xpath('//dc:identifier/text()',namespaces=NS))
 if args.code:assert args.code in identity,(args.code,identity)
 result={'file':args.docx.name,'sha256':hashlib.sha256(args.docx.read_bytes()).hexdigest(),'bytes':args.docx.stat().st_size,'zipXmlValid':True,'photographs':len(photos),'nativeTextRuns':len(texts),'nativeTables':len(d.xpath('//w:tbl',namespaces=NS)),'editingProtected':False,'identity':identity,'qaEditsPresent':all(any(marker in t for t in texts) for marker in ['EDICIÓN QA','DATOS GENERALES QA'])}
 if args.edit_copy:
  title=d.xpath('/w:document/w:body/w:p//w:t',namespaces=NS)[0];title.text=(title.text or '')+' · EDICIÓN QA'
  label=d.xpath('/w:document/w:body/w:tbl//w:t',namespaces=NS)[0];label.text=(label.text or '')+' QA'
  args.edit_copy.parent.mkdir(parents=True,exist_ok=True)
  with ZipFile(args.edit_copy,'w') as dest:
   for info in z.infolist():dest.writestr(info,E.tostring(d,xml_declaration=True,encoding='UTF-8',standalone=True) if info.filename=='word/document.xml' else z.read(info.filename))
  result['qaCopy']=str(args.edit_copy)
if args.rendered:
 pdfs=list(args.rendered.glob('*.pdf'));assert len(pdfs)==1,pdfs
 pages=[]
 with pdfplumber.open(pdfs[0]) as pdf:
  for index,page in enumerate(pdf.pages):
   text=page.extract_text() or '';words=page.extract_words()
   pages.append({'page':index+1,'header':'HPI-OP-F004' in text,'footer':'ventas@hpisac.com' in text,'images':len(page.images),'words':len(words),'outOfPageWords':len([w for w in words if w['x0']<-1 or w['x1']>page.width+1 or w['top']<-1 or w['bottom']>page.height+1])})
 result['pages']=pages;result['renderedPages']=len(pages)
 assert all(page['header'] and page['footer'] and not page['outOfPageWords'] for page in pages),pages
 images=[args.rendered/f'page-{i+1}.png' for i in range(len(pages))];assert all(path.exists() for path in images)
 sheet=Image.new('RGB',(1200,((len(images)+3)//4)*450),'#e5ecee');draw=ImageDraw.Draw(sheet)
 for i,path in enumerate(images):
  im=Image.open(path);im.thumbnail((285,415));x=i%4*300+(300-im.width)//2;y=i//4*450+24;sheet.paste(im,(x,y));draw.text((i%4*300+12,i//4*450+5),f'Pagina {i+1}',fill='black')
 sheet.save(args.rendered/'all-pages.jpg',quality=92)
if args.out:args.out.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(result,ensure_ascii=False,indent=2))
