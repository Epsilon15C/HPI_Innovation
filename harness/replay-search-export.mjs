// Read a private export and replay only its JSON/vectors. No corpus reads or model calls.
// Inside /app: node --input-type=module - /tmp/search.json < this-script.mjs
import {readFile} from 'node:fs/promises';
import pg from 'pg';
import {snapshotHash} from './dist/local/domain.js';
import {buildRagContext} from './dist/local/rag-context.js';
import {rankSearchIndex,searchRuntime,validateSearchIndexContext} from './dist/local/rag-search-snapshot.js';
import {queryTextForReplay} from './dist/local/rag-query.js';
const data=JSON.parse(await readFile(process.argv[2],'utf8'));
if(data.schemaVersion!==1||data.scope!=='eligible_candidates_not_entire_corpus'||snapshotHash(data.index)!==data.indexSha256||snapshotHash(data.context.package)!==data.packageSha256)throw Error('El archivo no coincide con sus huellas.');
const request=data.context.retrieval.replay,{sha256,...receipt}=request;
validateSearchIndexContext(data.index,data.context.input);
if(data.index.eligibility&&snapshotHash(data.index.selection)!==snapshotHash(data.context.retrieval.eligibility))throw Error('La selección previa no coincide con el índice.');
if(snapshotHash(receipt)!==sha256||request.indexSha256!==data.indexSha256||data.context.retrieval.index.sha256!==data.indexSha256||data.context.retrieval.index.members!==data.index.members.length||snapshotHash(data.index.profile)!==snapshotHash(data.context.retrieval.profile)||request.query!==queryTextForReplay(data.context.input,request.policy))throw Error('El recibo no corresponde al índice.');
const client=new pg.Client({connectionString:process.env.DATABASE_URL});await client.connect();
try{
 if(snapshotHash(await searchRuntime(client))!==snapshotHash(data.index.runtime))throw Error('Se necesita el motor original de la descarga.');
 const result=await rankSearchIndex(client,data.index,request),rebuilt=buildRagContext(data.context.input,result.results);
 if(snapshotHash(result.results)!==request.candidatesSha256||result.blockedCandidates!==data.context.retrieval.blockedCandidates||rebuilt.packageSha256!==data.packageSha256||snapshotHash(rebuilt.selection)!==snapshotHash(data.context.selection)||snapshotHash(rebuilt.budget)!==snapshotHash(data.context.budget))throw Error('Los resultados no coinciden.');
 console.log(JSON.stringify({verified:true,contextId:data.contextId,indexSha256:data.indexSha256,members:data.index.members.length,references:rebuilt.package.references.length}));
}finally{await client.end();}
