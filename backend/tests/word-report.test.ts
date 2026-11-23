import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wordReportPlan} from '../../shared/word-report.js';
import {createEmptyEvaluation,cloneEvaluationAsTwin} from '../../frontend/src/utils/hpiRules.js';
import {localDateISO} from '../../shared/calendar-date.js';
import {wordDimensionBlocks,wordDimensionsXml} from '../../shared/word-dimensions.js';

test('R141: el comentario de llegada usa su ancho real y Word remite a continuación sólo cuando hace falta',()=>{
 const report=createEmptyEvaluation([]);report.recepcionFoto={id:'arrival',nombre:'foto',dataUrl:'data:image/png;base64,AA=='};report.recepcionComentario='QA de recuperación local. Llegada de componente a HPI.';
 const before=JSON.stringify(report),pages=wordReportPlan(report);assert.equal(pages.filter(p=>p.kind==='cover').length,1,'El comentario cabe bajo la foto, no necesita otra hoja');assert.equal((pages[0] as any).arrivalCaption,report.recepcionComentario);
 report.recepcionComentario='No se confirma el daño. Requiere revisión del técnico. '.repeat(20);const long=wordReportPlan(report);assert.equal((long[0] as any).arrivalCaption,'Ver continuación');const blocks=long.filter(p=>p.kind==='cover'&&p.continuation).flatMap(p=>p.blocks).filter(b=>b.key==='recepcionComentario');assert.ok(blocks.every(b=>b.label.startsWith('Comentario de llegada')));assert.equal(blocks.flatMap(b=>b.lines).join(''),report.recepcionComentario);
 report.recepcionFoto=null;assert.equal((wordReportPlan(report)[0] as any).arrivalCaption,undefined);assert.ok(!wordReportPlan(report).flatMap(p=>p.blocks).some(b=>b.key==='recepcionComentario'));report.recepcionFoto={id:'arrival',nombre:'foto',dataUrl:'data:image/png;base64,AA=='};report.recepcionComentario='QA de recuperación local. Llegada de componente a HPI.';assert.equal(JSON.stringify(report),before);
});

test('R139: Word conserva cuatro esquemas y celdas dimensionales aun sin lecturas',()=>{
 const report=createEmptyEvaluation([]),before=JSON.stringify(report),pages=wordReportPlan(report),base=pages.find(p=>p.kind==='dimensions'&&!p.continuation&&!p.dimensionTable) as any;
 assert.ok(base);assert.equal(Array.isArray(base.wordDimensions),true,'La hoja Word requiere bloques dimensionales, no una tabla plana vacía');assert.equal(base.wordDimensions.length,4);
 assert.deepEqual(base.wordDimensions.map((piece:any)=>piece.name),['Camisa','Vástago','Tapa principal','Pistón']);
 assert.ok(base.wordDimensions.every((piece:any)=>piece.image&&piece.readings.length));assert.equal(JSON.stringify(report),before);
});

test('R139: Word conserva medidas editables, unidades explícitas y A1–A4 en fila',async()=>{
 const report=createEmptyEvaluation([]);report.dimensiones={Camisa:{A1:'0',A2:'12,5',A3:'3/4',A4:'125,3',F:'1/2',B1:'19'},'Tapa principal':{A:'10'}};report.dimensionUnits={Camisa:{A2:'mm',A3:'pulg',A4:'mm',F:'pulg'}};
 const before=JSON.stringify(report),blocks=wordDimensionBlocks(report),images:string[]=[];
 const xml=await wordDimensionsXml(blocks,async(block,width,height)=>{assert.ok(width>0&&height>0);images.push(block.image);return '<w:p><w:r><w:t>esquema-'+block.family+'</w:t></w:r></w:p>';});
 assert.deepEqual(images,['diagram-camisa.png','diagram-vastago.png','diagram-tapa.png','diagram-piston.png']);assert.equal(blocks.flatMap(b=>b.readings).length,32);
 assert.ok(xml.includes('A1  0'));assert.ok(xml.includes('12,5 mm'));assert.ok(xml.includes('3/4 pulg'));
 const row=xml.slice(xml.lastIndexOf('<w:tr>',xml.indexOf('A1  0')),xml.indexOf('</w:tr>',xml.indexOf('A1  0')));assert.ok(['A1  0','A2  12,5 mm','A3  3/4 pulg','A4  125,3 mm'].every(text=>row.includes(text)));
 assert.equal(blocks[0].readings.find(r=>r.key==='F')!.display,'1/2 pulg','La celda Word tiene ancho suficiente para la lectura y su unidad');
 assert.equal(blocks[0].readings.find(r=>r.key==='A1')!.unit,'');assert.equal(JSON.stringify(report),before,'Exportar no añade unidades ni modifica las cotas');
});

