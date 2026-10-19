import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {buildApp} from '../src/local/app.js';
import {pool,migrate,seed} from '../src/local/store.js';
import {snapshotHash} from '../src/local/domain.js';
test('PostgreSQL real · flujo azul y corpus verde',async t=>{
 assert.ok(process.env.DATABASE_URL?.endsWith('/hpi_test'),'Usar únicamente la base aislada hpi_test');
 const app=buildApp();
 try{
 await migrate();await seed('/data/seed.json');
 const call=async(method:string,url:string,payload?:any)=>app.inject({method:method as any,url:'/api/local'+url,payload});
 const initial=(await call('GET','/reports')).json();let id:string,revision:number,exportId:string,hash:string;
 const content:any={title:'Integración OT',reportType:'evaluacion',chart:'lecturas',header:{ot:'TEST-001',cliente:'Prueba local'},components:[{id:'c1',name:'Vástago',observation:'No presenta corrosión ni rayaduras',recommendation:'Revisar datos',plannedWork:'',completedWork:'',measurements:[{label:'Diámetro',value:0,unit:'mm',criterion:null},{label:'Sin medir',value:null,unit:null,criterion:null}],photos:[]}],conclusions:'Pendiente de revisión',notes:'<script>sin ejecutar</script>'};
 await t.test('R02/R03: salud real y 43 documentos/286 páginas',async()=>{assert.equal((await call('GET','/health')).json().database,'connected');assert.equal(initial.length,43);assert.equal(Number((await pool.query('SELECT count(*) n FROM local_hpi.source_pages')).rows[0].n),286);});
 await t.test('R09: creación manual persistida',async()=>{const r=await call('POST','/reports',{ot:'TEST-001',content});assert.equal(r.statusCode,201);id=r.json().id;revision=r.json().revision;assert.equal((await call('GET','/reports/'+id)).json().content.components[0].measurements[0].value,0);});
 await t.test('Azul: importar JSON ERP local es idempotente y rechaza cambios silenciosos',async()=>{
   const payload={schemaVersion:1,sourceSystem:'ERP-TEST',externalId:'EXT-001',ot:'TEST-001',content:structuredClone(content)};
   const first=await call('POST','/imports',payload);assert.equal(first.statusCode,201);
   const again=await call('POST','/imports',payload);assert.equal(again.statusCode,200);assert.equal(first.json().id,again.json().id);
   const fetched=(await call('GET','/reports/'+first.json().id)).json();assert.equal(fetched.content.header.origen_datos,'ERP-TEST');
   payload.content.title='No sobrescribir';assert.equal((await call('POST','/imports',payload)).statusCode,409);
 });
 await t.test('R06: rechaza identificador y estructura inválidos',async()=>{assert.equal((await call('GET','/reports/not-a-uuid')).statusCode,400);assert.equal((await call('POST','/reports',{ot:'x',content:{}})).statusCode,400);});
 await t.test('R06: referencia de foto ajena falla sin modificar revisión',async()=>{const bad=structuredClone(content);bad.components[0].photos=[{evidenceId:randomUUID(),page:1,caption:''}];assert.equal((await call('PUT','/reports/'+id,{expectedRevision:revision,content:bad})).statusCode,400);assert.equal((await call('GET','/reports/'+id)).json().revision,revision);});
 await t.test('R09: imagen real, hash y asignación',async()=>{
   const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6hSIAAAAASUVORK5CYII=','base64');const boundary='hpi-test-boundary';const payload=Buffer.concat([Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="image.png"\r\nContent-Type: image/png\r\n\r\n`),png,Buffer.from(`\r\n--${boundary}--\r\n`)]);
   const r=await app.inject({method:'POST',url:'/api/local/reports/'+id+'/images',headers:{'content-type':'multipart/form-data; boundary='+boundary},payload});assert.equal(r.statusCode,201);const e=r.json();content.components[0].photos=[{evidenceId:e.id,page:2,caption:'Prueba'}];assert.equal((await call('GET','/evidence/'+e.id)).rawPayload.compare(png),0);
 });
 await t.test('R06: guardado aumenta revisión y conflicto conserva contenido',async()=>{const r=await call('PUT','/reports/'+id,{expectedRevision:revision,content});assert.equal(r.statusCode,200);revision=r.json().revision;assert.equal((await call('PUT','/reports/'+id,{expectedRevision:1,content:{...content,title:'Obsoleto'}})).statusCode,409);assert.equal((await call('GET','/reports/'+id)).json().content.title,'Integración OT');});
 await t.test('R08: exportación, JSON, HTML, imagen y hash reales',async()=>{const r=await call('POST','/reports/'+id+'/exports',{expectedRevision:revision});assert.equal(r.statusCode,201);exportId=r.json().id;hash=r.json().sha256;const j=(await call('GET','/exports/'+exportId+'/json')).json();assert.equal(snapshotHash(j.snapshot),hash);assert.equal(j.snapshot.status,'pendiente_aprobacion');const html=(await call('GET','/exports/'+exportId+'/html')).body;assert.ok(html.includes('data:image/png;base64,'));assert.ok(html.includes('No presenta corrosión ni rayaduras'));assert.ok(!html.includes('<script>'));});
 await t.test('R08: editar conserva exportación y DB impide mutarla',async()=>{await call('PUT','/reports/'+id,{expectedRevision:revision,content:{...content,title:'Nueva edición'}});const j=(await call('GET','/exports/'+exportId+'/json')).json();assert.equal(j.sha256,hash);assert.equal(j.snapshot.content.title,'Integración OT');await assert.rejects(pool.query('UPDATE local_hpi.exports SET sha256=$1 WHERE id=$2',['alterado',exportId]),/inmutables/);});
 await t.test('R11: reimportación preserva edición de documento fuente y conteos',async()=>{const source=initial[0],doc=(await call('GET','/reports/'+source.id)).json();doc.content.notes+=' · prueba preservada';await call('PUT','/reports/'+source.id,{expectedRevision:doc.revision,content:doc.content});await seed('/data/seed.json');assert.equal((await call('GET','/reports/'+source.id)).json().content.notes,doc.content.notes);assert.equal(Number((await pool.query('SELECT count(*) n FROM local_hpi.sources')).rows[0].n),43);});
 await t.test('R10: corpus trazable con offset, texto y revisión pendiente',async()=>{const d=(await call('GET','/corpus')).json();assert.ok(d.chunks.length>0);for(const ch of d.chunks){assert.equal(ch.payload.reviewStatus,'pendiente_revision');const p=(await pool.query('SELECT text FROM local_hpi.source_pages WHERE source_id=$1 AND page=$2',[ch.source_id,ch.page])).rows[0].text;assert.equal(p.slice(ch.payload.startOffset,ch.payload.endOffset),ch.payload.text);}});
 await t.test('R11: fallo a mitad de carga revierte toda la transacción',async()=>{const sid=randomUUID();await writeFile('/tmp/bad-seed.json',JSON.stringify({schemaVersion:1,sources:[{id:sid,sha256:'a'.repeat(64),filename:'fallo.pdf',metadata:{},pages:[{page:1,text:'Prueba'},{page:1,text:'Duplicada'}],evidence:[],report:{id:randomUUID(),ot:'X',content}}],corpus:[]}));await assert.rejects(seed('/tmp/bad-seed.json'));assert.equal((await pool.query('SELECT id FROM local_hpi.sources WHERE id=$1',[sid])).rowCount,0);});
 }finally{await app.close();await pool.end();}
});
