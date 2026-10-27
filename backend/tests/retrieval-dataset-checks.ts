import assert from 'node:assert/strict';
import {randomUUID,createHash} from 'node:crypto';
import {buildApp} from '../src/local/app.js';
import {pool} from '../src/local/store.js';
import {buildRagContext} from '../src/local/rag-context.js';
export async function retrievalDatasetChecks(t:any){
 let calls=0;const app=buildApp({rag:{adminKey:'retrieval-dataset-fixture',embeddingClient:{status:async()=>{calls++;throw Error('No llamar al modelo');},embed:async()=>{calls++;throw Error('No vectorizar');}}}}),headers={authorization:'Bearer retrieval-dataset-fixture'},base='/api/local/rag/admin/retrieval-datasets';
 const source=(await pool.query('SELECT id,sha256 FROM local_hpi.sources ORDER BY id LIMIT 1')).rows[0],reportId=randomUUID(),contextId=randomUUID(),candidate={id:randomUUID(),kind:'recomendacion',component:'Camisa',text:'Revisar el acabado con instrumento.',sourceId:randomUUID(),sourceVersion:'b'.repeat(64),sourceSha256:'c'.repeat(64),sourceTitle:'Fuente de ensayo',modelKey:'dataset-fixture',citation:'rag:fixture',reference:{pages:[2]},score:0.9};
 const content={id:reportId,ev:'DATASET',ot:'OT-002321',cliente:'Fixture local',sourceId:source.id,componentesEvaluados:[{id:'piece',tipo:'Camisa',comentario:'Rayas en superficie.',recomendacion:'Pulir',fotos:[]}],repuestos:[],trabajos:['PRIVATE_WORK_LIST'],conclusiones:[]};
 const receipt=await app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+reportId,payload:{expectedRevision:0,content}});assert.equal(receipt.statusCode,200,receipt.body);
 const data={...buildRagContext({reportId,componentId:'piece',component:'Camisa',section:'recomendacion',observation:'Rayas en superficie.',currentText:'Pulir',originExclusion:{policy:'document-origin-v1',reportId,documents:[{id:source.id,sha256:source.sha256}],missingSourceIds:[],unresolvedStoredSource:false}},[candidate]),evaluation:{mode:'saved_report_trial',reportId,revision:1,sha256:receipt.json().sha256,documentCode:receipt.json().documentCode,ot:content.ot},retrieval:{method:'cosine_lexical',mode:'extractivo_local',profile:{key:'dataset-fixture',model:'fixture',dimensions:384}}};
 await pool.query('INSERT INTO local_hpi.rag_contexts(id,report_id,component_id,policy,package_sha256,data) VALUES($1,$2,$3,$4,$5,$6)',[contextId,reportId,'piece',data.package.policy,data.packageSha256,data]);
 const workId=randomUUID(),workData={...buildRagContext({...data.input,section:'trabajo',currentText:'',workBase:{items:content.trabajos,recommendation:'Pulir'}},[{...candidate,id:randomUUID(),kind:'trabajo',text:'Pulido de cilindro.'}]),evaluation:data.evaluation,retrieval:data.retrieval};
 await pool.query('INSERT INTO local_hpi.rag_contexts(id,report_id,component_id,policy,package_sha256,data) VALUES($1,$2,$3,$4,$5,$6)',[workId,reportId,'piece',workData.package.policy,workData.packageSha256,workData]);
 const reviewBase='/api/local/rag/admin/contexts/'+contextId+'/reviews';
 const qa=await app.inject({method:'POST',url:reviewBase,headers,payload:{requestId:randomUUID(),expectedRevision:0,packageSha256:data.packageSha256,purpose:'qa',entries:[{referenceId:candidate.id,label:'irrelevant',note:'QA_MARKER_NOT_IN_DATASET'}]}});assert.equal(qa.statusCode,200,qa.body);
 const previewUrl=base+'/preview?reportId='+reportId,preview=()=>app.inject({url:previewUrl,headers}),post=(payload:any)=>app.inject({method:'POST',url:base,headers,payload});
 let fingerprint='',saved:any,request:any,jsonl='';
 const sourceBefore=(await pool.query('SELECT id,revision,sha256 FROM local_hpi.saved_evaluations ORDER BY id')).rows;
 try{
 await t.test('R151: vista previa protegida, sin fotos ni etiquetas QA',async()=>{
  const response=await preview();assert.equal(response.statusCode,200,response.body);const value=response.json();fingerprint=value.fingerprint;assert.equal(value.summary.cases,2);assert.equal(value.summary.qaReviewsExcluded,1);assert.equal(value.summary.reviewedReferences,0);assert.equal(value.summary.unreviewedReferences,2);assert.ok(!response.body.includes(candidate.text));assert.equal((await app.inject(previewUrl)).statusCode,401);
 });
 await t.test('R151: congelar, reintentar y descargar bytes estables sin modelos',async()=>{
  request={requestId:randomUUID(),expectedFingerprint:fingerprint,reportId};const response=await post(request);assert.equal(response.statusCode,200,response.body);saved=response.json();
  assert.equal((await post(request)).json().id,saved.id);
  const duplicates=await Promise.all([post({...request,requestId:randomUUID()}),post({...request,requestId:randomUUID()})]);assert.ok(duplicates.every(r=>r.statusCode===200&&r.json().id===saved.id&&r.json().reused));
  const detail=await app.inject({url:base+'/'+saved.id,headers});assert.equal(detail.statusCode,200,detail.body);assert.equal(detail.json().caseIndex.length,2);assert.equal(detail.json().policy.version,'retrieval-dataset-v2');const caseId=detail.json().caseIndex.find((c:any)=>c.section==='trabajo').id;
  const entry=(await app.inject({url:base+'/'+saved.id+'/cases/'+caseId,headers})).json();assert.equal(entry.focus.section,'trabajo');assert.equal(entry.references[0].kind,'trabajo');assert.equal(entry.references[0].label,'unreviewed');assert.equal(entry.review.id,null);assert.equal(entry.retrieval.usage,null);
  for(const suffix of ['', '/cases/'+caseId,'/export?format=manifest','/export?format=jsonl'])assert.equal((await app.inject(base+'/'+saved.id+suffix)).statusCode,401);
  const lines=await app.inject({url:base+'/'+saved.id+'/export?format=jsonl',headers});assert.equal(lines.statusCode,200,lines.body);jsonl=lines.body;assert.ok(!jsonl.includes('QA_MARKER'));assert.ok(!jsonl.includes('PRIVATE_WORK_LIST'));assert.deepEqual(new Set(jsonl.trim().split('\n').map(line=>JSON.parse(line).focus.section)),new Set(['recomendacion','trabajo']));assert.equal(lines.headers['x-content-sha256'],createHash('sha256').update(jsonl).digest('hex'));assert.match(lines.headers['content-disposition'] as string,/rag-evaluacion-[a-f0-9]{12}\.jsonl/);
  const manifest=(await app.inject({url:base+'/'+saved.id+'/export?format=manifest',headers})).json();assert.equal(manifest.jsonlSha256,lines.headers['x-content-sha256']);assert.equal(manifest.policy.technicalReview,'pending');assert.equal((await app.inject({url:base+'/'+saved.id+'/export?format=jsonl',headers})).body,jsonl);assert.equal(calls,0);
 });
 await t.test('R151: valoración posterior exige nueva vista previa y no altera el conjunto',async()=>{
  const review=await app.inject({method:'POST',url:reviewBase,headers,payload:{requestId:randomUUID(),expectedRevision:1,packageSha256:data.packageSha256,purpose:'evaluation',entries:[{referenceId:candidate.id,label:'useful',note:'Provisional de ensayo aislado'}]}});assert.equal(review.statusCode,200,review.body);
  assert.notEqual((await preview()).json().fingerprint,fingerprint);assert.equal((await post({...request,requestId:randomUUID()})).statusCode,409);assert.equal((await post(request)).json().id,saved.id);
  assert.equal((await app.inject({url:base+'/'+saved.id+'/export?format=jsonl',headers})).body,jsonl);
  await assert.rejects(pool.query('UPDATE local_hpi.rag_retrieval_datasets SET created_by=$2 WHERE id=$1',[saved.id,'otro']));await assert.rejects(pool.query('DELETE FROM local_hpi.rag_retrieval_datasets WHERE id=$1',[saved.id]));
  assert.deepEqual((await pool.query('SELECT id,revision,sha256 FROM local_hpi.saved_evaluations ORDER BY id')).rows,sourceBefore);assert.equal(calls,0);
 });
 await t.test('R151: alcance, operaciones ajenas y conjunto vacío se rechazan',async()=>{
  assert.equal((await post({...request,reportId:'otro'})).statusCode,409);assert.equal((await post({...request,arbitraryText:'No aceptar'})).statusCode,400);
  const empty=(await app.inject({url:base+'/preview?reportId=missing-report',headers})).json();assert.equal(empty.summary.cases,0);assert.equal((await post({requestId:randomUUID(),expectedFingerprint:empty.fingerprint,reportId:'missing-report'})).statusCode,422);
  assert.equal((await app.inject({url:base+'/'+randomUUID(),headers})).statusCode,404);assert.equal((await app.inject({url:base+'/'+saved.id+'/cases/'+'f'.repeat(64),headers})).statusCode,404);
 });
 }finally{await app.close();}
}
