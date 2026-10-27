import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {buildApp} from '../src/local/app.js';
import {pool} from '../src/local/store.js';
import {snapshotHash} from '../src/local/domain.js';
export async function ragRelevanceChecks(t:any){
 const id=randomUUID(),references=[0,1,2].map(i=>({id:randomUUID(),text:'Referencia '+i,sourceVersion:'a'.repeat(64),sourceId:randomUUID()})),packet={policy:'fixture',references},sha=snapshotHash(packet);
 const context={evaluation:{mode:'saved_report_trial'},package:packet,packageSha256:sha};
 await pool.query('INSERT INTO local_hpi.rag_contexts(id,report_id,component_id,policy,package_sha256,data) VALUES($1,$2,$3,$4,$5,$6)',[id,'review-fixture','piece','fixture',sha,context]);
 const originalContext=(await pool.query('SELECT row_to_json(c) AS row FROM local_hpi.rag_contexts c WHERE id=$1',[id])).rows[0].row;
 const savedBefore=(await pool.query('SELECT id,revision,sha256 FROM local_hpi.saved_evaluations ORDER BY id')).rows;
 let modelCalls=0;
 const app=buildApp({rag:{adminKey:'relevance-fixture',embeddingClient:{status:async()=>{modelCalls++;throw Error('No llamar al modelo');},embed:async()=>{modelCalls++;throw Error('No vectorizar');}}}}),headers={authorization:'Bearer relevance-fixture'},base='/api/local/rag/admin/contexts/'+id+'/reviews';
 const body=(expectedRevision:number,purpose='evaluation',entries:any[]=[{referenceId:references[0].id,label:'useful',note:'Útil para la observación'},{referenceId:references[1].id,label:'irrelevant',note:''},{referenceId:references[2].id,label:'uncertain',note:'Requiere revisión técnica'}])=>({requestId:randomUUID(),expectedRevision,packageSha256:sha,purpose,entries});
 const post=(payload:any)=>app.inject({method:'POST',url:base,headers,payload});
 try{
 await t.test('R149: contexto sin valoraciones conserva pendientes y acceso administrativo',async()=>{
  const response=await app.inject({url:base,headers});assert.equal(response.statusCode,200,response.body);assert.equal(response.json().revision,0);assert.equal(response.json().summary.unreviewed,3);assert.equal(response.json().latest,null);assert.equal((await app.inject(base)).statusCode,401);
  assert.equal((await app.inject({method:'POST',url:base,payload:body(0)})).statusCode,401);
 });
 await t.test('R149: CAS, reintento exacto e historial QA separado sin llamadas a modelos',async()=>{
  const initial=body(0),one=await post(initial);assert.equal(one.statusCode,200,one.body);assert.deepEqual(one.json().summary,{total:3,useful:1,irrelevant:1,uncertain:1,unreviewed:0});
  assert.equal(one.json().latest.entries[0].rank,1);assert.equal(one.json().latest.entries[0].textSha256,snapshotHash(references[0].text));assert.equal(one.json().latest.entries[0].text,undefined);
  const rowBefore=(await pool.query('SELECT row_to_json(r) AS row FROM local_hpi.rag_context_reviews r WHERE id=$1',[initial.requestId])).rows[0].row;
  const retry=await post(initial);assert.equal(retry.statusCode,200,retry.body);assert.equal(retry.json().reused,true);assert.equal(retry.json().revision,1);
  assert.equal((await post({...initial,entries:[]})).statusCode,409);
  const qa=await post(body(1,'qa',[{referenceId:references[0].id,label:'irrelevant',note:'Ensayo de interfaz'}]));assert.equal(qa.statusCode,200,qa.body);assert.equal(qa.json().summary.unreviewed,2);
  const evaluation=(await app.inject({url:base,headers})).json();assert.equal(evaluation.revision,2);assert.equal(evaluation.latest.revision,1);assert.equal(evaluation.summary.useful,1);assert.equal(evaluation.summary.unreviewed,0);
  const qaRead=(await app.inject({url:base+'?purpose=qa',headers})).json();assert.equal(qaRead.latest.revision,2);assert.equal(qaRead.summary.useful,0);
  const attempts=[body(2,'evaluation',[]),body(2,'evaluation',[{referenceId:references[1].id,label:'useful',note:''}])];
  const concurrent=await Promise.all(attempts.map(post));assert.deepEqual(concurrent.map(r=>r.statusCode).sort(),[200,409]);
  assert.deepEqual((await pool.query('SELECT row_to_json(r) AS row FROM local_hpi.rag_context_reviews r WHERE id=$1',[initial.requestId])).rows[0].row,rowBefore);
  assert.equal((await pool.query('SELECT count(*)::integer AS n FROM local_hpi.rag_context_reviews WHERE context_id=$1',[id])).rows[0].n,3);
  const winner=attempts[concurrent.findIndex(r=>r.statusCode===200)];assert.equal((await post(winner)).json().reused,true);
  assert.deepEqual((await pool.query('SELECT row_to_json(c) AS row FROM local_hpi.rag_contexts c WHERE id=$1',[id])).rows[0].row,originalContext);
  assert.deepEqual((await pool.query('SELECT id,revision,sha256 FROM local_hpi.saved_evaluations ORDER BY id')).rows,savedBefore);assert.equal(modelCalls,0);
 });
 await t.test('R149: pertenencia, límites, paquete alterado y eventos inmutables',async()=>{
  const request=body(3),entry=request.entries[0];
  const invalids=[{...request,expectedRevision:0},{...request,packageSha256:'b'.repeat(64)},{...request,entries:[{...entry,referenceId:randomUUID()}]},{...request,entries:[entry,entry]},{...request,entries:[{...entry,label:'safe'}]},{...request,entries:[{...entry,note:'x'.repeat(401)}]},{...request,entries:[{...entry,text:'No aceptar texto del cliente'}]},{...request,text:'No aceptar texto del cliente'},{...request,purpose:'technical_approval'}];
  for(const payload of invalids){const result=await post(payload);assert.ok([400,409,422].includes(result.statusCode),result.body);}
  const absent=await app.inject({url:base.replace(id,randomUUID()),headers});assert.equal(absent.statusCode,404);
  const corrupt=randomUUID();await pool.query('INSERT INTO local_hpi.rag_contexts(id,report_id,component_id,policy,package_sha256,data) VALUES($1,$2,$3,$4,$5,$6)',[corrupt,'review-fixture','piece','fixture','f'.repeat(64),context]);assert.equal((await app.inject({url:base.replace(id,corrupt),headers})).statusCode,409);
  await assert.rejects(pool.query('UPDATE local_hpi.rag_context_reviews SET purpose=$2 WHERE context_id=$1',[id,'qa']));await assert.rejects(pool.query('DELETE FROM local_hpi.rag_context_reviews WHERE context_id=$1',[id]));
  assert.equal((await pool.query('SELECT count(*)::integer AS n FROM local_hpi.rag_context_reviews WHERE context_id=$1',[id])).rows[0].n,3);assert.equal(modelCalls,0);
 });
 }finally{await app.close();}
}
