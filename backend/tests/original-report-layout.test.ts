import {test} from 'node:test';
import assert from 'node:assert/strict';
import {originalReportPages,dimensionCell,reportPhotoGrid,reportPhotoPosition} from '../../shared/original-report-layout.js';
import {getMissingRequirements,generalStepProgress,formStepProgress,formStepSummary,getDetailedMissingRequirements,patchEvaluationComponent} from '../../frontend/src/utils/hpiRules.js';
import type {Evaluation} from '../../frontend/src/types/hpi.js';

function fixture():Evaluation{return {id:'layout-fixture',ev:'PRUEBA',ot:'PRUEBA',cliente:'Cliente de prueba',fecha:'2026-10-19',atencion:'',referencia:'',guia:'',descripcion:'Cilindro',modelo:'Modelo de prueba',marca:'Marca de prueba',aplicacion:'Prueba',serie:'',parte:'',horas:'',tipoCilindro:'Cilindro hidráulico simple',numeroEtapas:1,maquinaDescripcion:'Máquina',maquinaModelo:'Modelo',maquinaMarca:'Marca',maquinaSerie:'',horometro:'',estado:'Borrador',revision:1,recepcionFoto:{id:'arrival',nombre:'Recepción',dataUrl:'/test/arrival.png'},componentesEvaluados:[{id:'camisa',tipo:'Cilindro / camisa',categoria:'Principales',fotos:Array.from({length:10},(_,i)=>({id:'photo-'+i,nombre:'Foto '+i,dataUrl:'/test/'+i+'.png'})),comentario:'No presenta corrosión. Revisar las medidas.',recomendacion:'Comprobar con el criterio informado.'},{id:'rod',tipo:'Vástago',categoria:'Principales',fotos:[],comentario:'',recomendacion:''}],dimensiones:{Camisa:{A1:'4.501',B1:'4.720'}},repuestos:[{item:1,descripcion:'Sello de prueba',np:'',cantidad:'1'}],trabajos:['Verificar dimensiones.'],conclusiones:['Pendiente de revisión humana.'],docx:'',pdf:'',motivo:'',emitidos:[]};}

test('R120: sin foto no hay llegada ni continuación de su comentario; conservar datos',()=>{
 const r=fixture();r.recepcionFoto=null;r.recepcionComentario='Texto de llegada. '.repeat(600);const before=JSON.stringify(r),pages=originalReportPages(r),cover=pages[0] as any;
 assert.equal(cover.showArrival,false);assert.equal(cover.title,'Datos generales');assert.equal(pages.filter(p=>p.kind==='cover').length,1);assert.equal(JSON.stringify(r),before);
 r.recepcionFoto={id:'empty',nombre:'Sin imagen',dataUrl:'  '};assert.equal((originalReportPages(r)[0] as any).showArrival,false);
 r.recepcionFoto={id:'real',nombre:'Llegada',dataUrl:'/real.jpg'};r.recepcionComentario='Llegó el componente.';assert.equal((originalReportPages(r)[0] as any).showArrival,true);
});
test('R120: conclusiones vacías no producen encabezado ni hoja después de maquinado largo',()=>{
 const r=fixture();r.conclusiones=['','  ','\n'];const before=JSON.stringify(r);
 for(const work of [['Trabajo breve.'],Array.from({length:16},(_,i)=>'Trabajo real '+i)]){r.trabajos=work;const pages=originalReportPages(r);assert.ok(!pages.some(p=>p.kind==='conclusions'));assert.ok(!pages.some(p=>p.sections?.includes('conclusions')));assert.ok(!pages.some(p=>p.blocks.some(b=>b.key==='closing-heading'||b.key.startsWith('conclusions:'))));}
 r.trabajos=['Verificar dimensiones.'];assert.equal(JSON.stringify(r),before);
 r.conclusiones=['  ','Conclusión documentada.',''];const pages=originalReportPages(r);assert.equal(pages.flatMap(p=>p.blocks.filter(b=>b.key.startsWith('conclusions:'))).length,1);assert.ok(pages.some(p=>p.blocks.some(b=>b.lines.includes('Conclusión documentada.'))));
});

