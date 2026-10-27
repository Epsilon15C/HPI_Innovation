// SELECT-only audit. Run inside the API container from /app, passing this file
// through stdin. No model calls, report writes or source enablement.
import pg from 'pg';
import {snapshotHash} from './dist/local/domain.js';
const client=new pg.Client({connectionString:process.env.DATABASE_URL});
await client.connect();
try{
 const {rows}=await client.query(`SELECT r.context_id,r.purpose,r.package_sha256,r.data,c.package_sha256 AS context_sha,c.data AS context
  FROM local_hpi.rag_context_reviews r JOIN local_hpi.rag_contexts c ON c.id=r.context_id ORDER BY r.context_id,r.revision`);
 const failures=[];
 for(const row of rows){
  if(row.package_sha256!==row.context_sha||snapshotHash(row.context.package)!==row.context_sha)failures.push('package');
  const ids=new Set();
  for(const entry of row.data.entries){
   const index=row.context.package.references.findIndex(ref=>ref.id===entry.referenceId),ref=row.context.package.references[index];
   if(!ref||ids.has(entry.referenceId)){failures.push('reference');continue;}ids.add(entry.referenceId);
   if(entry.rank!==index+1||entry.sourceId!==ref.sourceId||entry.sourceVersion!==ref.sourceVersion||entry.textSha256!==snapshotHash(ref.text))failures.push('provenance');
   if(!['useful','irrelevant','uncertain'].includes(entry.label))failures.push('label');
  }
 }
 const result={records:rows.length,contexts:new Set(rows.map(r=>r.context_id)).size,qaRecords:rows.filter(r=>r.purpose==='qa').length,evaluationRecords:rows.filter(r=>r.purpose==='evaluation').length,failures};
 console.log(JSON.stringify(result));if(failures.length)process.exitCode=1;
}finally{await client.end();}