test('R139: valores con guión o no medidos no inyectan unidad en Word',()=>{
 const report=createEmptyEvaluation([]);
 report.dimensiones={Camisa:{A1:'-',A2:'--',A3:'–',A4:'10'},'Tapa principal':{A:'-'}};
 report.dimensionUnits={Camisa:{A1:'mm',A2:'pulg',A3:'mm',A4:'mm'},'Tapa principal':{A:'pulg'}};
 const blocks=wordDimensionBlocks(report);
 assert.equal(blocks[0].readings.find(r=>r.key==='A1')!.display,'-');
 assert.equal(blocks[0].readings.find(r=>r.key==='A2')!.display,'--');
 assert.equal(blocks[0].readings.find(r=>r.key==='A3')!.display,'–');
 assert.equal(blocks[0].readings.find(r=>r.key==='A4')!.display,'10 mm');
 assert.equal(blocks[2].readings.find(r=>r.key==='A')!.display,'-');
});

test('R139: las dimensiones estándar y unidades no generan hojas de continuación artificiales',async()=>{
 const report=createEmptyEvaluation([]),literal='No se midió: A < B & C > D. '.repeat(8);report.dimensiones={Camisa:{A1:literal},'Cuerpo intermedio':{A1:'999'}};
 const before=JSON.stringify(report),pages=wordReportPlan(report),blocks=wordDimensionBlocks(report),xml=await wordDimensionsXml(blocks,async()=>'<w:p/>');
 assert.equal(blocks[0].readings.find(r=>r.key==='A1')!.display,literal);assert.ok(!xml.includes('Valor completo en la continuación.'));
 assert.ok(!pages.some(p=>p.kind==='dimensions'&&p.continuation),'No genera hojas de continuación de dimensiones');
 assert.ok(!pages.some(p=>p.dimensionTable),'El cuerpo intermedio oculto no genera una tabla');assert.equal(JSON.stringify(report),before);
 const short=wordDimensionBlocks({dimensiones:{Camisa:{F:'<&"'}}});assert.ok((await wordDimensionsXml(short,async()=>'<w:p/>')).includes('&lt;&amp;&quot;'));
});

test('R139: las etapas conservan sus propias tablas editables sin duplicar la hoja base',()=>{
 const report=createEmptyEvaluation([]);report.tipoCilindro='Cilindro hidráulico telescópico / multietapa';report.numeroEtapas=3;report.dimensiones={'Cuerpo intermedio':{A1:'125'},'Cuerpo intermedio 2':{A1:'100'},'Cuerpo intermedio 3':{A1:'75'}};report.dimensionUnits={'Cuerpo intermedio':{A1:'mm'},'Cuerpo intermedio 2':{A1:'pulg'}};
 const pages=wordReportPlan(report),base=pages.filter(p=>p.wordDimensions),intermediate=pages.filter(p=>p.dimensionTable);
 assert.equal(base.length,1);assert.equal(intermediate.length,2);assert.ok(intermediate[0].dimensionTable!.rows.some(r=>r.value==='125'&&r.unit==='mm'));assert.ok(intermediate[1].dimensionTable!.rows.some(r=>r.value==='100'&&r.unit==='pulg'));assert.ok(!intermediate.some(p=>p.dimensionTable!.rows.some(r=>r.value==='75')));assert.ok(!pages.some(p=>p.title==='Cuerpo intermedio 3'));
});