test('R82: dos cuerpos intermedios tienen tablas/hojas independientes, sin duplicar ni perder cero o unidad sola',()=>{
 const r=fixture(),baseline=originalReportPages(r);
 assert.ok(!baseline.some(p=>(p as any).dimensionTable));
 r.tipoCilindro='Cilindro hidráulico telescópico / multietapa';r.numeroEtapas=3;
 r.dimensiones!['Cuerpo intermedio']={A:'0',B:'152.40',C:'1200',Dureza:'Por medir'};
 r.dimensiones!['Cuerpo intermedio 2']={A:'101.60',E:'Sin medir','Lectura extra':'No aplica'};
 r.dimensionUnits={'Cuerpo intermedio':{A:'mm','Espesor de Cr':'µm'},'Cuerpo intermedio 2':{A:'mm'}};
 const before=JSON.stringify(r),pages=originalReportPages(r),tables=pages.filter(p=>(p as any).dimensionTable).map(p=>(p as any).dimensionTable);
 assert.deepEqual(tables.map(t=>t.name),['Cuerpo intermedio','Cuerpo intermedio 2']);
 assert.ok(pages.filter(p=>p.dimensionTable).every(p=>p.continuation===0),'Cada cuerpo empieza como sección propia');
 assert.equal(tables[0].rows.find((row:any)=>row.key==='A').value,'0');
 assert.equal(tables[1].rows.find((row:any)=>row.key==='A').value,'101.60');
 assert.equal(tables[0].rows.find((row:any)=>row.key==='Espesor de Cr').unit,'µm');
 assert.equal(tables[0].rows.find((row:any)=>row.key==='Espesor de Cr').value,'');
 assert.equal(tables[1].rows.find((row:any)=>row.key==='Lectura extra').value,'No aplica');
 assert.ok(pages.every(p=>p.usedHeight<=p.contentHeight));
 assert.equal(JSON.stringify(r),before);
 assert.deepEqual(pages.filter(p=>p.kind!=='dimensions'),baseline.filter(p=>p.kind!=='dimensions').map(p=>p.kind==='cover'?pages.find(n=>n.id===p.id):p));
});

test('R83: cuerpo intermedio sólo se muestra en multietapa y según N menos una etapas; ocultar no borra lecturas',()=>{
 const r=fixture();
 r.dimensiones!['Cuerpo intermedio']={A:'0'};r.dimensiones!['Cuerpo intermedio 2']={A:'101.60'};r.dimensiones!['Cuerpo intermedio 3']={B:'Otro valor'};
 r.dimensionUnits={'Cuerpo intermedio 2':{A:'mm'}};
 const before=JSON.stringify({values:r.dimensiones,units:r.dimensionUnits});
 const names=()=>originalReportPages(r).filter(p=>p.dimensionTable).map(p=>p.dimensionTable!.name);
 assert.deepEqual(names(),[],'Simple no expone cuerpo intermedio');
 r.tipoCilindro='Cilindro hidráulico telescópico / multietapa';r.numeroEtapas=2;assert.deepEqual(names(),['Cuerpo intermedio']);
 r.numeroEtapas=3;assert.deepEqual(names(),['Cuerpo intermedio','Cuerpo intermedio 2']);
 r.numeroEtapas=8;assert.deepEqual(names(),['Cuerpo intermedio','Cuerpo intermedio 2','Cuerpo intermedio 3']);
 r.tipoCilindro='Cilindro neumático';assert.deepEqual(names(),[]);
 const text=originalReportPages(r).flatMap(p=>p.blocks.flatMap(b=>[b.label,...b.lines])).join(' ');assert.ok(!text.includes('Cuerpo intermedio'));
 r.tipoCilindro='Cilindro hidráulico telescópico / multietapa';r.numeroEtapas=3;assert.deepEqual(names(),['Cuerpo intermedio','Cuerpo intermedio 2']);
 assert.equal(JSON.stringify({values:r.dimensiones,units:r.dimensionUnits}),before);
});

