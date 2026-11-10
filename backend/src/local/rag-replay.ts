import type {FastifyInstance,FastifyRequest,FastifyReply} from 'fastify';
import {createHash} from 'node:crypto';
import {pool} from './store.js';
import {snapshotHash} from './domain.js';
import {canonicalDatasetJson} from './retrieval-dataset.js';
import {buildRagContext} from './rag-context.js';
import {rankSearchIndex,searchRuntime,validateSearchIndex,validateSearchIndexContext,type SearchIndex,type SearchReplay} from './rag-search-snapshot.js';
import {normalizeCatalog} from './catalog.js';
import {queryTextForReplay} from './rag-query.js';
function fail(message:string,statusCode=409):never{throw Object.assign(Error(message),{statusCode});}
export function registerRagReplay(app:FastifyInstance,admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>){
 const base='/api/local/rag/admin/contexts/:id/replay',schema={params:{type:'object',additionalProperties:false,required:['id'],properties:{id:{type:'string',pattern:'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'}}}};
 async function load(id:string){
  const context=(await pool.query('SELECT id,package_sha256,data FROM local_hpi.rag_contexts WHERE id=$1',[id])).rows[0];if(!context)fail('Contexto no encontrado',404);
  if(snapshotHash(context.data.package)!==context.package_sha256)fail('El contexto no coincide con su huella.');
  const replay=context.data.retrieval?.replay as SearchReplay|undefined,indexRef=context.data.retrieval?.index;
  if(!replay&&!indexRef)return {context,index:null};if(!replay||!indexRef)fail('El vínculo del índice conservado está incompleto.');
  const {sha256,...receipt}=replay;if(snapshotHash(receipt)!==sha256||replay.indexSha256!==indexRef.sha256)fail('La consulta conservada no coincide con su recibo.');
  const stored=(await pool.query('SELECT data FROM local_hpi.rag_retrieval_indexes WHERE sha256=$1',[indexRef.sha256])).rows[0],index=stored?.data as SearchIndex;
  if(!index||snapshotHash(index)!==indexRef.sha256)fail('El índice conservado no coincide con su huella.');validateSearchIndex(index);
  const input=context.data.input,expectedQuery=queryTextForReplay(input,replay.policy);
  validateSearchIndexContext(index,input);
  if(index.eligibility&&snapshotHash(index.selection)!==snapshotHash(context.data.retrieval.eligibility))fail('El resumen de selección previa no coincide con el índice.');
  if(index.members.length!==indexRef.members||snapshotHash(index.profile)!==snapshotHash(context.data.retrieval.profile)||replay.query!==expectedQuery||replay.filters.excludeReportId!==input.reportId||replay.filters.kind!==input.section||replay.filters.componentKey!==normalizeCatalog(input.component)||snapshotHash(replay.filters.origin)!==snapshotHash(input.originExclusion))fail('La consulta conservada no corresponde al alcance del contexto.');
  if(snapshotHash(index.runtime)!==snapshotHash(await searchRuntime(pool)))fail('El motor de búsqueda cambió. Conserva la descarga para verificar con la versión original.');
  const found=await rankSearchIndex(pool,index,replay),rebuilt=buildRagContext(context.data.input,found.results);
  if(snapshotHash(found.results)!==replay.candidatesSha256||found.blockedCandidates!==context.data.retrieval.blockedCandidates||rebuilt.packageSha256!==context.package_sha256||snapshotHash(rebuilt.selection)!==snapshotHash(context.data.selection)||snapshotHash(rebuilt.budget)!==snapshotHash(context.data.budget))fail('La repetición no coincide con la búsqueda guardada. Revisa su política antes de usarla como evidencia.');
  return {context,index};
 }
 app.get(base,{preHandler:admin,schema},async req=>{const {context,index}=await load((req.params as any).id);return index?{status:'verified',indexSha256:context.data.retrieval.index.sha256,receiptSha256:context.data.retrieval.replay.sha256,members:index.members.length,references:context.data.package.references.length,runtime:index.runtime,...(context.data.retrieval.replay.segments?{segments:context.data.retrieval.replay.segments.length,queryTokens:context.data.retrieval.replay.segments.reduce((n:number,s:any)=>n+s.tokens,0)}:{})}:{status:'unavailable',reason:'legacy_context'};});
 app.get(base+'/export',{preHandler:admin,schema},async(req,reply)=>{
  const {context,index}=await load((req.params as any).id);if(!index)fail('Esta consulta anterior no conserva el índice. No se puede reconstruir con las fuentes actuales.');
  const body=canonicalDatasetJson({schemaVersion:1,authority:'untrusted_historical_data',scope:'eligible_candidates_not_entire_corpus',contextId:context.id,packageSha256:context.package_sha256,indexSha256:context.data.retrieval.index.sha256,index,context:context.data})+'\n';
  return reply.header('Cache-Control','no-store').header('X-Content-SHA256',createHash('sha256').update(body).digest('hex')).header('Content-Disposition',`attachment; filename="rag-busqueda-${context.id}-${context.data.retrieval.index.sha256.slice(0,12)}.json"`).type('application/json; charset=utf-8').send(body);
 });
}
