// SELECT-only validation of frozen action profiles. No corpus reads or model calls.
import pg from 'pg';
import {snapshotHash} from './dist/local/domain.js';
import {buildRagContext} from './dist/local/rag-context.js';
const db=new pg.Client({connectionString:process.env.DATABASE_URL});await db.connect();
try{
 const rows=(await db.query("SELECT id,package_sha256,data FROM local_hpi.rag_contexts WHERE data#>'{input,workIntent}' IS NOT NULL ORDER BY id")).rows;
 const profiles=new Set(),failures=[];let abstentions=0,references=0;
 for(const row of rows){try{
  const {input,package:packet,intent,retrieval,budget}=row.data,rebuilt=buildRagContext(input,packet.references);
  if(packet.policy!=='section-context-work-v4'||input.section!=='trabajo'||!input.workBase||snapshotHash(packet)!==row.package_sha256||row.data.packageSha256!==row.package_sha256||rebuilt.packageSha256!==row.package_sha256||snapshotHash(intent)!==snapshotHash(rebuilt.intent)||snapshotHash(budget)!==snapshotHash(rebuilt.budget))throw Error('profile_or_packet');
  profiles.add(snapshotHash(input.workIntent));references+=packet.references.length;
  if(intent.status!=='matched'){
   abstentions++;if(packet.references.length||retrieval?.mode!=='abstain'||retrieval.reason!==intent.status||retrieval.index||retrieval.replay||snapshotHash(row.data.selection)!==snapshotHash(rebuilt.selection))throw Error('abstention');
  }else if(!retrieval?.index||!retrieval?.replay)throw Error('missing_replay');
 }catch(error){failures.push({contextId:row.id,reason:error.message});}}
 console.log(JSON.stringify({contexts:rows.length,profiles:profiles.size,abstentions,references,failures}));if(failures.length)process.exitCode=1;
}finally{await db.end();}