test('R83: multietapa de 3 etapas duplica subtablas de cuerpo intermedio y sobre-tapa por cada etapa intermedia',()=>{
 const r=fixture();
 r.tipoCilindro='Cilindro hidráulico telescópico / multietapa';
 r.numeroEtapas=3;
 r.componentesEvaluados=[
  {id:'ci1',tipo:'Cuerpo intermedio',posicion:'Etapa 1',fotos:[],comentario:'',recomendacion:''},
  {id:'tc1',tipo:'Tapa de cuerpo',posicion:'Tapa etapa 1',fotos:[],comentario:'',recomendacion:''},
  {id:'ci2',tipo:'Cuerpo intermedio',posicion:'Etapa 2',fotos:[],comentario:'',recomendacion:''},
  {id:'tc2',tipo:'Tapa de cuerpo',posicion:'Tapa etapa 2',fotos:[],comentario:'',recomendacion:''},
 ];
 r.dimensiones={
  'Cuerpo intermedio 1 - Etapa 1':{A:'150',B:'120'},
  'Tapa de cuerpo 1 - Etapa 1':{A:'160',B:'130'},
  'Cuerpo intermedio 2 - Etapa 2':{A:'110',B:'90'},
  'Tapa de cuerpo 2 - Etapa 2':{A:'120',B:'100'},
 };
 const pages=originalReportPages(r),tables=pages.filter(p=>p.dimensionTable).map(p=>p.dimensionTable!);
 assert.deepEqual(tables.map(t=>t.name),[
  'Cuerpo intermedio 1 - Etapa 1',
  'Tapa de cuerpo 1 - Etapa 1',
  'Cuerpo intermedio 2 - Etapa 2',
  'Tapa de cuerpo 2 - Etapa 2'
 ]);
 assert.equal(tables[0].family,'intermedio');
 assert.equal(tables[1].family,'tapa');
 assert.equal(tables[2].family,'intermedio');
 assert.equal(tables[3].family,'tapa');
 assert.ok(tables[1].imageSrc?.includes('SOBRE TAPA'));
 assert.ok(tables[3].imageSrc?.includes('SOBRE TAPA'));
 assert.ok(!pages.some(p=>p.title.includes('valores completos y unidades')));
});

test('R76: componer páginas no recorre galería, mapas heredados ni exportaciones; conserva snapshots',()=>{
 const r=fixture(),expected=originalReportPages(r);
 for(const key of ['galeriaFotos','componentes','emitidos','assemblyView'])Object.defineProperty(r,key,{enumerable:true,get(){throw new Error('No recorrer '+key);}});
 const pages=originalReportPages(r);assert.deepEqual(pages,expected);
 r.componentesEvaluados[0].fotos[0].dataUrl='/test/edited.png';r.dimensiones!.Camisa.A1='9';
 assert.equal(pages.find(p=>p.componentId==='camisa')!.photos[0].dataUrl,'/test/0.png');
 assert.equal((pages.find(p=>p.kind==='dimensions')!.payload as any).values.Camisa.A1,'4.501');
});

test('R21: finalizar una carga asíncrona y escribir conserva fotos y los últimos textos de todas las piezas',()=>{
 let r=fixture();const photo={id:'new-photo',nombre:'Nueva foto',dataUrl:'/test/new.png'};
 const finishUpload=()=>{r={...r,...patchEvaluationComponent(r,'camisa',latest=>({fotos:[...latest.fotos,photo]}))};};
 r={...r,...patchEvaluationComponent(r,'camisa',{comentario:'Texto escrito durante la carga'})};finishUpload();
 r={...r,...patchEvaluationComponent(r,'rod',{recomendacion:'Texto de otra pieza'})};
 assert.equal(r.componentesEvaluados[0].fotos.length,11);assert.equal(r.componentesEvaluados[0].comentario,'Texto escrito durante la carga');assert.equal(r.componentesEvaluados[1].recomendacion,'Texto de otra pieza');
 assert.equal(r.componentes!['Cilindro'].fotos.length,11);
});

