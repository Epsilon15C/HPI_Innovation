"""Libro sintético de dos hojas; conserva el archivo original si ya existe."""
import hashlib,json
from pathlib import Path
from openpyxl import Workbook,load_workbook
folder=Path('/evidence/fixtures');folder.mkdir(parents=True,exist_ok=True)
target=folder/'quote-sheets.xlsx'
head=['referencia','descripcion','cantidad','unidad','precio_unitario','moneda','impuestos','plazo_dias','vigencia','categoria']
values=[['SEL-1','Sello',2,'und',0,'PEN','incluido',0,'2026-12-01','repuesto'],['BUJ-2','Buje',3,'und',12.50,'USD','excluido',5,'2026-12-02','repuesto'],['SRV-3','Inspección',1,'h',100,'PEN','no_indicado',1,'2026-12-03','servicio']]
if not target.exists():
    book=Workbook();first=book.active;first.title='Repuestos';first.append(head);first.append(values[0]);first.append([None]*len(head));first.append(values[1]);second=book.create_sheet('Servicios');second.append(head);second.append(values[2]);book.save(target);book.close()
book=load_workbook(target,read_only=True,data_only=False)
expected=[]
for sheet,row,reference in [('Repuestos',2,'SEL-1'),('Repuestos',4,'BUJ-2'),('Servicios',2,'SRV-3')]:
    actual=list(next(book[sheet].iter_rows(min_row=row,max_row=row,values_only=True)));assert actual[0]==reference
    expected.append(dict(zip(head,actual),sheet=sheet,sourceRow=row))
book.close()
manifest={'synthetic':True,'sha256':hashlib.sha256(target.read_bytes()).hexdigest(),'filename':target.name,'expected':expected}
(folder/'quote-sheets-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps({'fixture':target.name,'sha256':manifest['sha256'],'positions':[(item['sheet'],item['sourceRow']) for item in expected]}))