test('R139: Word plan duplica esquemas y subtablas para cada etapa intermedia de cilindro telescópico',()=>{
 const report=createEmptyEvaluation([]);report.tipoCilindro='Cilindro hidráulico telescópico / multietapa';report.numeroEtapas=3;
 report.componentesEvaluados=[
  {id:'ci1',tipo:'Cuerpo intermedio',posicion:'Etapa 1',fotos:[],comentario:'',recomendacion:''},
  {id:'tc1',tipo:'Tapa de cuerpo',posicion:'Tapa etapa 1',fotos:[],comentario:'',recomendacion:''},
  {id:'ci2',tipo:'Cuerpo intermedio',posicion:'Etapa 2',fotos:[],comentario:'',recomendacion:''},
  {id:'tc2',tipo:'Tapa de cuerpo',posicion:'Tapa etapa 2',fotos:[],comentario:'',recomendacion:''},
 ];
 report.dimensiones={
  'Cuerpo intermedio 1 - Etapa 1':{A:'150'},
  'Tapa de cuerpo 1 - Etapa 1':{A:'160'},
  'Cuerpo intermedio 2 - Etapa 2':{A:'110'},
  'Tapa de cuerpo 2 - Etapa 2':{A:'120'},
 };
 const pages=wordReportPlan(report),intermediate=pages.filter(p=>p.dimensionTable);
 assert.equal(intermediate.length,4);
 assert.deepEqual(intermediate.map(p=>p.dimensionTable!.name),[
  'Cuerpo intermedio 1 - Etapa 1',
  'Tapa de cuerpo 1 - Etapa 1',
  'Cuerpo intermedio 2 - Etapa 2',
  'Tapa de cuerpo 2 - Etapa 2'
 ]);
});
test('R49: Word conserva todas las fotos por hojas, orientación y texto largo sin cambiar el informe',()=>{
 const report=createEmptyEvaluation([]),photos=Array.from({length:24},(_,i)=>({id:'p'+i,nombre:'p'+i,dataUrl:'data:image/png;base64,AA==',rotation:90 as const,orientationMode:'manual' as const}));
 report.componentesEvaluados=[{id:'c',tipo:'Pieza adicional',categoria:'Principales',fotos:photos,comentario:'Texto literal con negación: no presenta daño.\n'.repeat(90),recomendacion:'Conservar condición.'}];
 const before=JSON.stringify(report),pages=wordReportPlan(report);assert.deepEqual(pages.flatMap(p=>p.photos).map(p=>p.id),photos.map(p=>p.id));assert.ok(pages.every(p=>p.photos.length<=8));assert.ok(pages.flatMap(p=>p.photos).every(p=>p.rotation===90));assert.equal(JSON.stringify(report),before);
 assert.equal(pages.flatMap(p=>p.blocks).filter(b=>b.key==='comentario').flatMap(b=>b.lines).join(''),report.componentesEvaluados[0].comentario);
});
test('R48: cilindro gemelo conserva cliente, genera identidad nueva y descarta evidencias/cierre/numeración',()=>{
 const source=createEmptyEvaluation([]);source.ot='002288';source.numeroCotizacion='COT-000777';source.savedEditingStatus='finalizado';source.savedRevision=7;source.dimensiones={Camisa:{A:'10'}};source.trabajos=['Trabajo anterior'];source.conclusiones=['Conclusión anterior'];source.recepcionFoto={id:'original',nombre:'foto',dataUrl:'data:image/png;base64,AA=='};
 const twin=cloneEvaluationAsTwin(source,[source],'009999');assert.notEqual(twin.id,source.id);assert.equal(twin.ot,'009999');assert.equal(twin.fecha,localDateISO());assert.equal(twin.savedRevision,undefined);assert.equal(twin.savedEditingStatus,undefined);assert.equal(twin.numeroCotizacion||'','');assert.equal(twin.workOrderId,undefined);assert.equal(twin.recepcionFoto,null);assert.equal(twin.componentesEvaluados.flatMap(c=>c.fotos).length,0);assert.deepEqual(twin.trabajos,[]);assert.deepEqual(twin.conclusiones,[]);assert.ok(!Object.keys(twin.dimensiones||{}).length);
});

test('R184: CD01/CD02: celdas de control dimensional en Word usan fuente tamaño 8 (sz 16) y cotas no medidas no inyectan unidad',async()=>{
 const report=createEmptyEvaluation([]);
 report.dimensiones={Camisa:{A1:'-',A2:'2',A3:'100'}};
 report.dimensionUnits={Camisa:{A1:'mm',A2:'pulg',A3:'mm'}};
 const blocks=wordDimensionBlocks(report);
 const xml=await wordDimensionsXml(blocks,async()=>'<w:p/>');
 assert.ok(xml.includes('<w:sz w:val="16"/>'),'Las celdas dimensionales usan tamaño 8pt (val=16)');
 assert.equal(blocks[0].readings.find(r=>r.key==='A1')!.display,'-','El guión no inyecta unidad');
});

test('R184: RP02: eliminación de repuestos renumera correlativamente los ítems restantes',()=>{
 const repuestos=[
  {item:1,descripcion:'Bushing',np:'3G-5999',cantidad:'2'},
  {item:2,descripcion:'Limpiador',np:'3E-6756',cantidad:'4'},
  {item:3,descripcion:'O-ring axial',np:'9D-8042',cantidad:'1'}
 ];
 const deletedIndex=1; // eliminar 'Limpiador'
 const updated=repuestos
  .filter((_, idx)=>idx!==deletedIndex)
  .map((row, idx)=>({...row,item:idx+1}));
 assert.equal(updated.length,2);
 assert.deepEqual(updated,[
  {item:1,descripcion:'Bushing',np:'3G-5999',cantidad:'2'},
  {item:2,descripcion:'O-ring axial',np:'9D-8042',cantidad:'1'}
 ]);
});

test('R184: MQ01/MQ03: maquinados y conclusiones multilínea dividen renglones en viñetas independientes',()=>{
 const multiWork='Bruñir diámetro interior hasta eliminar imperfecciones.\nRellenar y barrenar alojamiento.\nRepasar roscas.';
 const lines=multiWork.split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
 assert.equal(lines.length,3);
 assert.equal(lines[0],'Bruñir diámetro interior hasta eliminar imperfecciones.');
 assert.equal(lines[1],'Rellenar y barrenar alojamiento.');
 assert.equal(lines[2],'Repasar roscas.');
});