test('R21/R94: diez fotos se reparten una sola vez; componentes separados y cierre compartido si cabe',()=>{
 const r=fixture(),before=JSON.stringify(r),pages=originalReportPages(r);
 assert.equal(pages[0]?.kind,'cover');
 const photos=pages.filter(p=>p.componentId==='camisa').flatMap(p=>p.photos.map((f:any)=>f.id));
 assert.deepEqual(photos,r.componentesEvaluados[0].fotos.map(f=>f.id));
 assert.ok(pages.filter(p=>p.componentId==='camisa').length>=2);
 assert.ok(pages.some(p=>p.componentId==='rod'));
 for(const kind of ['dimensions','spares','work'])assert.ok(pages.some(p=>p.kind===kind));
 assert.ok(pages.some(p=>p.blocks.some(b=>b.key==='conclusions:0')));
 assert.equal(JSON.stringify(r),before,'La composición no modifica los datos fuente');
 assert.ok(!getMissingRequirements(r).some(m=>m.includes('(#1)')),'Diez fotos no bloquean el envío por un máximo heredado');
});

test('R42: máximo ocho fotos por hoja, recuadro horizontal limitado aun con pocas fotos y orden íntegro',()=>{
 assert.equal(reportPhotoGrid.maxPerPage,8);assert.equal(reportPhotoGrid.columns,2);
 assert.equal(reportPhotoGrid.width,250);assert.equal(reportPhotoGrid.height,140);
 for(let i=0;i<8;i++){const {x,y}=reportPhotoPosition(i);assert.ok(x>=18.6&&x+reportPhotoGrid.width<=576.6);assert.ok(y>=126&&y+reportPhotoGrid.height<=744);}
 for(const count of [1,2,4,8,9,12,17]){
  const r=fixture();r.componentesEvaluados[0].fotos=Array.from({length:count},(_,i)=>({id:'mixed-'+i,nombre:'Proporción mixta '+i,dataUrl:'/test/mixed-'+i+'.png'}));
  const before=JSON.stringify(r),pages=originalReportPages(r).filter(p=>p.componentId==='camisa'),photoPages=pages.filter(p=>p.photos.length);
  assert.deepEqual(photoPages.map(p=>p.photos.length),Array.from({length:Math.ceil(count/8)},(_,i)=>Math.min(8,count-i*8)),'Ocho antes de continuar, sin límite total de carga');
  assert.ok(photoPages.every(p=>p.photoRowHeight<=140),'No agrandar fotos con sólo una o dos');
  assert.ok(pages.every(p=>p.usedHeight<=p.contentHeight),'Fotos y textos no invaden el pie');
  assert.deepEqual(pages.flatMap(p=>p.photos.map(f=>f.id)),r.componentesEvaluados[0].fotos.map(f=>f.id));
  assert.equal(JSON.stringify(r),before);
 }
});

test('R183: información general consolida cabecera, componente y máquina; llegada se ubica al inicio de componentes evaluados',()=>{
 const r=fixture();r.recepcionFoto=null;r.modelo='';r.maquinaMarca='';
 assert.deepEqual(generalStepProgress(r).missing,getMissingRequirements(r).filter(m=>/^[1-3]\./.test(m)));
 assert.equal(generalStepProgress(r).total,11);
 assert.equal(generalStepProgress(r).filled,9);
 assert.ok(formStepProgress(r,'generales').missing.some(m=>m.startsWith('2. Modelo')));
 assert.ok(formStepProgress(r,'generales').missing.some(m=>m==='3. Marca de la máquina'));
 assert.ok(!formStepProgress(r,'generales').missing.some(m=>m.startsWith('4.')));
 assert.ok(formStepProgress(r,'componentes').missing.some(m=>m.startsWith('4.')));
 const links=getDetailedMissingRequirements(r);
 assert.equal(links.find(m=>m.label.startsWith('4.'))?.tab,'componentes');
 assert.equal(links.find(m=>m.label.startsWith('2. Modelo'))?.tab,'generales');
 assert.equal(links.find(m=>m.label.startsWith('3. Marca'))?.tab,'generales');
 assert.ok(!links.some(m=>(m.tab as string)==='equipo'));
 r.modelo='Modelo de prueba';r.maquinaMarca='Marca';
 assert.equal(generalStepProgress(r).complete,true);
 assert.equal(generalStepProgress(r).filled,11);
 r.cliente='';assert.equal(generalStepProgress(r).complete,false);
});

