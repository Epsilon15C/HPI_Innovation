import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {buildApp} from '../src/local/app.js';
import {pool,transaction} from '../src/local/store.js';
import {storeSource,textHash} from '../src/local/rag-data.js';
import {registerRagModel} from '../src/local/rag-jobs.js';

export async function ragOriginChecks(t:any){
 const profile={key:'origin-'+randomUUID(),model:'fixture',revision:'1',dimensions:384,dtype:'test',pooling:'mean',normalize:true,runtime:'test',prefixes:'test'},vector=Array.from({length:384},(_,i)=>i===0?1:0);let embeddings=0;
 const client={status:async()=>({ready:true,profile}),embed:async(texts:string[])=>{embeddings++;return {profile,vectors:texts.map(()=>vector)};}};await registerRagModel(profile);
 const original=(await pool.query('SELECT id,sha256 FROM local_hpi.sources ORDER BY id LIMIT 1')).rows[0],id=randomUUID(),copy=randomUUID(),piece={id:'part',tipo:'Camisa',comentario:'Rayas visibles en superficie.',recomendacion:'Se requiere pulido.',fotos:[{id:'private-photo',nombre:'private-photo',dataUrl:'data:image/png;base64,AAAA'}]},content={id,ev:'ORIGIN',ot:'ORIGIN',cliente:'Ficha aislada',sourceId:original.id,componentesEvaluados:[piece],repuestos:[],trabajos:['Trabajo manual.'],conclusiones:[]};
 const app=buildApp({rag:{embeddingClient:client,adminKey:'origin-fixture'}}),headers={authorization:'Bearer origin-fixture'};
 const put=(key:string,c:any)=>app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+key,payload:{expectedRevision:0,content:c}});
 assert.equal((await put(id,content)).statusCode,200);assert.equal((await put(copy,{...content,id:copy})).statusCode,200);
 const sources=[];
 for(const [key,sha,reportId,reference] of [['original',original.sha256,undefined,{}],['alias',textHash(randomUUID()),undefined,{sha256:original.sha256}],['copy',textHash(randomUUID()),copy,{}],['other',textHash(randomUUID()),undefined,{}]] as const){
  const row=await transaction(c=>storeSource(c,{originKey:'origin-fixture:'+randomUUID(),title:'Referencia '+key,kind:'manual',sha256:sha,valid:true,enabled:true,chunks:[{key:'a',kind:'recomendacion',component:'Camisa',text:'Revisar acabado según evaluación '+key+'.',reportId,reference:key==='copy'?{revision:1}:reference},{key:'b',kind:'conclusion',component:'Camisa',text:'Se requiere revisar el acabado '+key+'.',reportId,reference:key==='copy'?{revision:1}:reference},{key:'c',kind:'trabajo',component:'Camisa',text:'Pulido de superficie '+key+'.',reportId,reference:key==='copy'?{revision:1}:reference},{key:'d',kind:'trabajo',component:'Camisa',text:'Trabajo manual.',reportId,reference:key==='copy'?{revision:1}:reference}]}));sources.push({...row,key});
  for(const ch of (await pool.query('SELECT * FROM local_hpi.rag_chunks WHERE source_id=$1',[row.id])).rows)await pool.query('INSERT INTO local_hpi.rag_embeddings(chunk_id,model_key,text_sha256,dimensions,embedding) VALUES($1,$2,$3,384,$4::vector)',[ch.id,profile.key,ch.embedding_sha256,JSON.stringify(vector)]);
 }
 const nextSource=(await pool.query('SELECT id FROM local_hpi.sources WHERE id<>$1 ORDER BY id LIMIT 1',[original.id])).rows[0];assert.equal((await app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+copy,payload:{expectedRevision:1,content:{...content,id:copy,sourceId:nextSource.id}}})).statusCode,200);
 const input={reportId:id,componentId:piece.id,component:piece.tipo,observation:piece.comentario,currentText:piece.recomendacion,section:'recomendacion'};
 try{
  await t.test('R147: excluye origen, hash en referencia y copia guardada; borrador y fuente desconocida',async()=>{
   const response=await app.inject({method:'POST',url:'/api/local/rag/context',payload:input});assert.equal(response.statusCode,200,response.body);const ctx=response.json();assert.equal(ctx.package.references.length,1);assert.ok(ctx.package.references[0].text.endsWith('other.'));assert.equal(ctx.input.originExclusion.documents[0].sha256,original.sha256);assert.ok(!JSON.stringify(ctx.package.focus).includes(original.sha256));
   const draft=await app.inject({method:'POST',url:'/api/local/rag/context',payload:{...input,reportId:'new-draft',documentSourceId:original.id}});assert.equal(draft.statusCode,200,draft.body);assert.equal(draft.json().package.references.length,1);
   const before=embeddings;for(const payload of [{...input,documentSourceId:randomUUID()},{...input,originExclusion:{documents:[]}}])assert.ok([400,422].includes((await app.inject({method:'POST',url:'/api/local/rag/context',payload})).statusCode));assert.equal(embeddings,before);
   const a=await app.inject({method:'POST',url:'/api/local/rag/proposals',payload:{contextId:ctx.id,provider:'references'}});assert.equal(a.statusCode,200,a.body);
   await pool.query('UPDATE local_hpi.rag_sources SET original_sha256=$2 WHERE id=$1',[sources.find(s=>s.key==='other')!.id,original.sha256]);try{const ref=ctx.package.references[0];assert.equal((await app.inject({method:'POST',url:'/api/local/rag/resolve',payload:{id:ref.id,sourceVersion:ref.sourceVersion,modelKey:ref.modelKey,contextId:ctx.id}})).statusCode,409);assert.equal((await app.inject({method:'POST',url:'/api/local/rag/proposals/'+a.json().id+'/resolve',payload:{indices:[0]}})).statusCode,409);
   }finally{await pool.query('UPDATE local_hpi.rag_sources SET original_sha256=$2 WHERE id=$1',[sources.find(s=>s.key==='other')!.id,textHash('restored-fixture')]);}
  });
  await t.test('R147: la búsqueda directa vinculada a un informe también excluye su origen',async()=>{const r=await app.inject({method:'POST',url:'/api/local/rag/search',payload:{query:piece.comentario,component:piece.tipo,kind:'recomendacion',excludeReportId:id}});assert.equal(r.statusCode,200,r.body);assert.equal(r.json().results.length,1);});
  await t.test('R147: prueba administrativa proyectada, revisión esperada y contexto reabierto sin nuevos embeddings',async()=>{
   const base='/api/local/rag/admin/retrieval-reports';assert.equal((await app.inject(base)).statusCode,401);
   const list=await app.inject({url:base+'?query=ORIGIN',headers});assert.equal(list.statusCode,200,list.body);assert.ok(list.json().items.some((r:any)=>r.id===id));assert.ok(!list.body.includes('private-photo'));
   const selected=await app.inject({url:base+'/'+id,headers});assert.equal(selected.statusCode,200,selected.body);assert.equal(selected.json().revision,1);assert.ok(!selected.body.includes('data:image'));assert.equal((await app.inject({url:base+'/'+randomUUID(),headers})).statusCode,404);
   const before=embeddings;assert.equal((await app.inject({method:'POST',url:base+'/'+id+'/contexts',headers,payload:{expectedRevision:0,componentId:piece.id,section:'recomendacion'}})).statusCode,409);assert.equal(embeddings,before);
   for(const section of ['recomendacion','conclusion','trabajo']){const response=await app.inject({method:'POST',url:base+'/'+id+'/contexts',headers,payload:{expectedRevision:1,componentId:piece.id,section}});assert.equal(response.statusCode,200,response.body);const ctx=response.json();assert.equal(ctx.evaluation.revision,1);assert.equal(ctx.package.references.length,1);assert.ok(!response.body.includes('private-photo'));if(section==='trabajo'){assert.deepEqual(ctx.input.workBase.items,content.trabajos);assert.equal(ctx.selection.alreadyPresent,0);assert.equal(ctx.retrieval.eligibility.workRejected,1);assert.equal(ctx.package.references[0].kind,'trabajo');assert.ok(ctx.package.references[0].text.endsWith('other.'));assert.ok(!JSON.stringify(ctx.package).includes('Trabajo manual.'));}const count=embeddings;assert.deepEqual((await app.inject('/api/local/rag/context/'+ctx.id)).json(),ctx);assert.equal(embeddings,count);}
   const history=await app.inject({url:base+'/'+id+'/contexts',headers});assert.equal(history.statusCode,200,history.body);assert.equal(history.json().length,3);assert.ok(!history.body.includes('data:image'));assert.equal((await app.inject('/api/local/saved-evaluations/'+id)).json().revision,1);
  });
  await t.test('R155: trabajo con recomendación sola; revisión, pieza y base no se pueden sustituir',async()=>{
   const onlyId=randomUUID(),only={...content,id:onlyId,componentesEvaluados:[{...piece,comentario:''}]};assert.equal((await put(onlyId,only)).statusCode,200);
   const url='/api/local/rag/admin/retrieval-reports/'+onlyId+'/contexts',request={expectedRevision:1,componentId:piece.id,section:'trabajo'};
   const result=await app.inject({method:'POST',url,headers,payload:request});assert.equal(result.statusCode,200,result.body);assert.equal(result.json().input.observation,'');assert.equal(result.json().input.workBase.recommendation,piece.recomendacion);
   const before=embeddings;for(const [change,status] of [[{expectedRevision:0},409],[{componentId:'missing'},404],[{workBase:{items:[],recommendation:'override'}},400],[{section:'recomendacion'},400]] as const){const r=await app.inject({method:'POST',url,headers,payload:{...request,...change}});assert.equal(r.statusCode,status,r.body);}assert.equal(embeddings,before);assert.equal((await app.inject('/api/local/saved-evaluations/'+onlyId)).json().revision,1);
   const hugeId=randomUUID();assert.equal((await put(hugeId,{...only,id:hugeId,trabajos:Array.from({length:101},()=>"Trabajo manual.")})).statusCode,200);const huge=await app.inject({method:'POST',url:'/api/local/rag/admin/retrieval-reports/'+hugeId+'/contexts',headers,payload:request});assert.equal(huge.statusCode,422,huge.body);assert.equal(embeddings,before);
  });
 }finally{await app.close();}
}
