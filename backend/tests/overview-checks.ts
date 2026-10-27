import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {pool} from '../src/local/store.js';
import {buildApp} from '../src/local/app.js';
export async function overviewChecks(t:any,app:any){
 await t.test('R144: resumen canónico vacío, metadatos sin fotos/texto, últimas versiones y pendientes completos',async()=>{
  const empty=await app.inject('/api/local/overview');assert.equal(empty.statusCode,200,empty.body);
  assert.deepEqual(empty.json().counts,{reports:0,drafts:0,finalized:0,components:0,photos:0,points:0,pendingComponents:0,withoutComponents:0});
  const photo={id:'foto',nombre:'original',dataUrl:'data:image/png;base64,aW1hZ2Vu'};
  const save=async(content:any,expectedRevision=0)=>{const r=await app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+content.id,payload:{content,expectedRevision}});assert.equal(r.statusCode,200,r.body);return r.json();};
  const id=randomUUID(),good={id:'a',tipo:'Camisa',fotos:[photo],comentario:'Observación secreta de prueba',recomendacion:'Texto privado',workAssessment:'good'},pending={...good,id:'c',tipo:'Pistón',workAssessment:undefined};
  const content={id,ev:'EV resumen',ot:'002323',cliente:'Cliente & <QA>',componentesEvaluados:[good,pending],repuestos:[],trabajos:[],conclusiones:[],assemblyView:{schemaVersion:1,modelVersion:'basic-v1',parts:[{id:'pa',componentId:'a',family:'camisa',label:'Camisa',offset:[0,0,0]}],points:[{id:'p1',partId:'pa',position:[0,0,0],photoIds:['foto'],observation:'Texto del punto privado'}]}};
  const first=await save(content);await save({...content,descripcion:'Última versión'},1);
  const mixed=await app.inject('/api/local/overview');assert.equal(mixed.statusCode,200);const data=mixed.json();
  assert.deepEqual(data.counts,{reports:1,drafts:1,finalized:0,components:2,photos:2,points:1,pendingComponents:1,withoutComponents:0});
  assert.equal(data.recent[0].documentCode,first.documentCode);assert.equal(data.recent[0].revision,2);assert.deepEqual(data.pending[0].reasons,['classification']);assert.equal(data.pending[0].componentId,'c');assert.equal(data.asOf.length>10,true);assert.equal(mixed.headers['cache-control'],'no-store');
  for(const value of [photo.dataUrl,'Observación secreta','Texto privado','Texto del punto privado','photoViews'])assert.ok(!mixed.body.includes(value));
  // A stored finalized report may still have missing capture; it is not approval.
  const second={...content,id:randomUUID(),ev:'EV misma OT',componentesEvaluados:[],assemblyView:undefined};await save(second);await app.inject({method:'POST',url:'/api/local/saved-evaluations/'+second.id+'/finalize',payload:{expectedRevision:1}});
  const before=(await pool.query('SELECT jsonb_agg(to_jsonb(t) ORDER BY id) data FROM local_hpi.saved_evaluations t')).rows[0].data;
  const result=(await app.inject('/api/local/overview')).json();assert.equal(result.counts.reports,2);assert.equal(result.counts.finalized,1);assert.equal(result.counts.withoutComponents,1);assert.equal(result.recent.filter((r:any)=>r.ot==='002323').length,2);assert.ok(result.pending.some((r:any)=>r.id===second.id&&r.reasons.includes('components')));
  assert.deepEqual((await pool.query('SELECT jsonb_agg(to_jsonb(t) ORDER BY id) data FROM local_hpi.saved_evaluations t')).rows[0].data,before);
  // Fixture inserts are restricted to the disposable hpi_test database.
  for(let i=0;i<22;i++)await save({...second,id:randomUUID(),ev:'EV '+i});
  const capped=(await app.inject('/api/local/overview')).json();assert.equal(capped.counts.reports,24);assert.equal(capped.recent.length,8);assert.equal(capped.pending.length,8);assert.equal(capped.pendingTotal,24);assert.deepEqual(capped.limits,{recent:8,pending:8});assert.equal(capped.pendingPage,1);assert.equal(capped.pendingPages,3);
  const secondPage=(await app.inject('/api/local/overview?page=2')).json();assert.equal(secondPage.pendingPage,2);assert.equal(secondPage.pending.length,8);assert.ok(secondPage.pending.every((r:any)=>!capped.pending.some((old:any)=>old.id===r.id&&old.componentId===r.componentId)));
  const clamped=(await app.inject('/api/local/overview?page=99')).json();assert.equal(clamped.pendingPage,3);assert.equal(clamped.pending.length,8);assert.equal(clamped.counts.reports,24);
  const ordered=capped.recent.map((r:any)=>r.savedAt+'|'+r.id);assert.deepEqual(ordered,[...ordered].sort((a,b)=>b.split('|')[0].localeCompare(a.split('|')[0])||a.split('|')[1].localeCompare(b.split('|')[1])));
  const filtered=(await app.inject('/api/local/overview?q=Piston&reason=classification')).json();assert.equal(filtered.pendingMatching,1);assert.equal(filtered.pending[0].componentId,'c');assert.equal(filtered.counts.reports,24);
  assert.equal((await app.inject('/api/local/overview?reason=madeup')).statusCode,400);assert.equal((await app.inject('/api/local/overview?q='+('x'.repeat(161)))).statusCode,400);
  const protectedApp=buildApp({auth:{username:'fixture',salt:'a'.repeat(64),hash:'b'.repeat(128),publicBaseUrl:'http://127.0.0.1:5183'}});try{assert.equal((await protectedApp.inject('/api/local/overview')).statusCode,401);}finally{await protectedApp.close();}
 });
}
