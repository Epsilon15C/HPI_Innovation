import Fastify from 'fastify';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {pool,migrate} from '../src/local/store.js';
import {registerSavedEvaluations} from '../src/local/saved-evaluations.js';
import {clientProjection} from '../src/local/client-projection.js';
import {originalReportPages} from '../../shared/original-report-layout.js';

const ids=['2328','2333'];
const app=Fastify({logger:false});
assert.equal((await pool.query('select current_database() as name')).rows[0].name,'hpi_test');
await migrate();
app.addHook('onRequest',async(req,reply)=>{
  const origin=req.headers.origin;
  if(origin&&origin!=='http://127.0.0.1:5192')return reply.code(403).send({error:'Origen de prueba no permitido'});
});
registerSavedEvaluations(app);
const base='/api/local/saved-evaluations/';
const load=async(ot:string)=>JSON.parse(await readFile(new URL(ot+'.json',import.meta.url),'utf8'));
const copies=Object.fromEntries(await Promise.all(ids.map(async ot=>[ot,{...await load(ot),id:'r200-'+ot}])));
app.get('/qa/client/:ot',async(req,reply)=>{
  const ot=(req.params as {ot:string}).ot;
  if(!ids.includes(ot))return reply.code(404).send();
  const saved=await app.inject(base+'r200-'+ot);
  const row=saved.json();
  return clientProjection(row.content,row);
});
app.get('/api/local/catalog',async()=>[]);
app.get('/api/local/text-library',async()=>[]);
app.get('/',async(_,reply)=>reply.type('text/html').send(await readFile('/qa-web/index.html')));
app.get('/assets/*',async(req,reply)=>{
  const asset=(req.params as {'*':string})['*'];
  if(!/^(?:diagrams\/)?[a-zA-Z0-9._-]+\.(js|css|png|jpeg|json)$/.test(asset))return reply.code(404).send();
  const type=asset.endsWith('.js')?'text/javascript':asset.endsWith('.css')?'text/css':asset.endsWith('.json')?'application/json':asset.endsWith('.jpeg')?'image/jpeg':'image/png';
  try{return reply.type(type).send(await readFile('/qa-web/assets/'+asset));}catch{return reply.code(404).send();}
});
for(const ot of ids){
  const content=copies[ot];
  if(!(await pool.query('SELECT 1 FROM local_hpi.saved_evaluations WHERE id=$1',[content.id])).rowCount){
    const saved=await app.inject({method:'PUT',url:base+content.id,payload:{expectedRevision:0,content}});
    assert.equal(saved.statusCode,200,saved.json().message||saved.json().error);
  }
}
if(process.argv.includes('--verify')){
  const checks=[];
  for(const ot of ids){
    const source=copies[ot],row=(await app.inject(base+source.id)).json(),content=row.content;
    assert.ok(row.revision>=2);
    assert.ok(content.assemblyView.points.length>=1);
    const comparable=(value:any)=>value.componentesEvaluados.map((component:any)=>({...component,fotos:component.fotos.map(({rotation,orientationMode,naturalWidth,naturalHeight,...photo}:any)=>photo)}));
    assert.ok(isDeepStrictEqual(comparable(content),comparable(source)),'Cambió el contenido o los bytes de una fotografía');
    assert.ok(content.recepcionFoto?.dataUrl===source.recepcionFoto?.dataUrl,'Cambió la foto de llegada');
    assert.deepEqual(content.dimensiones,source.dimensiones);
    assert.deepEqual(content.dimensionUnits,source.dimensionUnits);
    const {assemblyView,...before}=source;
    assert.ok(isDeepStrictEqual(originalReportPages(content),originalReportPages({...before,componentesEvaluados:content.componentesEvaluados,recepcionFoto:content.recepcionFoto})), 'Cambió la paginación del informe');
    const projection=clientProjection(content,row);
    for(const point of projection.assemblyView.points){
      const part=projection.assemblyView.parts.find((part:any)=>part.id===point.partId);
      assert.ok(point.photoIds.every((id:string)=>projection.componentesEvaluados.find((c:any)=>c.id===part.componentId).fotos.some((p:any)=>p.id===id)));
    }
    const stale=await app.inject({method:'PUT',url:base+source.id,payload:{expectedRevision:1,content:{...content,referencia:'prueba de revisión obsoleta'}}});
    assert.equal(stale.statusCode,409);
    const foreign=await app.inject({method:'PUT',url:base+source.id,payload:{expectedRevision:row.revision,content:{...content,assemblyView:{...content.assemblyView,points:[{...content.assemblyView.points[0],photoIds:[content.componentesEvaluados.find((c:any)=>c.id!==content.assemblyView.parts.find((p:any)=>p.id===content.assemblyView.points[0].partId).componentId&&c.fotos.length).fotos[0].id]}]}}}});
    assert.equal(foreign.statusCode,400);
    const negId='r200-locked-'+ot;
    const created=await app.inject({method:'PUT',url:base+negId,payload:{expectedRevision:0,content:{...source,id:negId}}});
    assert.ok([200,423].includes(created.statusCode));
    assert.equal((await app.inject({method:'POST',url:base+negId+'/finalize',payload:{expectedRevision:1}})).statusCode,200);
    assert.equal((await app.inject({method:'PUT',url:base+negId,payload:{expectedRevision:2,content:{...content,id:negId}}})).statusCode,423);
    checks.push({ot,revision:row.revision,groups:content.assemblyView.points.length,photos:content.assemblyView.points.reduce((n:number,p:any)=>n+p.photoIds.length,0),originalPhotosPreserved:true,printLayoutPreserved:true,projection:true,stale:409,foreignPhoto:400,finalized:423});
  }
  console.log(JSON.stringify(checks));
  await app.close();await pool.end();
}else await app.listen({host:'0.0.0.0',port:3000});
