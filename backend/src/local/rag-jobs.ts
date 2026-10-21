import {randomUUID} from 'node:crypto';
import {pool,transaction} from './store.js';
import {gatherSources,storeSource} from './rag-data.js';
import {LocalEmbeddings,validateVector,type EmbeddingClient,type EmbeddingProfile} from './rag-embeddings.js';

export async function enqueueRagJob(kind:'sync'|'index'|'pipeline'){
 try{return (await pool.query('INSERT INTO local_hpi.rag_jobs(kind) VALUES($1) RETURNING *',[kind])).rows[0];}
 catch(e:any){if(e.code==='23505')throw Object.assign(Error('Ya hay un trabajo de ese tipo en cola o en ejecución'),{statusCode:409});throw e;}
}
export async function registerRagModel(profile:EmbeddingProfile){
 if(!profile.key||!profile.model||!profile.revision||profile.dimensions!==384||profile.normalize!==true||profile.pooling!=='mean')throw Error('Perfil de embeddings no compatible');
 await pool.query('INSERT INTO local_hpi.rag_models(key,profile,dimensions) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[profile.key,profile,profile.dimensions]);
 const saved=(await pool.query('SELECT profile FROM local_hpi.rag_models WHERE key=$1',[profile.key])).rows[0];if(JSON.stringify(Object.entries(saved.profile).sort())!==JSON.stringify(Object.entries(profile).sort()))throw Error('La identidad del modelo cambió sin una versión nueva');
}
class Cancelled extends Error{}
export async function processNextRagJob(client:EmbeddingClient=new LocalEmbeddings(),importsDir=process.env.RAG_IMPORTS_DIR||'/rag-imports',jobId?:string){
 const token=randomUUID();
 const job=await transaction(async c=>{
  await c.query("UPDATE local_hpi.rag_jobs SET status=CASE WHEN cancel_requested THEN 'cancelled' ELSE 'queued' END,stage='Recuperado tras interrupción',claim_token=NULL,lease_until=NULL,updated_at=now() WHERE status='running' AND lease_until<now()");
  const next=(await c.query("SELECT * FROM local_hpi.rag_jobs WHERE status='queued' AND ($1::uuid IS NULL OR id=$1) ORDER BY created_at,id LIMIT 1 FOR UPDATE SKIP LOCKED",[jobId||null])).rows[0];if(!next)return null;
  return (await c.query("UPDATE local_hpi.rag_jobs SET status='running',stage='Preparando',claim_token=$2,lease_until=now()+interval '90 seconds',started_at=now(),updated_at=now(),error='' WHERE id=$1 RETURNING *",[next.id,token])).rows[0];
 });if(!job)return false;
 const heartbeat=setInterval(()=>{void pool.query("UPDATE local_hpi.rag_jobs SET lease_until=now()+interval '90 seconds' WHERE id=$1 AND claim_token=$2 AND status='running'",[job.id,token]).catch(()=>{});},15000);
 const checkpoint=async()=>{const row=(await pool.query('SELECT status,cancel_requested,claim_token FROM local_hpi.rag_jobs WHERE id=$1',[job.id])).rows[0];if(row?.status!=='running'||row.cancel_requested||row.claim_token!==token)throw new Cancelled();};
 const progress=async(stage:string,processed:number,total:number,reused=0)=>{await checkpoint();await pool.query('UPDATE local_hpi.rag_jobs SET stage=$3,processed=$4,total=$5,reused=$6,updated_at=now() WHERE id=$1 AND claim_token=$2',[job.id,token,stage,processed,total,reused]);};
 try{
  if(job.kind!=='index'){
   const connection=await pool.connect();let inputs;try{inputs=await gatherSources(connection,importsDir);}finally{connection.release();}
   let changed=0;for(const [i,input] of inputs.entries()){await progress('Sincronizando y segmentando',i,inputs.length);const result=await transaction(c=>storeSource(c,input));if(result.changed)changed++;}
   await pool.query("UPDATE local_hpi.rag_sources SET enabled=false,review_note='Origen ausente en la última sincronización',revision=revision+1,updated_at=now() WHERE kind<>'manual' AND enabled AND NOT(origin_key=ANY($1::text[]))",[inputs.map(input=>input.originKey)]);
   await pool.query('UPDATE local_hpi.rag_jobs SET details=$2 WHERE id=$1 AND claim_token=$3',[job.id,{sources:inputs.length,changed},token]);await progress('Fuentes sincronizadas',inputs.length,inputs.length);
  }
  if(job.kind!=='sync'){
   const status=await client.status();if(!status.ready)throw Error('El modelo local todavía no está listo. Reintenta cuando esté disponible.');await registerRagModel(status.profile);
   const rows=(await pool.query(`SELECT c.* FROM local_hpi.rag_chunks c JOIN local_hpi.rag_sources s ON s.id=c.source_id AND s.content_sha256=c.source_version LEFT JOIN local_hpi.rag_embeddings e ON e.chunk_id=c.id AND e.model_key=$1 AND e.text_sha256=c.embedding_sha256 WHERE s.validation_status='valid' AND e.chunk_id IS NULL ORDER BY c.source_id,c.chunk_key`,[status.profile.key])).rows;
   let processed=0,reused=0;await progress('Vectorizando',0,rows.length);
   for(const chunk of rows){
    await checkpoint();const cached=(await pool.query('SELECT embedding::text AS vector FROM local_hpi.rag_embeddings WHERE model_key=$1 AND text_sha256=$2 LIMIT 1',[status.profile.key,chunk.embedding_sha256])).rows[0];
    let vector:number[];if(cached){vector=JSON.parse(cached.vector);reused++;}else{const output=await client.embed([chunk.embedding_text],'passage');if(output.profile.key!==status.profile.key)throw Error('El perfil del modelo cambió durante el trabajo');vector=output.vectors[0];}
    validateVector(vector,status.profile.dimensions);
    await transaction(async c=>{const lock=(await c.query('SELECT cancel_requested,claim_token,status FROM local_hpi.rag_jobs WHERE id=$1 FOR UPDATE',[job.id])).rows[0];if(lock.cancel_requested||lock.claim_token!==token||lock.status!=='running')throw new Cancelled();
     await c.query('INSERT INTO local_hpi.rag_embeddings(chunk_id,model_key,text_sha256,dimensions,embedding) VALUES($1,$2,$3,$4,$5::vector) ON CONFLICT(chunk_id,model_key) DO UPDATE SET text_sha256=EXCLUDED.text_sha256,dimensions=EXCLUDED.dimensions,embedding=EXCLUDED.embedding,created_at=now()',[chunk.id,status.profile.key,chunk.embedding_sha256,status.profile.dimensions,JSON.stringify(vector)]);
    });processed++;await progress('Vectorizando',processed,rows.length,reused);
   }
  }
  await checkpoint();await pool.query("UPDATE local_hpi.rag_jobs SET status='completed',stage='Completado',finished_at=now(),updated_at=now(),lease_until=NULL WHERE id=$1 AND claim_token=$2",[job.id,token]);
 }catch(e){await pool.query('UPDATE local_hpi.rag_jobs SET status=$3,stage=$4,error=$5,finished_at=now(),updated_at=now(),lease_until=NULL WHERE id=$1 AND claim_token=$2',[job.id,token,e instanceof Cancelled?'cancelled':'failed',e instanceof Cancelled?'Cancelado':'Error',(e instanceof Cancelled?'':(e as Error).message).slice(0,500)]);
 }finally{clearInterval(heartbeat);}return true;
}
