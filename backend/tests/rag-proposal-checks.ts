import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {buildApp} from '../src/local/app.js';
import {pool,transaction} from '../src/local/store.js';
import {storeSource,textHash} from '../src/local/rag-data.js';
import {registerRagModel} from '../src/local/rag-jobs.js';
import {applySectionProposal,undoRagResult} from '../../frontend/src/utils/ragSuggestions.js';
import {copyWithoutClassification} from '../../frontend/src/services/classificationState.js';
export async function ragProposalChecks(t:any){await t.test('R138: propuesta literal conservada, con fuentes revalidadas y sin cambiar el informe',async()=>{
 const profile={key:'proposal-'+randomUUID(),model:'fixture',revision:'1',dimensions:384,dtype:'test',pooling:'mean',normalize:true,runtime:'test',prefixes:'test'},vector=Array.from({length:384},(_,i)=>i===0?1:0);
 const client={status:async()=>({ready:true,profile}),embed:async(texts:string[])=>({profile,vectors:texts.map(()=>vector)})};await registerRagModel(profile);
 const source=await transaction(c=>storeSource(c,{originKey:'proposal-fixture:'+randomUUID(),title:'Referencia aislada',kind:'manual',sha256:textHash(randomUUID()),valid:true,enabled:true,chunks:[{key:'a',kind:'recomendacion',text:'Realizar pulido del alojamiento.',component:'Camisa',reference:{pages:[2]}},{key:'b',kind:'recomendacion',text:'Renovar los elementos sellantes.',component:'Camisa',reference:{pages:[3]}}]}));
 const chunks=(await pool.query('SELECT * FROM local_hpi.rag_chunks WHERE source_id=$1',[source.id])).rows;for(const ch of chunks)await pool.query('INSERT INTO local_hpi.rag_embeddings(chunk_id,model_key,text_sha256,dimensions,embedding) VALUES($1,$2,$3,384,$4::vector)',[ch.id,profile.key,ch.embedding_sha256,JSON.stringify(vector)]);
 const app=buildApp({rag:{embeddingClient:client}}),id=randomUUID(),component={id:'piece',tipo:'Camisa',categoria:'Principales',fotos:[],comentario:'Marcas visibles en el alojamiento.',recomendacion:''},content={id,ev:'QA',ot:'QA',cliente:'Muestra aislada',componentesEvaluados:[component],repuestos:[],trabajos:[],conclusiones:[]};
 try{
  assert.equal((await app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+id,payload:{expectedRevision:0,content}})).statusCode,200);
  const before=(await pool.query('SELECT * FROM local_hpi.saved_evaluations WHERE id=$1',[id])).rows[0];
  const context=(await app.inject({method:'POST',url:'/api/local/rag/context',payload:{reportId:id,componentId:'piece',component:'Camisa',observation:component.comentario,currentText:'',section:'recomendacion'}})).json();
  const response=await app.inject({method:'POST',url:'/api/local/rag/proposals',payload:{contextId:context.id,provider:'references'}});assert.equal(response.statusCode,200,response.body);
  const result=response.json();assert.equal(result.status,'proposal');assert.equal(result.paragraphs.length,2);assert.equal(result.usage.providerRequests,0);assert.equal(result.usage.inputTokens,null);
  const repeated=await app.inject({method:'POST',url:'/api/local/rag/proposals',payload:{contextId:context.id,provider:'references'}});assert.equal(repeated.json().id,result.id);assert.equal(repeated.json().reused,true);
  assert.equal((await app.inject({method:'POST',url:'/api/local/rag/proposals',payload:{contextId:context.id,provider:'references',url:'https://invalid.example'}})).statusCode,400);
  assert.equal((await app.inject({method:'POST',url:'/api/local/rag/proposals',payload:{contextId:context.id,provider:'openai'}})).statusCode,503);
  assert.equal((await app.inject('/api/local/rag/proposals/'+result.id)).json().id,result.id);
  const resolved=await app.inject({method:'POST',url:'/api/local/rag/proposals/'+result.id+'/resolve',payload:{indices:[0,1]}});assert.equal(resolved.statusCode,200,resolved.body);assert.ok(resolved.json().text.includes('pulido'));assert.equal(resolved.json().contextId,context.id);
  assert.deepEqual((await pool.query('SELECT * FROM local_hpi.saved_evaluations WHERE id=$1',[id])).rows[0],before);
  const patched={...component,...applySectionProposal(component as any,id,resolved.json())};assert.equal(patched.recomendacion,resolved.json().text);assert.equal((applySectionProposal({...component,comentario:'Edición posterior.'} as any,id,resolved.json()) as any).recomendacion,undefined);
  assert.deepEqual(copyWithoutClassification({...content,componentesEvaluados:[patched]} as any).componentesEvaluados[0].appliedAiSuggestions,[]);
  const saved=await app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+id,payload:{expectedRevision:1,content:{...content,componentesEvaluados:[patched]}}});assert.equal(saved.statusCode,200,saved.body);assert.equal(saved.json().revision,2);
  const reopened=(await app.inject('/api/local/saved-evaluations/'+id)).json().content;assert.deepEqual(reopened.componentesEvaluados[0].appliedAiSuggestions,patched.appliedAiSuggestions);assert.equal(undoRagResult(patched as any,patched.appliedAiSuggestions![0].id).recomendacion,'');
  const forged=structuredClone(patched);forged.appliedAiSuggestions![0].text='Texto inventado';assert.equal((await app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+id,payload:{expectedRevision:2,content:{...content,componentesEvaluados:[forged]}}})).statusCode,409);assert.equal((await app.inject('/api/local/saved-evaluations/'+id)).json().revision,2);
  const foreignId=randomUUID();assert.equal((await app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+foreignId,payload:{expectedRevision:0,content:{...content,id:foreignId,componentesEvaluados:[patched]}}})).statusCode,409);
  let release!:()=>void,started!:()=>void,calls=0;const held=new Promise<void>(resolve=>release=resolve),began=new Promise<void>(resolve=>started=resolve);
  const remoteApp=buildApp({rag:{embeddingClient:client,generationSettings:{externalTextAllowed:true,openai:{enabled:true,model:'gpt-6-luna',apiKey:'fixture-key'}},generationTransport:async(_url,init)=>{calls++;started();await held;const first=JSON.parse(JSON.parse(String(init?.body)).input[1].content[0].text).references[0];return Response.json({model:'gpt-6-luna',status:'completed',output:[{type:'message',role:'assistant',content:[{type:'output_text',text:JSON.stringify({status:'proposal',paragraphs:[{text:first.text,citations:[{reference:first.id,quote:first.text}]}]})}]}]});}}});
  try{const first=remoteApp.inject({method:'POST',url:'/api/local/rag/proposals',payload:{contextId:context.id,provider:'openai'}});await Promise.race([began,first.then(()=>{throw Error('No comenzó el transporte de prueba');})]);const second=await remoteApp.inject({method:'POST',url:'/api/local/rag/proposals',payload:{contextId:context.id,provider:'openai'}});assert.equal(second.statusCode,409);release();const completed=await first;assert.equal(completed.statusCode,200,completed.body);assert.equal(completed.json().status,'proposal');const cached=await remoteApp.inject({method:'POST',url:'/api/local/rag/proposals',payload:{contextId:context.id,provider:'openai'}});assert.equal(cached.json().id,completed.json().id);assert.equal(calls,1);}finally{release();await remoteApp.close();}
  const protectedApp=buildApp({auth:{username:'fixture',salt:'a'.repeat(64),hash:'b'.repeat(128),publicBaseUrl:'http://127.0.0.1:5183'}});try{assert.equal((await protectedApp.inject('/api/local/rag/proposals/'+result.id)).statusCode,401);}finally{await protectedApp.close();}
  await assert.rejects(pool.query('UPDATE local_hpi.rag_proposals SET data=data WHERE id=$1',[result.id]),/inmutables/i);
  await pool.query('UPDATE local_hpi.rag_sources SET enabled=false WHERE id=$1',[source.id]);
  assert.equal((await app.inject({method:'POST',url:'/api/local/rag/proposals/'+result.id+'/resolve',payload:{indices:[0]}})).statusCode,409);
  assert.equal((await app.inject({method:'POST',url:'/api/local/rag/proposals',payload:{contextId:context.id,provider:'references'}})).statusCode,409);
 }finally{await app.close();}
});}
