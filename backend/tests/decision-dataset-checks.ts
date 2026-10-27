import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {buildApp} from '../src/local/app.js';
import {pool} from '../src/local/store.js';
export async function decisionDatasetChecks(t:any){await t.test('R137: conjunto independiente, revisión versionada y métricas sin verdad inventada',async()=>{
 const profile={key:'dataset-fixture',model:'fixture',revision:'1',dimensions:384,dtype:'test',pooling:'mean',normalize:true,runtime:'test',prefixes:'test'},embeddingClient={status:async()=>({ready:true,profile}),embed:async(texts:string[])=>({profile,vectors:texts.map(()=>Array.from({length:384},(_,i)=>i===0?1:0))})};
 const app=buildApp({rag:{adminKey:'dataset-test-key',embeddingClient}}),headers={authorization:'Bearer dataset-test-key'},base='/api/local/rag/admin/decision-evaluations/datasets';
 const source=(await pool.query('SELECT r.source_id,min(r.ot) AS ot FROM local_hpi.reports r JOIN local_hpi.sources s ON s.id=r.source_id GROUP BY r.source_id HAVING count(DISTINCT r.ot)=1 ORDER BY r.source_id LIMIT 1')).rows[0],id=randomUUID();
 try{
  const content={id,ev:'QA',ot:source.ot,sourceId:source.source_id,cliente:'Muestra aislada',componentesEvaluados:[{id:'unique',tipo:'Camisa',categoria:'Principales',fotos:[],comentario:'Muestra independiente de prueba.',recomendacion:'Tratamiento independiente de la muestra.'},{id:'copy',tipo:'Pistón',categoria:'Principales',fotos:[],comentario:'Muestra.',recomendacion:'LIMPIEZA GENERAL!'}],repuestos:[],trabajos:[],conclusiones:[]};
  assert.equal((await app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+id,payload:{expectedRevision:0,content}})).statusCode,200);
  const before=(await pool.query('SELECT * FROM local_hpi.saved_evaluations WHERE id=$1',[id])).rows[0];
  const response=await app.inject({method:'POST',url:base,headers,payload:{}});assert.equal(response.statusCode,200,response.body);
  const dataset=response.json(),entry=dataset.cases.find((c:any)=>c.reportId===id&&c.componentId==='unique');assert.ok(entry);assert.deepEqual(entry.reasons,[]);assert.equal(entry.review.revision,0);assert.equal(entry.review.status,'pending');assert.deepEqual(entry.review.levels,[]);
  assert.ok(dataset.cases.find((c:any)=>c.reportId===id&&c.componentId==='copy').reasons.includes('example_text'));
  assert.ok(!response.body.includes('Muestra aislada'));assert.ok(!response.body.includes('fotos'));
  assert.equal((await app.inject(base+'/'+dataset.id)).statusCode,401);
  const metrics=(await app.inject({url:base+'/'+dataset.id+'/metrics',headers})).json();assert.deepEqual(metrics.groups,[]);assert.equal(metrics.reviewed,0);
  const url=base+'/'+dataset.id+'/cases/'+entry.id+'/reviews';const review={expectedRevision:0,status:'reviewed',levels:['minor'],reviewer:'Revisor de prueba',note:'Criterio independiente en base aislada'};
  const approved=await app.inject({method:'POST',url,headers,payload:review});assert.equal(approved.statusCode,200,approved.body);assert.equal(approved.json().revision,1);
  assert.equal((await app.inject({method:'POST',url,headers,payload:{...review,expectedRevision:1,levels:['good','work']}})).statusCode,400);
  assert.equal((await app.inject({method:'POST',url,headers,payload:review})).statusCode,409);
  const oldConfig=(await pool.query('SELECT version,data FROM local_hpi.work_classification_configs WHERE active')).rows[0];
  const newer=(await pool.query('INSERT INTO local_hpi.work_classification_configs(data) VALUES($1) RETURNING version',[{...oldConfig.data,minScore:.99}])).rows[0];
  await pool.query('UPDATE local_hpi.work_classification_configs SET active=false WHERE active');await pool.query('UPDATE local_hpi.work_classification_configs SET active=true WHERE version=$1',[newer.version]);
  try{
   const evaluated=await app.inject({method:'POST',url:base+'/'+dataset.id+'/cases/'+entry.id+'/evaluate',headers,payload:{}});assert.equal(evaluated.statusCode,200,evaluated.body);assert.equal(evaluated.json().configVersion,dataset.configVersion);assert.equal(evaluated.json().runs[0].status,'pending');
   const measured=(await app.inject({url:base+'/'+dataset.id+'/metrics',headers})).json();assert.equal(measured.groups[0].evaluated,1);assert.equal(measured.groups[0].reviewedAbstained,1);assert.equal(measured.groups[0].selectiveAccuracy,null);
  }finally{await pool.query('UPDATE local_hpi.work_classification_configs SET active=false WHERE active');await pool.query('UPDATE local_hpi.work_classification_configs SET active=true WHERE version=$1',[oldConfig.version]);}
  const blocked=dataset.cases.find((c:any)=>c.reportId===id&&c.componentId==='copy');assert.equal((await app.inject({method:'POST',url:base+'/'+dataset.id+'/cases/'+blocked.id+'/reviews',headers,payload:review})).statusCode,409);
  const withdrawn=await app.inject({method:'POST',url,headers,payload:{...review,expectedRevision:1,status:'pending',levels:[]}});assert.equal(withdrawn.statusCode,200);assert.equal(withdrawn.json().revision,2);
  const reopened=(await app.inject({url:base+'/'+dataset.id,headers})).json();assert.equal(reopened.cases.find((c:any)=>c.id===entry.id).review.revision,2);assert.equal(reopened.cases.find((c:any)=>c.id===entry.id).review.status,'pending');
  await assert.rejects(pool.query('UPDATE local_hpi.decision_datasets SET data=data WHERE id=$1',[dataset.id]),/inmutables/i);
  await assert.rejects(pool.query('DELETE FROM local_hpi.decision_dataset_reviews WHERE dataset_id=$1',[dataset.id]),/inmutables/i);
  assert.deepEqual((await pool.query('SELECT * FROM local_hpi.saved_evaluations WHERE id=$1',[id])).rows[0],before);
 }finally{await app.close();}
});}
