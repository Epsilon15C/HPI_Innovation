// SELECT-only audit; historic replay never depends on the live corpus.
import pg from 'pg';
import {snapshotHash} from './dist/local/domain.js';
import {buildRagContext} from './dist/local/rag-context.js';
import {rankSearchIndex,searchRuntime,validateSearchIndexContext} from './dist/local/rag-search-snapshot.js';
import {queryTextForReplay} from './dist/local/rag-query.js';
const db=new pg.Client({connectionString:process.env.DATABASE_URL});await db.connect();
try{
 const rows=(await db.query("SELECT id,package_sha256,data FROM local_hpi.rag_contexts WHERE data#>'{retrieval,replay}' IS NOT NULL ORDER BY id")).rows,indexes=new Map(),failures=[];let members=0;
 const runtime=await searchRuntime(db);
 for(const row of rows){
  const receipt=row.data.retrieval.replay,ref=row.data.retrieval.index,{sha256,...body}=receipt;
  if(snapshotHash(body)!==sha256||receipt.indexSha256!==ref.sha256||receipt.query!==queryTextForReplay(row.data.input,receipt.policy))failures.push('receipt');
  let index=indexes.get(ref.sha256);
  if(!index){index=(await db.query('SELECT data FROM local_hpi.rag_retrieval_indexes WHERE sha256=$1',[ref.sha256])).rows[0]?.data;if(!index)throw Error('Índice ausente');indexes.set(ref.sha256,index);members+=index.members.length;}
  if(snapshotHash(index)!==ref.sha256||snapshotHash(runtime)!==snapshotHash(index.runtime))failures.push('index_or_runtime');
  validateSearchIndexContext(index,row.data.input);
  if(index.eligibility&&snapshotHash(index.selection)!==snapshotHash(row.data.retrieval.eligibility))failures.push('eligibility_selection');
  const result=await rankSearchIndex(db,index,receipt),rebuilt=buildRagContext(row.data.input,result.results);
  if(snapshotHash(result.results)!==receipt.candidatesSha256||rebuilt.packageSha256!==row.package_sha256||snapshotHash(row.data.package)!==row.package_sha256)failures.push('replay');
  const origins=new Set(row.data.input.originExclusion.documents.map(d=>d.sha256));if(index.members.some(m=>origins.has(m.sourceSha256)))failures.push('origin');
 }
 console.log(JSON.stringify({contexts:rows.length,indexes:indexes.size,members,failures}));if(failures.length)process.exitCode=1;
}finally{await db.end();}
