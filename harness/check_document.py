"""Offline, read-only DOCX inspection; writes only QA PDF/PNGs and a manifest."""
import argparse
import hashlib
import json
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET
import zipfile
from pypdf import PdfReader

parser=argparse.ArgumentParser()
parser.add_argument('input',type=Path)
parser.add_argument('--output',type=Path,required=True)
parser.add_argument('--expect-text-file',type=Path)
parser.add_argument('--expect-pages',type=int)
parser.add_argument('--expect-dimensional-sheet',action='store_true',help='Require all four original dimensional blocks on one rendered page')
args=parser.parse_args()
source=args.input.resolve(); destination=args.output.resolve()
if source.suffix.lower()!='.docx' or not source.is_file():
    parser.error('Provide an existing DOCX')
destination.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(source) as archive:
    document=ET.fromstring(archive.read('word/document.xml'))
    nodes=document.findall('.//{http://schemas.openxmlformats.org/wordprocessingml/2006/main}t')
    text=' '.join(node.text or '' for node in nodes)
    if not text.strip():
        raise ValueError('The Word file has no editable text')
    media=sum(name.startswith('word/media/') for name in archive.namelist())
    external=[]
    for name in archive.namelist():
        if name.endswith('.rels'):
            for relation in ET.fromstring(archive.read(name)):
                if relation.get('TargetMode')=='External':
                    kind=relation.get('Type','').rsplit('/',1)[-1]
                    if kind!='hyperlink':
                        raise ValueError('An external resource would be needed to render the document')
                    external.append(kind)
    if args.expect_text_file:
        expected=args.expect_text_file.read_text(encoding='utf-8').strip()
        if not expected or expected not in text:
            raise ValueError('Expected text missing from editable Word content')
subprocess.run(['libreoffice','-env:UserInstallation=file:///tmp/hpi-document-profile','--headless','--convert-to','pdf:writer_pdf_Export','--outdir',str(destination),str(source)],check=True,timeout=60,capture_output=True)
pdf=destination/(source.stem+'.pdf')
pages=PdfReader(pdf).pages
if not pages:
    raise ValueError('No pages rendered')
if args.expect_pages is not None and len(pages)!=args.expect_pages:
    raise ValueError(f'Expected {args.expect_pages} rendered pages, got {len(pages)}')
dimensional_page=None
if args.expect_dimensional_sheet:
    headings=['CAMISA','VÁSTAGO','TAPA PRINCIPAL','PISTÓN']
    dimensional_pages=[index+1 for index,page in enumerate(pages) if all(heading in (page.extract_text() or '') for heading in headings)]
    if len(dimensional_pages)!=1:
        raise ValueError('The four dimensional blocks must share exactly one rendered page')
    dimensional_page=dimensional_pages[0]
if args.expect_text_file and ' '.join(expected.split()) not in ' '.join(' '.join(page.extract_text() or '' for page in pages).split()):
    raise ValueError('Expected text missing from rendered Word PDF')
subprocess.run(['pdftoppm','-png','-scale-to','1600',str(pdf),str(destination/'page')],check=True,timeout=60,capture_output=True)
version=subprocess.run(['libreoffice','--version'],check=True,timeout=10,capture_output=True,text=True).stdout.strip()
proof={'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'pages':len(pages),'editableTextNodes':len(nodes),'embeddedMedia':media,'externalHyperlinks':len(external),'renderer':version,'expectedTextChecked':bool(args.expect_text_file),'renderedTextWhitespaceNormalized':bool(args.expect_text_file),'expectedPages':args.expect_pages,'dimensionalSheet':dimensional_page}
(destination/'checks.json').write_text(json.dumps(proof,indent=2),encoding='utf-8')
print(json.dumps(proof))