test('R183: seis pestañas con recepción en Componentes evaluados y CAD opcional al final',async()=>{
 const r=fixture();
 assert.equal(formStepProgress(r,'generales').complete,true);
 assert.equal(formStepProgress(r,'generales').next,'componentes');
 assert.equal(formStepProgress(r,'componentes').complete,false);
 r.componentesEvaluados=[r.componentesEvaluados[0]];
 assert.equal(formStepProgress(r,'componentes').complete,true);assert.equal(formStepProgress(r,'componentes').next,'dimensiones');
 assert.equal(formStepProgress(r,'dimensiones').next,'repuestos');
 r.conclusiones=[];assert.equal(formStepProgress(r,'repuestos').complete,false);
 r.conclusiones=['Pendiente de revisión humana.'];assert.equal(formStepProgress(r,'repuestos').next,'documentos');
 assert.equal(formStepProgress(r,'documentos').next,'cad');
 assert.equal(formStepProgress(r,'cad').next,null);
 assert.equal(formStepProgress(r,'cad').complete,true);
 assert.deepEqual(formStepProgress(r,'cad').missing,[]);
 assert.equal(formStepProgress(r,'documentos').complete,false);
 r.pdf='informe-final.pdf';assert.equal(formStepProgress(r,'documentos').complete,true);
 for(const step of ['generales','componentes','dimensiones','repuestos','documentos','cad'])assert.equal(formStepProgress(r,step).automatic,false);
 const summary=formStepSummary(r,'generales');
 assert.ok(summary.includes('Cliente de prueba'));
 assert.ok(summary.some(v=>v.includes('Modelo de prueba')));
 assert.ok(summary.some(v=>v.includes('Máquina')));
 assert.ok(!summary.some(v=>v.includes('Foto de llegada')));
 const compSummary=formStepSummary(r,'componentes');
 assert.ok(compSummary.includes('Foto de llegada cargada'));
 assert.ok(compSummary.includes('10 fotografías'));

 const {readFileSync}=await import('node:fs');
 const formSource=readFileSync(new URL('../../frontend/src/components/EvaluationFormView.tsx',import.meta.url),'utf8');
 assert.ok(formSource.includes('"1. Información general"'));
 assert.ok(!formSource.includes('"1. Datos generales"'));
 assert.ok(!formSource.includes('"2. Datos del componente"'));
 assert.ok(formSource.includes('2. Componentes evaluados'));
 assert.ok(formSource.includes('"3. Control dimensional"'));
 assert.ok(formSource.includes('"4. Repuestos y cierre"'));
 assert.ok(formSource.includes('"5. Gestión documental"'));
 assert.ok(formSource.includes('["cad", "6. Modelo 3D (CAD)"]'));
 const genStart=formSource.indexOf('if (tab === "generales")');
 const genEnd=formSource.indexOf('{sectionNext}',genStart);
 const compStart=formSource.indexOf('{tab === "componentes" && (');
 const dimStart=formSource.indexOf('{tab === "dimensiones" && (');
 assert.ok(genStart>0&&genEnd>genStart&&compStart>genEnd&&dimStart>compStart);
 const generalesBlock=formSource.slice(genStart,genEnd);
 const componentesBlock=formSource.slice(compStart,dimStart);
 const idxInfoTitle=generalesBlock.indexOf('<h2>1. Datos generales</h2>');
 const idxHeader=generalesBlock.indexOf('<GeneralHeaderFields');
 const idxCompData=generalesBlock.indexOf('<h2>2. Datos del componente</h2>');
 const idxMachine=generalesBlock.indexOf('<h2>3. Datos de la máquina / equipo</h2>');
 assert.ok(idxInfoTitle>0&&idxHeader>idxInfoTitle&&idxCompData>idxHeader&&idxMachine>idxCompData);
 assert.equal(formSource.indexOf('EquipmentPicker'),-1);
 const dimControlSource=readFileSync(new URL('../../frontend/src/components/DimensionalControl.tsx',import.meta.url),'utf8');
 assert.ok(dimControlSource.includes('<h2>6. Control dimensional</h2>'));
 assert.equal(formSource.indexOf('CollapsibleSectionBlock'),-1);
 assert.equal(generalesBlock.indexOf('Imagen de llegada'),-1);
 assert.equal(generalesBlock.indexOf('<h2>4. Recepción</h2>'),-1);
 const idxCompArrival=componentesBlock.indexOf('<h2>4. Recepción</h2>');
 const idxCompHeader=componentesBlock.indexOf('Componentes evaluados (');
 assert.ok(idxCompArrival>0&&idxCompHeader>idxCompArrival);
});

