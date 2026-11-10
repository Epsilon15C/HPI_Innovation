import {registerSourceRebuild} from './rag-source-rebuild.js';
import type {PoolClient} from 'pg';
import {activeWorkIntent,requireActiveWorkIntent,registerWorkIntentConfig} from './rag-work-intent-config.js';
import {activeRegionScope,requireActiveRegionScope,registerRegionScopeConfig} from './rag-region-scope-config.js';
import type {FastifyInstance,FastifyReply,FastifyRequest} from 'fastify';
import {createHash,randomUUID,timingSafeEqual} from 'node:crypto';
import {pool,transaction} from './store.js';
import {LocalEmbeddings,type EmbeddingClient,validateVector} from './rag-embeddings.js';
import {enqueueRagJob,registerRagModel} from './rag-jobs.js';
import {normalizeCatalog} from './catalog.js';
import {storeSource,textHash,type SourceInput} from './rag-data.js';
import {assessTextSafety,textGuardPolicy} from './text-safety.js';
import {snapshotHash} from './domain.js';
import {reportListBase,buildRagContext,contextScopeAllows,type ContextInput} from './rag-context.js';
import {registerDecisionEvaluations} from './decision-evaluations.js';
import type {DecisionSettings} from './decision-providers.js';
import {resolveRagOrigin,ragOriginFilter,requireCurrentRagOrigin} from './rag-origin.js';
import {registerRagRetrievalTrials,type RetrievalSnapshot} from './rag-retrieval-trials.js';
import {registerRagProposals} from './rag-proposals.js';
import {registerRagContextReviews} from './rag-context-reviews.js';
import {registerRetrievalDatasets} from './retrieval-datasets.js';
import {captureSearchIndex,searchReplayRequest,rankSearchIndex,bindSearchReplay,persistSearchIndex} from './rag-search-snapshot.js';
import {candidateScopeFromInput,type CandidateScope} from './rag-candidate-scope.js';
import {activePieceScope,requireActivePieceScope,registerPieceScopeConfig} from './rag-piece-scope-config.js';
import {registerRagReplay} from './rag-replay.js';
import {registerCorpusCoverage} from './rag-corpus-coverage.js';
import {registerOriginLinks} from './report-origin-link.js';
import {sectionQueryText,validateQueryEncoding} from './rag-query.js';
export type RagOptions={adminKey?:string;embeddingClient?:EmbeddingClient;decisionSettings?:DecisionSettings;decisionTransport?:typeof fetch;generationSettings?:DecisionSettings;generationTransport?:typeof fetch};
const kinds=['comentario','recomendacion','conclusion','trabajo','hallazgo','referencia'];
const uuid={type:'string',pattern:'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'};
const idParams={type:'object',required:['id'],additionalProperties:false,properties:{id:uuid}};
const reject=(text:string,statusCode=400):never=>{throw Object.assign(Error(text),{statusCode});};
const manualProperties={title:{type:'string',minLength:3,maxLength:200},text:{type:'string',minLength:10,maxLength:8000},kind:{enum:kinds},component:{type:'string',maxLength:200},reference:{type:'string',minLength:3,maxLength:1000}};
const sourceColumns=`s.*,(SELECT count(*)::integer FROM local_hpi.rag_chunks c WHERE c.source_id=s.id AND c.source_version=s.content_sha256) AS chunks,(SELECT count(DISTINCT c.id)::integer FROM local_hpi.rag_chunks c JOIN local_hpi.rag_embeddings e ON e.chunk_id=c.id AND e.text_sha256=c.embedding_sha256 WHERE c.source_id=s.id AND c.source_version=s.content_sha256) AS indexed`;
export function registerRag(app:FastifyInstance,options:RagOptions={}){
 const secret=options.adminKey??process.env.HPI_RAG_ADMIN_KEY??'',client=options.embeddingClient||new LocalEmbeddings(),failures=new Map<string,{count:number;until:number}>();
 const admin=async(req:FastifyRequest,reply:FastifyReply)=>{
  if(!secret)return reply.code(503).send({error:'Configura la clave de administración local con setup-rag.ps1'});
  const now=Date.now(),bucket=failures.get(req.ip);if(bucket&&bucket.until>now&&bucket.count>=8)return reply.code(429).send({error:'Demasiados intentos. Espera un minuto.'});
  const given=req.headers.authorization?.replace(/^Bearer /,'')||'',valid=given.length<=200&&timingSafeEqual(createHash('sha256').update(secret).digest(),createHash('sha256').update(given).digest());
  if(!valid){failures.set(req.ip,{count:bucket&&bucket.until>now?bucket.count+1:1,until:now+60000});return reply.code(401).send({error:'Clave de administración incorrecta'});}failures.delete(req.ip);
 };
 const audit=async(action:string,entityId:string,data:unknown={})=>pool.query('INSERT INTO local_hpi.rag_admin_audit(action,entity_id,data) VALUES($1,$2,$3)',[action,entityId,data]);
 registerDecisionEvaluations(app,{admin,client,settings:options.decisionSettings,fetcher:options.decisionTransport});
 registerRagProposals(app,{client,settings:options.generationSettings,fetcher:options.generationTransport});
 registerRagContextReviews(app,admin);
 registerRetrievalDatasets(app,admin);
 registerRagReplay(app,admin);registerSourceRebuild(app,admin);registerCorpusCoverage(app,admin);registerOriginLinks(app,admin);registerPieceScopeConfig(app,admin);registerWorkIntentConfig(app,admin);registerRegionScopeConfig(app,admin);
 const summary=async()=>{
  let model:unknown;try{model=await client.status();}catch{model={ready:false,error:'No se pudo conectar con el modelo local'};}
  const counts=(await pool.query(`SELECT (SELECT count(*)::integer FROM local_hpi.rag_sources) AS sources,(SELECT count(*)::integer FROM local_hpi.rag_sources WHERE enabled) AS enabled,(SELECT count(*)::integer FROM local_hpi.rag_sources WHERE validation_status='quarantine') AS quarantine,(SELECT count(*)::integer FROM local_hpi.rag_chunks c JOIN local_hpi.rag_sources s ON s.id=c.source_id AND s.content_sha256=c.source_version) AS chunks,(SELECT count(*)::integer FROM local_hpi.rag_embeddings e JOIN local_hpi.rag_chunks c ON c.id=e.chunk_id AND c.embedding_sha256=e.text_sha256 JOIN local_hpi.rag_sources s ON s.id=c.source_id AND s.content_sha256=c.source_version) AS vectors`)).rows[0];return {counts,model};
 };
 app.get('/api/local/rag/admin/summary',{preHandler:admin},summary);
 app.get('/api/local/rag/admin/sources',{preHandler:admin},async()=> (await pool.query(`SELECT ${sourceColumns} FROM local_hpi.rag_sources s ORDER BY kind,title,id`)).rows);
 app.get('/api/local/rag/admin/sources/:id',{preHandler:admin,schema:{params:idParams}},async req=>{const row=(await pool.query('SELECT v.manifest FROM local_hpi.rag_sources s JOIN local_hpi.rag_source_versions v ON v.source_id=s.id AND v.content_sha256=s.content_sha256 WHERE s.id=$1',[(req.params as any).id])).rows[0];if(!row)reject('Fuente no encontrada',404);return row.manifest;});
 app.get('/api/local/rag/admin/sources/:id/chunks',{preHandler:admin,schema:{params:idParams,querystring:{type:'object',additionalProperties:false,properties:{limit:{type:'integer',minimum:1,maximum:100,default:25},offset:{type:'integer',minimum:0,maximum:100000,default:0}}}}},async req=>{const {limit,offset}=req.query as any;return (await pool.query('SELECT c.id,c.source_version,c.kind,c.component,c.text,c.reference,c.embedding_sha256,(SELECT count(*)::integer FROM local_hpi.rag_embeddings e WHERE e.chunk_id=c.id AND e.text_sha256=c.embedding_sha256) AS vectors FROM local_hpi.rag_chunks c JOIN local_hpi.rag_sources s ON s.id=c.source_id AND s.content_sha256=c.source_version WHERE s.id=$1 ORDER BY c.chunk_key LIMIT $2 OFFSET $3',[(req.params as any).id,limit,offset])).rows;});
 app.put('/api/local/rag/admin/sources/:id',{preHandler:admin,schema:{params:idParams,body:{type:'object',additionalProperties:false,required:['expectedRevision','enabled','note'],properties:{expectedRevision:{type:'integer',minimum:1},enabled:{type:'boolean'},note:{type:'string',minLength:3,maxLength:1000}}}}},async req=>{
  const b=req.body as any;if(!b.note.trim())reject('Indica el motivo de la selección');const id=(req.params as any).id;
  const row=await transaction(async c=>{const old=(await c.query('SELECT * FROM local_hpi.rag_sources WHERE id=$1 FOR UPDATE',[id])).rows[0];if(!old)reject('Fuente no encontrada',404);if(old.revision!==b.expectedRevision)reject('La fuente cambió. Actualiza el panel.',409);if(b.enabled&&old.validation_status!=='valid')reject('Corrige el archivo de origen antes de habilitar esta fuente.',409);return (await c.query('UPDATE local_hpi.rag_sources SET enabled=$2,review_note=$3,revision=revision+1,updated_at=now() WHERE id=$1 RETURNING *',[id,b.enabled,b.note.trim()])).rows[0];});await audit('seleccionar_fuente',id,{enabled:b.enabled,note:b.note.trim()});return row;
 });
 const manualInput=(id:string,b:any):SourceInput=>({originKey:'manual:'+id,title:b.title.trim(),kind:'manual',sha256:textHash(JSON.stringify([b.title.trim(),b.text,b.kind,b.component||'',b.reference.trim()])),valid:true,enabled:false,chunks:[{key:'text',kind:b.kind,text:b.text,component:b.component||'',reference:{type:'ejemplo_manual',declaredReference:b.reference.trim(),jsonPointer:'/text',reviewStatus:'pendiente_revision'}}]});
 app.post('/api/local/rag/admin/examples',{preHandler:admin,schema:{body:{type:'object',additionalProperties:false,required:['title','text','kind','reference'],properties:manualProperties}}},async req=>{const id=randomUUID(),b=req.body as any;if(!b.text.trim()||!b.title.trim()||!b.reference.trim())reject('Completa título, texto y referencia');const row=await transaction(c=>storeSource(c,manualInput(id,b)));await audit('agregar_ejemplo',row.id);return row;});
 app.put('/api/local/rag/admin/examples/:id',{preHandler:admin,schema:{params:idParams,body:{type:'object',additionalProperties:false,required:['title','text','kind','reference','expectedRevision'],properties:{...manualProperties,expectedRevision:{type:'integer',minimum:1}}}}},async req=>{
  const id=(req.params as any).id,b=req.body as any;if(!b.text.trim()||!b.title.trim()||!b.reference.trim())reject('Completa título, texto y referencia');return transaction(async c=>{const old=(await c.query('SELECT * FROM local_hpi.rag_sources WHERE id=$1 FOR UPDATE',[id])).rows[0];if(old?.kind!=='manual')reject('Sólo puedes editar aquí los ejemplos manuales',400);if(old.revision!==b.expectedRevision)reject('El ejemplo cambió. Actualiza el panel.',409);const input=manualInput(old.origin_key.slice(7),b);return storeSource(c,input);});
 });
 app.get('/api/local/rag/admin/jobs',{preHandler:admin},async()=> (await pool.query('SELECT * FROM local_hpi.rag_jobs ORDER BY created_at DESC,id LIMIT 50')).rows);
 app.post('/api/local/rag/admin/jobs',{preHandler:admin,schema:{body:{type:'object',additionalProperties:false,required:['kind'],properties:{kind:{enum:['sync','index','pipeline']}}}}},async req=>{const job=await enqueueRagJob((req.body as any).kind);await audit('iniciar_trabajo',job.id,{kind:job.kind});return job;});
 app.post('/api/local/rag/admin/jobs/:id/cancel',{preHandler:admin,schema:{params:idParams}},async req=>{const id=(req.params as any).id;const row=(await pool.query("UPDATE local_hpi.rag_jobs SET cancel_requested=true,status=CASE WHEN status='queued' THEN 'cancelled' ELSE status END,stage=CASE WHEN status='queued' THEN 'Cancelado' ELSE 'Cancelación solicitada' END,updated_at=now() WHERE id=$1 AND status IN ('queued','running') RETURNING *",[id])).rows[0];if(!row)reject('El trabajo ya terminó o no existe',409);await audit('cancelar_trabajo',id);return row;});
 app.post('/api/local/rag/admin/jobs/:id/retry',{preHandler:admin,schema:{params:idParams}},async req=>{const old=(await pool.query('SELECT kind,status FROM local_hpi.rag_jobs WHERE id=$1',[(req.params as any).id])).rows[0];if(!old||!['failed','cancelled'].includes(old.status))reject('Sólo puedes reintentar trabajos con error o cancelados',409);const next=await enqueueRagJob(old.kind);await audit('reintentar_trabajo',next.id,{previous:(req.params as any).id});return next;});
 const searchSchema={body:{type:'object',additionalProperties:false,required:['query'],properties:{query:{type:'string',minLength:2,maxLength:1000},kind:{enum:kinds},component:{type:'string',maxLength:200},sourceId:uuid,excludeReportId:{type:'string',maxLength:100},limit:{type:'integer',minimum:1,maximum:8,default:5},minScore:{type:'number',minimum:0,maximum:1,default:0.75},includeDisabled:{type:'boolean',default:false}}}};
 const search=async(b:any,isAdmin:boolean,candidateLimit?:number,conserve=false,eligibility?:CandidateScope)=>{
  if(assessTextSafety(b.query,b.component||'').status==='review')reject('El texto contiene posibles instrucciones y requiere revisión antes de buscar.',422);
  if(b.includeDisabled&&!isAdmin)reject('Las fuentes excluidas sólo se consultan en administración',403);if(!b.query.trim())reject('Escribe qué necesitas buscar');
  if(!b.originExclusion&&b.excludeReportId)b={...b,originExclusion:await resolveRagOrigin(pool,b.excludeReportId)};
  const status=await client.status().catch(()=>null);if(!status?.ready)return reject('El modelo local aún no está disponible',503);await registerRagModel(status.profile);
  if(conserve&&!client.embedQuery&&b.query.length>1000)reject('Este cliente no admite consultas completas por tokens. Actualiza el vectorizador local antes de buscar texto largo.',503);
  const encoding=conserve&&client.embedQuery?await client.embedQuery(b.query):undefined;if(encoding)validateQueryEncoding(b.query,encoding,status.profile);
  const output=encoding?{profile:encoding.profile,vectors:[encoding.segments[0].vector]}:await client.embed([b.query],'query');if(output.profile.key!==status.profile.key)reject('El modelo cambió. Repite la búsqueda.',409);validateVector(output.vectors[0],status.profile.dimensions);
  if(conserve){const index=await captureSearchIndex(pool,b,isAdmin,status.profile,eligibility),request=searchReplayRequest(index,b,output.vectors[0],candidateLimit,encoding),found=await rankSearchIndex(pool,index,request);return {mode:'extractivo_local',retrieval:'cosine_lexical',profile:status.profile,safety:{policy:textGuardPolicy,blockedCandidates:found.blockedCandidates},results:found.results,frozenIndex:index,replay:bindSearchReplay(request,found.results)};}
  const lexicalQuery=(b.query.match(/[\p{L}\p{N}]+/gu)||[]).filter((word:string)=>word.length>2).slice(0,80).join(' OR ');
  const results=(await pool.query(`SELECT c.id,c.kind,c.component,c.text,c.reference,c.source_id AS "sourceId",c.source_version AS "sourceVersion",s.title AS "sourceTitle",s.kind AS "sourceType",s.original_sha256 AS "sourceSha256",s.review_note AS "reviewNote",s.enabled,(1-(e.embedding <=> $1::vector)) AS score,e.model_key AS "modelKey" FROM local_hpi.rag_chunks c JOIN local_hpi.rag_sources s ON s.id=c.source_id AND s.content_sha256=c.source_version JOIN local_hpi.rag_embeddings e ON e.chunk_id=c.id AND e.text_sha256=c.embedding_sha256 AND e.model_key=$2 WHERE s.validation_status='valid' AND ($3::boolean OR s.enabled) AND ($4::text IS NULL OR c.kind=$4) AND ($5::text IS NULL OR c.component_key='' OR c.component_key=$5) AND ($6::text IS NULL OR c.report_id IS DISTINCT FROM $6) AND ($7::uuid IS NULL OR s.id=$7) AND ${ragOriginFilter('$11')} AND (1-(e.embedding <=> $1::vector))>=$8 ORDER BY ((1-(e.embedding <=> $1::vector))+0.15*ts_rank_cd(to_tsvector('spanish',c.text),websearch_to_tsquery('spanish',$10),32)) DESC,e.embedding <=> $1::vector,c.id LIMIT $9`,[JSON.stringify(output.vectors[0]),status.profile.key,isAdmin&&b.includeDisabled,b.kind||null,b.component?normalizeCatalog(b.component):null,b.excludeReportId||null,b.sourceId||null,b.minScore,Math.min(32,b.limit*4),lexicalQuery,(b.originExclusion?.documents||[]).map((d:any)=>d.sha256)])).rows;
  return {mode:'extractivo_local',retrieval:'cosine_lexical',profile:status.profile,safety:{policy:textGuardPolicy,blockedCandidates:results.filter(row=>assessTextSafety(row.text,row.component||'',row.sourceTitle).status==='review').length},results:results.filter(row=>assessTextSafety(row.text,row.component||'',row.sourceTitle).status==='clear').slice(0,candidateLimit||b.limit).map(row=>({...row,citation:`rag:${row.sourceId}:${row.sourceVersion}:${row.id}`,reviewStatus:'pendiente_revision'}))};
 };
 const prepareContext=async(request:ContextInput,evaluation?:RetrievalSnapshot)=>{
  buildRagContext(request,[]);
  if(request.observation.trim().length<2&&!(['conclusion','trabajo'].includes(request.section)&&reportListBase(request)&&reportListBase(request)!.recommendation.trim().length>=2))reject('Escribe una observación o recomendación para buscar.');
  const input={...request,pieceScope:await activePieceScope(),regionScope:await activeRegionScope(),...(request.section==='trabajo'&&request.workBase?{workIntent:await activeWorkIntent()}:{}),originExclusion:await resolveRagOrigin(pool,request.reportId,request.documentSourceId)};
  const prepared=buildRagContext(input,[]);
  const store=async(c:PoolClient,data:any)=>{const row=(await c.query('INSERT INTO local_hpi.rag_contexts(report_id,component_id,policy,package_sha256,data) VALUES($1,$2,$3,$4,$5) RETURNING id,created_at',[input.reportId,input.componentId,data.package.policy,data.packageSha256,data])).rows[0];return {id:row.id,createdAt:row.created_at.toISOString(),...data};};
  if(prepared.intent&&prepared.intent.status!=='matched')return transaction(c=>store(c,{...prepared,retrieval:{mode:'abstain',method:'work-intent-v1',reason:prepared.intent!.status},...(evaluation?{evaluation}:{})}));
  const found=await search({query:sectionQueryText(input),component:input.component,kind:input.section,excludeReportId:input.reportId,originExclusion:input.originExclusion,limit:8,minScore:0.75},false,32,true,candidateScopeFromInput(input));
  return transaction(async c=>{if(!found.frozenIndex||!found.replay)return reject('No se confirmó la captura de la búsqueda.',409);const index=await persistSearchIndex(c,found.frozenIndex);
   const data={...buildRagContext(input,found.results),retrieval:{mode:found.mode,method:found.retrieval,profile:found.profile,blockedCandidates:found.safety.blockedCandidates,index,replay:found.replay,...(found.frozenIndex.selection?{eligibility:found.frozenIndex.selection}:{})},...(evaluation?{evaluation}:{})};
   return store(c,data);});
 };
 registerRagRetrievalTrials(app,{admin,prepare:prepareContext});
 app.post('/api/local/rag/search',{schema:searchSchema},req=>search(req.body,false));
 const shortId={type:'string',minLength:1,maxLength:100,pattern:'^[a-zA-Z0-9_-]+$'};
 app.post('/api/local/rag/context',{preValidation:async req=>{
  // Fastify otherwise strips additional properties before the handler.
  const body=req.body;if(body&&typeof body==='object'&&Object.keys(body).some(key=>!['reportId','componentId','component','observation','currentText','section','conclusionBase','workBase','excludeComponents','documentSourceId'].includes(key)))reject('Envía sólo los datos de la sección seleccionada');
  const scope=(body as any)?.excludeComponents;if(scope!==undefined&&(!Array.isArray(scope)||scope.some((v:unknown)=>typeof v!=='string')))reject('Envía sólo nombres de piezas en el alcance');
  for(const base of [(body as any)?.conclusionBase,(body as any)?.workBase])if(base&&(!Array.isArray(base.items)||base.items.some((v:unknown)=>typeof v!=='string')||typeof base.recommendation!=='string'||Object.keys(base).some(k=>!['items','recommendation'].includes(k))))reject('Envía sólo la lista y recomendación de la base de la lista');
 },schema:{body:{type:'object',additionalProperties:false,required:['reportId','componentId','component','observation','currentText','section'],properties:{documentSourceId:uuid,excludeComponents:{type:'array',maxItems:100,items:{type:'string',minLength:1,maxLength:200}},reportId:shortId,componentId:shortId,component:{type:'string',minLength:1,maxLength:200},observation:{type:'string',maxLength:2000},conclusionBase:{type:'object',additionalProperties:false,required:['items','recommendation'],properties:{items:{type:'array',maxItems:100,items:{type:'string',maxLength:4000}},recommendation:{type:'string',maxLength:2000}}},workBase:{type:'object',additionalProperties:false,required:['items','recommendation'],properties:{items:{type:'array',maxItems:100,items:{type:'string',maxLength:4000}},recommendation:{type:'string',maxLength:2000}}},currentText:{type:'string',maxLength:2000},section:{enum:['comentario','recomendacion','conclusion','trabajo']}}}}},async req=>{
  return prepareContext(req.body as ContextInput);
 });
 app.get('/api/local/rag/context/:id',{schema:{params:idParams}},async req=>{
  const row=(await pool.query('SELECT id,created_at,data FROM local_hpi.rag_contexts WHERE id=$1',[(req.params as any).id])).rows[0];
  if(!row)reject('Contexto no encontrado',404);return {id:row.id,createdAt:row.created_at.toISOString(),...row.data};
 });
 app.post('/api/local/rag/resolve',{schema:{body:{type:'object',additionalProperties:false,required:['id','sourceVersion','modelKey'],properties:{id:uuid,sourceVersion:{type:'string',pattern:'^[a-f0-9]{64}$'},modelKey:{type:'string',maxLength:100},contextId:uuid}}}},async req=>{
  const b=req.body as any,context=b.contextId?(await pool.query('SELECT data,package_sha256 FROM local_hpi.rag_contexts WHERE id=$1',[b.contextId])).rows[0]:null;
  if(b.contextId&&!context)reject('Contexto no encontrado',404);
  const reference=context?.data.package.references.find((r:any)=>r.id===b.id&&r.sourceVersion===b.sourceVersion&&r.modelKey===b.modelKey);
  if(context&&(!reference||snapshotHash(context.data.package)!==context.package_sha256))reject('La referencia no pertenece a esta consulta. Busca de nuevo.',409);
  if(context){await requireActivePieceScope(context.data.input);await requireActiveWorkIntent(context.data.input);await requireActiveRegionScope(context.data.input);await requireCurrentRagOrigin(context.data.input);}
  const status=await client.status();if(!status.ready||status.profile.key!==b.modelKey)reject('El modelo cambió. Repite la búsqueda.',409);
  const hashes=(context?.data.input.originExclusion?.documents||[]).map((d:any)=>d.sha256);
  const row=(await pool.query(`SELECT c.id,c.kind,c.component,c.text,c.reference,s.title AS "sourceTitle",s.id AS "sourceId",c.source_version AS "sourceVersion",e.model_key AS "modelKey" FROM local_hpi.rag_chunks c JOIN local_hpi.rag_sources s ON s.id=c.source_id AND s.content_sha256=c.source_version JOIN local_hpi.rag_embeddings e ON e.chunk_id=c.id AND e.text_sha256=c.embedding_sha256 WHERE c.id=$1 AND c.source_version=$2 AND e.model_key=$3 AND s.enabled AND s.validation_status='valid' AND ${ragOriginFilter('$4')} AND ($5::text IS NULL OR c.report_id IS DISTINCT FROM $5::text)`,[b.id,b.sourceVersion,b.modelKey,hashes,context?.data.input.reportId||null])).rows[0];
  if(!row)reject('La fuente cambió o fue deshabilitada. Repite la búsqueda.',409);
  if(context&&(row.kind!==reference.kind||row.text!==reference.text||row.component!==reference.component||!contextScopeAllows(context.data.input,row.text,row.component)))reject('La referencia no corresponde a la pieza o al trabajo solicitado. Busca de nuevo.',409);
  if(assessTextSafety(row.text,row.component||'',row.sourceTitle).status==='review')reject('La fuente contiene posibles instrucciones; revisa el original antes de usarla.',409);
  return row;
 });
 app.post('/api/local/rag/admin/search',{preHandler:admin,schema:searchSchema},req=>search(req.body,true));
}
