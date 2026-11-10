// Read-only integration: synthetic long input + real local tokenizer/model + frozen candidates.
// Run in /app with a private R152 export path as argv[2]. It never saves a report/context/index.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {LocalEmbeddings} from './dist/local/rag-embeddings.js';
import {sectionQueryText,validateQueryEncoding} from './dist/local/rag-query.js';
import {searchReplayRequest,rankSearchIndex,bindSearchReplay,searchRuntime} from './dist/local/rag-search-snapshot.js';
import {buildRagContext} from './dist/local/rag-context.js';
import {snapshotHash} from './dist/local/domain.js';
const original=JSON.parse(await readFile(process.argv[2],'utf8')),client=new LocalEmbeddings(),health=await client.status();
assert.equal(health.ready,true);assert.equal(snapshotHash(original.index),original.indexSha256);assert.equal(health.profile.key,original.index.profile.key);
const short=original.context.retrieval.replay.query,old=await client.embed([short],'query'),single=await client.embedQuery(short);validateQueryEncoding(short,single,health.profile);assert.equal(single.segments.length,1);
const delta=Math.max(...old.vectors[0].map((n,i)=>Math.abs(n-single.segments[0].vector[i]))),historicDelta=Math.max(...old.vectors[0].map((n,i)=>Math.abs(n-original.context.retrieval.replay.vector[i])));assert.ok(delta<1e-6);assert.ok(historicDelta<1e-6);
const phrase='Inspección visual de la superficie interna con rayaduras y corrosión. ',input={...original.context.input,observation:phrase.repeat(26),currentText:'',section:'conclusion',conclusionBase:{items:[],recommendation:phrase.repeat(24)+'No omitir micropicaduras finales en Ø 80 mm. 🔧'}};
assert.ok(input.observation.length<=2000);assert.ok(input.conclusionBase.recommendation.length<=2000);buildRagContext(input,[]);
const query=sectionQueryText(input),encoded=await client.embedQuery(query);validateQueryEncoding(query,encoded,health.profile);assert.ok(encoded.segments.length>1);assert.equal(encoded.segments.map(s=>s.text).join(''),query);
const db=new pg.Client({connectionString:process.env.DATABASE_URL});await db.connect();
try{
 assert.equal(snapshotHash(await searchRuntime(db)),snapshotHash(original.index.runtime));
 // This live passage read checks encoder compatibility only; ranking uses the frozen index.
 const passage=(await db.query('SELECT c.embedding_text,e.embedding::text AS vector FROM local_hpi.rag_embeddings e JOIN local_hpi.rag_chunks c ON c.id=e.chunk_id AND c.embedding_sha256=e.text_sha256 WHERE e.model_key=$1 ORDER BY c.id LIMIT 1',[health.profile.key])).rows[0];assert.ok(passage);
 const measured=await client.embed([passage.embedding_text],'passage'),stored=JSON.parse(passage.vector),passageFloat32Delta=Math.max(...measured.vectors[0].map((n,i)=>Math.abs(Math.fround(n)-Math.fround(stored[i]))));assert.equal(passageFloat32Delta,0);
 const request=searchReplayRequest(original.index,{query,kind:input.section,component:input.component,excludeReportId:input.reportId,originExclusion:input.originExclusion,minScore:0.75,limit:8},encoded.segments[0].vector,32,encoded),found=await rankSearchIndex(db,original.index,request),receipt=bindSearchReplay(request,found.results),again=await rankSearchIndex(db,original.index,receipt),packet=buildRagContext(input,found.results);
 assert.equal(snapshotHash(found),snapshotHash(again));assert.ok(packet.budget.usedBytes<=6000);assert.ok(packet.package.references.length<=3);
 console.log(JSON.stringify({fixture:true,persisted:false,characters:query.length,segments:encoded.segments.length,tokens:encoded.segments.map(s=>s.tokens),queryTokens:encoded.segments.reduce((n,s)=>n+s.tokens,0),shortDelta:delta,historicDelta,passageFloat32Delta,packageBytes:packet.budget.usedBytes,references:packet.package.references.length,receiptSha256:receipt.sha256}));
}finally{await db.end();}
