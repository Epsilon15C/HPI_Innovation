"""Datos sintéticos reproducibles. No documentos de proveedores reales."""
import csv, json, subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from openpyxl import Workbook

output=Path('/evidence/fixtures');output.mkdir(parents=True,exist_ok=True)
lines=['COTIZACION FICTICIA HPI','SEL-1 Sello de piston. Cantidad 2 und. Precio unitario 0 PEN.','Impuestos incluidos. Entrega 0 dias.','Vigente hasta 2026-12-01.']
(output/'quote.txt').write_text('\n'.join(lines),encoding='utf-8')
image=Image.new('RGB',(1800,1100),'white');draw=ImageDraw.Draw(image);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',34)
for index,line in enumerate(lines):draw.text((70,90+index*125),line,fill='black',font=font)
image.save(output/'quote.png');image.save(output/'quote.jpg',quality=94);image.save(output/'quote.webp',quality=94)
pdf=canvas.Canvas(str(output/'quote-native.pdf'),pagesize=(720,440))
for index,line in enumerate(lines):pdf.drawString(30,390-index*65,line)
pdf.save()
pdf=canvas.Canvas(str(output/'quote-scanned.pdf'),pagesize=(720,440));pdf.drawImage(ImageReader(image),0,0,width=720,height=440);pdf.save()
pdf=canvas.Canvas(str(output/'quote-mixed.pdf'),pagesize=(720,440));pdf.drawString(30,420,'Anexo de oferta: documento mixto');pdf.drawImage(ImageReader(image),0,0,width=720,height=400);pdf.save()
headers=['referencia','descripcion','cantidad','unidad','precio_unitario','moneda','impuestos','plazo_dias','vigencia','categoria']
rows=[[f'ITEM-{index:04d}',f'Sello de prueba {index}',2,'und','0' if index==1 else '12.50','PEN','incluido',0,'2026-12-01','repuesto'] for index in range(1,501)]
for filename,delimiter in [('quote-500.csv',';'),('quote-500.tsv','\t')]:
    with (output/filename).open('w',encoding='utf-8',newline='') as file:
        writer=csv.writer(file,delimiter=delimiter);writer.writerow(headers);writer.writerows(rows)
workbook=Workbook();sheet=workbook.active;sheet.title='Cotizacion';sheet.append(headers)
for row in rows:sheet.append(row)
workbook.save(output/'quote-500.xlsx')
speech='Cotizacion de prueba. Sello de piston. Cantidad dos unidades. Precio unitario cero soles. Incluye impuestos. Entrega cero dias. Valida hasta el primero de diciembre de dos mil veintiseis.'
(output/'voice-reference.txt').write_text(speech,encoding='utf-8')
subprocess.run(['espeak-ng','-v','es','-s','135','-w',str(output/'voice.wav'),speech],check=True)
for extension,codec in [('mp3','libmp3lame'),('ogg','libopus'),('m4a','aac'),('webm','libopus')]:subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-i',str(output/'voice.wav'),'-c:a',codec,str(output/f'voice.{extension}')],check=True)
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','lavfi','-i','color=c=white:s=640x360:r=10','-i',str(output/'voice.wav'),'-c:v','libx264','-preset','ultrafast','-c:a','aac','-shortest',str(output/'voice.mp4')],check=True)
manifest={'synthetic':True,'speechGenerator':'espeak-ng/es/135','expected':{'documentKind':'quote','descriptionContains':'Sello','quantity':2,'unitPrice':0,'currency':'PEN','tax':'incluido','leadDays':0,'validUntil':'2026-12-01','category':'repuesto'},'files':[p.name for p in output.iterdir() if p.suffix in ['.txt','.png','.jpg','.webp','.pdf','.csv','.tsv','.xlsx','.wav','.mp3','.ogg','.m4a','.webm','.mp4']]}
(output/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'fixtures':len(manifest['files']),'folder':str(output),'synthetic':True}))