test('R41: marco de repuestos corto para pocas filas y limitado al área útil cuando continúa',()=>{
 const r=fixture();r.repuestos.push({item:2,descripcion:'Bocina',np:'ABC',cantidad:'2'});
 const page=originalReportPages(r).find(p=>p.kind==='spares')!;
 assert.ok(page.frameHeight<150,'No dibujar un marco vacío de toda la hoja');
 r.repuestos=Array.from({length:90},(_,i)=>({item:i+1,descripcion:'Repuesto largo '.repeat(8),np:'NP',cantidad:'1'}));
 const pages=originalReportPages(r).filter(p=>p.kind==='spares');assert.ok(pages.length>1);
 assert.ok(pages.every(p=>p.frameHeight<=641.4));
 assert.deepEqual(pages.flatMap(p=>p.rows.map(row=>row.item)),r.repuestos.map(row=>row.item));
});
test('R20: edición de campo, comentario y lectura cambia sólo los contenidos correspondientes',()=>{
 const r=fixture(),a=originalReportPages(r);r.cliente='Cliente editado';r.componentesEvaluados[0].comentario='No presenta corrosión. Texto editado.';r.dimensiones!.Camisa.A1='0';const b=originalReportPages(r);
 assert.notDeepEqual(a.find(p=>p.kind==='cover')?.payload,b.find(p=>p.kind==='cover')?.payload);
 assert.notDeepEqual(a.find(p=>p.componentId==='camisa')?.payload,b.find(p=>p.componentId==='camisa')?.payload);
 assert.notDeepEqual(a.find(p=>p.kind==='dimensions')?.payload,b.find(p=>p.kind==='dimensions')?.payload);
 assert.deepEqual(a.find(p=>p.kind==='spares')?.payload,b.find(p=>p.kind==='spares')?.payload);
});
test('R21: texto y repuestos extensos continúan sin perder caracteres ni filas',()=>{
 const r=fixture(),text='Sin corrosión. No reparar sin confirmar criterio. '.repeat(400)+'FIN';r.componentesEvaluados[0].comentario=text;r.repuestos=Array.from({length:80},(_,i)=>({item:i+1,descripcion:'Repuesto '+i+' '+('descripción '.repeat(10)),np:'NP-'+i,cantidad:'1'}));
 const pages=originalReportPages(r),lines=pages.filter(p=>p.componentId==='camisa').flatMap(p=>p.blocks.filter((b:any)=>b.key==='comentario').flatMap((b:any)=>b.lines));
 assert.equal(lines.join(''),text,'No descartar espacios, negaciones ni final del comentario');
 assert.deepEqual(pages.filter(p=>p.kind==='spares').flatMap(p=>p.rows.map((row:any)=>row.item)),r.repuestos.map(s=>s.item));
 assert.ok(pages.filter(p=>p.kind==='spares').length>1);
 for(const p of pages)assert.ok(p.usedHeight<=p.contentHeight,'Ninguna hoja invade el pie');
});

test('R26: dimensiones estandarizadas, cero y unidades se conservan sin hojas de continuación artificiales',()=>{
 const r=fixture();r.dimensiones!.Camisa.A1='0';r.dimensionUnits={Camisa:{A1:'mm'}};
 const pages=originalReportPages(r),dimensions=pages.filter(p=>p.kind==='dimensions');
 assert.equal(dimensions.length,1,'El control dimensional estándar se mantiene en su propia hoja sin continuación artificial');
 assert.equal(r.dimensiones!.Camisa.A1,'0');
 assert.equal(r.dimensiones!.Camisa.B1,'4.720');
});

test('R37: una lectura estándar conserva su literal completo sin forzar continuación artificial',()=>{
 const r=fixture(),literal='12345678901234567890';r.dimensiones!.Camisa.D=literal;
 const pages=originalReportPages(r),dimensions=pages.filter(p=>p.kind==='dimensions');
 assert.equal(dimensions.length,1);
 assert.ok(pages.every(p=>p.usedHeight<=p.contentHeight));
 assert.equal(r.dimensiones!.Camisa.D,literal);
 assert.deepEqual(dimensionCell('62.250',29),{text:'62.250',fontSize:8.04,overflow:false});
});

