import type {FastifyInstance,FastifyReply,FastifyRequest} from 'fastify';
import type {PoolClient} from 'pg';
import {pool,transaction} from './store.js';
import {corpusSourceInput,storeSource} from './rag-data.js';
import {activePieceScope} from './rag-piece-scope-config.js';
import {snapshotHash} from './domain.js';
const fail=(message:string,statusCode=409):never=>{throw Object.assign(Error(message),{statusCode});};
const params={type:'object',required:['id'],additionalProperties:false,properties:{id:{type:'string',pattern:'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'}}};
export async function sourceRebuildPreview(c:Pick<PoolClient,'query'>,id:string,lock=false){
 const current=(await c.query('SELECT * FROM local_hpi.rag_sources WHERE id=$1'+(lock?' FOR UPDATE':''),[id])).rows[0];if(!current)fail('Fuente no encontrada.',404);
 if(current.kind!=='corpus'||!/^corpus:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(current.origin_key))fail('Sólo se reconstruyen fuentes de informes históricos.',400);
 const source=(await c.query('SELECT id,filename,sha256 FROM local_hpi.sources WHERE id=$1',[current.origin_key.slice(7)])).rows[0];if(!source)fail('El documento original no está disponible.');if(source.sha256!==current.original_sha256)fail('El documento de origen cambió. Revisa la importación.');
 const chunks=(await c.query('SELECT id,source_id,page,payload FROM local_hpi.corpus_chunks WHERE source_id=$1 ORDER BY source_id,page,id',[source.id])).rows,pages=(await c.query('SELECT source_id,page,text FROM local_hpi.source_pages WHERE source_id=$1 ORDER BY source_id,page',[source.id])).rows;
 const scope=await activePieceScope(c),input=corpusSourceInput(source,chunks,pages,scope),hash=snapshotHash({input,revision:current.revision});
 const previous=(await c.query('SELECT manifest FROM local_hpi.rag_source_versions WHERE source_id=$1 AND content_sha256=$2',[id,current.content_sha256])).rows[0]?.manifest;
 if(!previous)fail('La versión anterior no está disponible.');
 const manifest={pipelineVersion:1,title:input.title,kind:input.kind,valid:input.valid,issue:input.issue||'',originalSha256:input.sha256,chunks:input.chunks};
 const comparison=input.chunks.map(chunk=>({text:chunk.text,kind:chunk.kind,before:[...new Set((previous.chunks||[]).filter((old:any)=>old.kind===chunk.kind&&old.text===chunk.text).map((old:any)=>old.component||''))],after:chunk.component||'',pages:chunk.reference.pages}));
 return {input,preview:{id,title:input.title,revision:current.revision,previewSha256:hash,changed:snapshotHash(manifest)!==current.content_sha256,total:input.chunks.length,assigned:input.chunks.filter(ch=>ch.component).length,unknown:input.chunks.filter(ch=>!ch.component).length,comparison}};
}
export function registerSourceRebuild(app:FastifyInstance,admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>){
 const base='/api/local/rag/admin/sources/:id';
 app.get(base+'/rebuild-preview',{preHandler:admin,schema:{params}},async req=>(await sourceRebuildPreview(pool,(req.params as any).id)).preview);
 app.post(base+'/rebuild',{preHandler:admin,preValidation:async req=>{const b=req.body as any;if(!b||Object.keys(b).some(k=>!['expectedRevision','previewSha256'].includes(k)))fail('Envía la revisión y comparación de la fuente.',400);},schema:{params,body:{type:'object',required:['expectedRevision','previewSha256'],additionalProperties:false,properties:{expectedRevision:{type:'integer',minimum:1},previewSha256:{type:'string',pattern:'^[a-f0-9]{64}$'}}}}},async req=>transaction(async c=>{
  await c.query('LOCK TABLE local_hpi.rag_piece_scope_configs IN SHARE MODE');
  const b=req.body as any,value=await sourceRebuildPreview(c,(req.params as any).id,true);if(value.preview.revision!==b.expectedRevision||value.preview.previewSha256!==b.previewSha256)fail('La fuente o el vocabulario cambió. Abre de nuevo la comparación.');
  const result=await storeSource(c,value.input);if(result.changed)await c.query('INSERT INTO local_hpi.rag_admin_audit(action,entity_id,data) VALUES($1,$2,$3)',['reconstruir_fuente',result.id,{previewSha256:b.previewSha256,assigned:value.preview.assigned,unknown:value.preview.unknown}]);
  return {...result,revision:(await c.query('SELECT revision FROM local_hpi.rag_sources WHERE id=$1',[result.id])).rows[0].revision};
 }));
}
