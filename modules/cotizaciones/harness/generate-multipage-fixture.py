"""Caso sintético de dos páginas; no modifica las muestras anteriores."""
import hashlib, json, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
sys.path.insert(0,'/app/processor')
from process import pdf_segments

output=Path('/evidence/fixtures');output.mkdir(parents=True,exist_ok=True)
target=output/'quote-multipage.pdf'
page1=['COTIZACION SINTETICA - PAGINA 1','SEL-1 Sello de piston. Cantidad 2 und. Precio unitario 0 PEN.','Impuestos incluidos. Entrega 0 dias.','Vigente hasta 2026-12-01.']
page2=['COTIZACION SINTETICA - PAGINA 2','BUJ-2 Buje de bronce. Cantidad 3 und.','Precio unitario 12.50 USD. Impuestos no incluidos.','Entrega 5 dias. Vigente hasta 2026-12-02.']
if not target.exists():
    document=canvas.Canvas(str(target),pagesize=(720,440))
    for index,line in enumerate(page1):document.drawString(30,390-index*65,line)
    document.showPage()
    image=Image.new('RGB',(1800,1100),'white');draw=ImageDraw.Draw(image);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',34)
    for index,line in enumerate(page2):draw.text((65,90+index*180),line,fill='black',font=font)
    document.drawImage(ImageReader(image),0,0,width=720,height=440);document.save()
segments=pdf_segments(target)
assert len(segments)==2,'Conservar ambas páginas'
assert [(s['page'],s['method']) for s in segments]==[(1,'native'),(2,'ocr')]
assert all(s['previewBase64'] for s in segments),'Previews de ambas páginas'
assert 'SEL-1' in segments[0]['text'] and 'BUJ-2' in segments[1]['text']
assert segments[1]['metadata']['words'],'Cajas OCR reales en la página escaneada'
manifest={'synthetic':True,'filename':target.name,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'expected':[{'page':1,'reference':'SEL-1','quantity':'2','unitPrice':'0','currency':'PEN','tax':'incluido','leadDays':0,'validUntil':'2026-12-01'},{'page':2,'reference':'BUJ-2','quantity':'3','unitPrice':'12.50','currency':'USD','tax':'excluido','leadDays':5,'validUntil':'2026-12-02'}],'segments':[{key:segment[key] for key in ['text','method','page','metadata']} for segment in segments]}
(output/'quote-multipage-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'event':'fixture_ready','filename':target.name,'sha256':manifest['sha256'],'pages':[{'page':s['page'],'method':s['method'],'words':len(s['metadata'].get('words',[]))} for s in segments]},ensure_ascii=False))