test('R38: comentarios y recomendaciones mantienen 12 puntos al crecer y continúan completos sin invadir el pie',()=>{
 const r=fixture(),short=originalReportPages(r);
 const readable=(pages:ReturnType<typeof originalReportPages>)=>pages.flatMap(p=>p.blocks).filter(b=>b.key==='comentario'||b.key==='recomendacion');
 for(const block of readable(short)){assert.equal(block.fontSize,12);assert.equal(block.lineHeight,16);}
 const comment='No presenta corrosión. Verificar antes de reparar.\n'.repeat(180),recommendation='Conservar el criterio informado.\n'.repeat(90);
 r.componentesEvaluados[0].comentario=comment;r.componentesEvaluados[0].recomendacion=recommendation;
 const before=JSON.stringify(r),pages=originalReportPages(r),blocks=pages.filter(p=>p.componentId==='camisa').flatMap(p=>p.blocks);
 assert.equal(blocks.filter(b=>b.key==='comentario').flatMap(b=>b.lines).join(''),comment);
 assert.equal(blocks.filter(b=>b.key==='recomendacion').flatMap(b=>b.lines).join(''),recommendation);
 for(const block of readable(pages)){assert.equal(block.fontSize,12);assert.equal(block.lineHeight,16);}
 assert.ok(pages.filter(p=>p.componentId==='camisa').length>2);
 assert.ok(pages.every(p=>p.usedHeight<=p.contentHeight));
 assert.equal(pages.flatMap(p=>p.photos).length,10);
 assert.equal(JSON.stringify(r),before);
});


test('R94: compartir cierre sólo con maquinado de hasta media hoja; texto completo y sin mutación',()=>{
 const r=fixture();r.trabajos=Array.from({length:7},(_,i)=>'Trabajo '+i);r.conclusiones=['Conclusión primera.','Conclusión segunda.'];
 const before=JSON.stringify(r),pages=originalReportPages(r),work=pages.find(p=>p.kind==='work')!;
 assert.ok(work.title.includes('Conclusiones'));
 assert.ok(work.blocks.some(b=>b.label==='9. CONCLUSIONES'));
 assert.deepEqual(work.blocks.filter(b=>b.key.startsWith('conclusions:')).flatMap(b=>b.lines).join(''),r.conclusiones.join(''));
 assert.ok(!pages.some(p=>p.kind==='conclusions'));assert.equal(JSON.stringify(r),before);
 r.trabajos.push('Octavo trabajo');const separate=originalReportPages(r);
 assert.ok(separate.find(p=>p.kind==='work')!.usedHeight>work.contentHeight/2);
 assert.ok(separate.some(p=>p.kind==='conclusions'));
 assert.ok(!separate.find(p=>p.kind==='work')!.blocks.some(b=>b.key.startsWith('conclusions:')));
});

test('R94: conclusiones largas continúan sin pérdida, orden ni invasión del pie; maquinado multipágina no comparte',()=>{
 const r=fixture();r.trabajos=['Revisión.'];r.conclusiones=['No omitir. '.repeat(1400)+'FIN'];
 const pages=originalReportPages(r),lines=pages.flatMap(p=>p.blocks.filter(b=>b.key==='conclusions:0').flatMap(b=>b.lines));
 assert.equal(lines.join(''),r.conclusiones[0]);assert.ok(pages.every(p=>p.usedHeight<=p.contentHeight));
 assert.ok(pages.some(p=>p.kind==='conclusions'));assert.ok(pages.find(p=>p.kind==='work')!.blocks.some(b=>b.key==='conclusions:0'));
 assert.equal(pages.find(p=>p.kind==='conclusions')!.continuation,1,'La hoja compartida ya contiene el comienzo de conclusiones');
 r.trabajos=['Maquinado largo. '.repeat(1200)];const many=originalReportPages(r);
 assert.ok(many.filter(p=>p.kind==='work').length>1);assert.ok(many.filter(p=>p.kind==='work').every(p=>!p.blocks.some(b=>b.key.startsWith('conclusions:'))));
});
