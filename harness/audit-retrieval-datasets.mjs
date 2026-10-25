// SELECT-only audit; run inside /app in the API container via stdin.
import pg from 'pg';
import {snapshotHash} from './dist/local/domain.js';
import {retrievalOt} from './dist/local/retrieval-dataset.js';
const client=new pg.Client({connectionString:process.env.DATABASE_URL});
await client.connect();
try{
 const index=(await client.query('SELECT id FROM local_hpi.rag_retrieval_datasets ORDER BY id')).rows;
 const failures=[];let cases=0,groups=0,labelled=0;
 for(const item of index){
  const row=(await client.query('SELECT snapshot_sha256,data FROM local_hpi.rag_retrieval_datasets WHERE id=$1',[item.id])).rows[0],data=row.data;
  if(snapshotHash(data)!==row.snapshot_sha256)failures.push('snapshot');
  const contexts=new Map((await client.query('SELECT id,package_sha256,data FROM local_hpi.rag_contexts WHERE id=ANY($1::uuid[])',[data.cases.map(c=>c.contextId)])).rows.map(r=>[r.id,r]));
  const reviewIds=data.cases.map(c=>c.review.id).filter(Boolean),reviews=new Map((await client.query('SELECT id,context_id,purpose,data FROM local_hpi.rag_context_reviews WHERE id=ANY($1::uuid[])',[reviewIds])).rows.map(r=>[r.id,r]));
  const partition=new Map();
  for(const entry of data.cases){
   cases++;const context=contexts.get(entry.contextId),group=data.groups.find(g=>g.id===entry.groupId),review=entry.review.id?reviews.get(entry.review.id):null;
   if(!context||entry.packageSha256!==context.package_sha256||snapshotHash(context.data.package)!==context.package_sha256)failures.push('context');
   if(!group||group.split!==entry.split||!group.caseIds.includes(entry.id))failures.push('group');
   if(entry.review.id&&(!review||review.purpose!=='evaluation'||review.context_id!==entry.contextId))failures.push('qa_or_foreign_review');
   for(const token of [...entry.documents.map(d=>'doc:'+d),'ot:'+retrievalOt(entry.report.ot),'query:'+entry.queryHash]){if(partition.has(token)&&partition.get(token)!==entry.split)failures.push('partition_leak');partition.set(token,entry.split);}
   for(const [i,ref] of entry.references.entries()){
    const original=context?.data.package.references[i],annotation=review?.data.entries.find(e=>e.referenceId===ref.id);
    if(!original||original.id!==ref.id||original.text!==ref.text||original.sourceVersion!==ref.sourceVersion||original.modelKey!==ref.modelKey)failures.push('reference');
    if(ref.label!==(annotation?.label||'unreviewed')||ref.note!==(annotation?.note||''))failures.push('annotation');
    if(ref.label!=='unreviewed')labelled++;
   }
  }
  groups+=data.groups.length;
 }
 console.log(JSON.stringify({datasets:index.length,cases,groups,labelledReferences:labelled,failures}));if(failures.length)process.exitCode=1;
}finally{await client.end();}
