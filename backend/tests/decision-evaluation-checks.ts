import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {buildApp} from '../src/local/app.js';
import {pool} from '../src/local/store.js';
export async function decisionEvaluationChecks(t:any){await t.test('R136: evaluación local de una versión, protegida e inmutable sin cambiar el informe',async()=>{
 const config=(await pool.query('SELECT data FROM local_hpi.work_classification_configs WHERE active')).rows[0].data;
 const vectors=new Map(config.examples.map((e:any)=>[e.text,e.level==='good'?0:e.level==='minor'?1:2]));
 const profile={key:'decision-eval-fixture',model:'fixture',revision:'1',dimensions:384,dtype:'test',pooling:'mean',normalize:true,runtime:'test',prefixes:'test'};
 const client={status:async()=>({ready:true,profile}),embed:async(texts:string[])=>({profile,vectors:texts.map(text=>Array.from({length:384},(_,i)=>i===(vectors.get(text)??1)?1:0))})};
 const app=buildApp({rag:{adminKey:'decision-test-key',embeddingClient:client}}),headers={authorization:'Bearer decision-test-key'},id=randomUUID();
 const content={id,ev:'EV aislado',ot:'QA',cliente:'Control aislado',componentesEvaluados:[{id:'piece',tipo:'Camisa',categoria:'Principales',fotos:[],comentario:'Superficie con marcas.',recomendacion:'Limpieza general.'}],repuestos:[],trabajos:[],conclusiones:[]};
 try{
  assert.equal((await app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+id,payload:{expectedRevision:0,content}})).statusCode,200);
  const before=(await pool.query('SELECT * FROM local_hpi.saved_evaluations WHERE id=$1',[id])).rows[0];
  const response=await app.inject({method:'POST',url:'/api/local/rag/admin/decision-evaluations',headers,payload:{reportId:id,revision:1,componentId:'piece',providers:['local','typesafe','openai']}});
  assert.equal(response.statusCode,200,response.body);const row=response.json();assert.equal(row.reportId,id);assert.equal(row.revision,1);assert.equal(row.runs[0].metric,'cosine_similarity');assert.deepEqual(row.runs[0].levels,['minor']);assert.equal(row.runs[0].usage.inputTokens,null);
  assert.ok(row.runs.slice(1).every((run:any)=>run.status==='unavailable'&&run.error==='not_configured'&&run.usage.inputTokens===null));
  const read=await app.inject({url:'/api/local/rag/admin/decision-evaluations/'+row.id,headers});assert.equal(read.statusCode,200);assert.deepEqual(read.json(),row);
  assert.equal((await app.inject('/api/local/rag/admin/decision-evaluations/'+row.id)).statusCode,401);
  assert.equal((await app.inject({method:'POST',url:'/api/local/rag/admin/decision-evaluations',payload:{reportId:id,revision:1,componentId:'piece',providers:['local']}})).statusCode,401);
  const targetList=await app.inject({url:'/api/local/rag/admin/decision-evaluations/reports/'+id+'/targets',headers});assert.equal(targetList.statusCode,200);assert.deepEqual(targetList.json().components,[{id:'piece',name:'Camisa'}]);assert.ok(!targetList.body.includes('Superficie con marcas.'));
  assert.deepEqual((await pool.query('SELECT * FROM local_hpi.saved_evaluations WHERE id=$1',[id])).rows[0],before);
  await assert.rejects(pool.query('UPDATE local_hpi.decision_evaluations SET data=data WHERE id=$1',[row.id]),/inmutables/i);
  const bad=await app.inject({method:'POST',url:'/api/local/rag/admin/decision-evaluations',headers,payload:{reportId:id,revision:1,componentId:'foreign',providers:['local']}});assert.equal(bad.statusCode,404);
  assert.equal((await pool.query('SELECT count(*)::int n FROM local_hpi.decision_evaluations WHERE report_id=$1',[id])).rows[0].n,1);
 }finally{await app.close();}
});}
