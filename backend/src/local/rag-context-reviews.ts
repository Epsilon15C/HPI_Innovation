import type {FastifyInstance,FastifyRequest,FastifyReply} from 'fastify';
import type {PoolClient} from 'pg';
import {pool,transaction} from './store.js';
import {snapshotHash} from './domain.js';

const base='/api/local/rag/admin/contexts/:id/reviews';
const uuid={type:'string',pattern:'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'};
const params={type:'object',additionalProperties:false,required:['id'],properties:{id:uuid}};
const purposes=['evaluation','qa'],labels=['useful','irrelevant','uncertain'];
const reviewBody={
 type:'object',additionalProperties:false,required:['requestId','expectedRevision','packageSha256','purpose','entries'],
 properties:{
  requestId:uuid,expectedRevision:{type:'integer',minimum:0,maximum:1000000},packageSha256:{type:'string',pattern:'^[a-f0-9]{64}$'},purpose:{enum:purposes},
  entries:{type:'array',maxItems:3,items:{type:'object',additionalProperties:false,required:['referenceId','label','note'],properties:{referenceId:uuid,label:{enum:labels},note:{type:'string',maxLength:400}}}}
 }
};
type Entry={referenceId:string;label:string;note:string};
const fail=(message:string,statusCode=400):never=>{throw Object.assign(Error(message),{statusCode});};
async function context(id:string,c?:PoolClient){
 const row=(await (c||pool).query('SELECT package_sha256,data FROM local_hpi.rag_contexts WHERE id=$1'+(c?' FOR UPDATE':''),[id])).rows[0];
 if(!row)fail('Consulta no encontrada',404);
 if(row.data.evaluation?.mode!=='saved_report_trial')fail('Selecciona una consulta de informe guardado.',422);
 if(!row.data.package||!Array.isArray(row.data.package.references)||snapshotHash(row.data.package)!==row.package_sha256)fail('El contexto no coincide con su huella. No se puede valorar.',409);
 return row;
}
async function state(id:string,purpose:string,total:number,c?:PoolClient){
 // One SQL snapshot: the global CAS revision and purpose-specific last review
 // remain coherent even while another administrator commits a valuation.
 const row=(await (c||pool).query(`SELECT coalesce(max(revision),0)::integer AS revision,
  (SELECT jsonb_build_object('id',r.id,'revision',r.revision,'purpose',r.purpose,'createdAt',r.created_at,'createdBy',r.created_by,'entries',r.data->'entries')
   FROM local_hpi.rag_context_reviews r WHERE r.context_id=$1 AND r.purpose=$2 ORDER BY r.revision DESC LIMIT 1) AS latest
  FROM local_hpi.rag_context_reviews WHERE context_id=$1`,[id,purpose])).rows[0];
 const entries:Entry[]=row.latest?.entries||[];
 return {...row,purpose,summary:{total,useful:entries.filter(e=>e.label==='useful').length,irrelevant:entries.filter(e=>e.label==='irrelevant').length,uncertain:entries.filter(e=>e.label==='uncertain').length,unreviewed:total-entries.length}};
}
export function registerRagContextReviews(app:FastifyInstance,admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>){
 app.get(base,{preHandler:admin,schema:{params,querystring:{type:'object',additionalProperties:false,properties:{purpose:{enum:purposes,default:'evaluation'}}}}},async req=>{
  const id=(req.params as any).id,row=await context(id);return state(id,(req.query as any).purpose,row.data.package.references.length);
 });
 app.post(base,{preHandler:admin,preValidation:async req=>{
  const b=req.body as any;
  if(b&&typeof b==='object'&&(Object.keys(b).some(k=>!['requestId','expectedRevision','packageSha256','purpose','entries'].includes(k))||Array.isArray(b.entries)&&b.entries.some((e:any)=>e&&typeof e==='object'&&Object.keys(e).some(k=>!['referenceId','label','note'].includes(k)))))fail('Envía sólo las valoraciones de esta consulta.');
 },schema:{params,body:reviewBody}},async req=>transaction(async c=>{
  const id=(req.params as any).id,b=req.body as any,row=await context(id,c),references=row.data.package.references;
  if(row.package_sha256!==b.packageSha256)fail('La consulta cambió. Vuelve a abrirla antes de valorar.',409);
  if(!references.length||references.length>3)fail('Esta consulta no tiene un conjunto de referencias valorable.',422);
  const seen=new Set<string>();
  const entries=b.entries.map((e:Entry)=>{
   const rank=references.findIndex((r:any)=>r.id===e.referenceId);
   if(rank<0||seen.has(e.referenceId))fail('La referencia no pertenece a esta consulta o está repetida.',422);seen.add(e.referenceId);
   const reference=references[rank];
   return {referenceId:e.referenceId,label:e.label,note:e.note.trim(),rank:rank+1,sourceId:reference.sourceId,sourceVersion:reference.sourceVersion,textSha256:snapshotHash(reference.text)};
  }).sort((a:any,b:any)=>a.rank-b.rank);
  const requestSha=snapshotHash({contextId:id,expectedRevision:b.expectedRevision,packageSha256:b.packageSha256,purpose:b.purpose,entries});
  const previous=(await c.query('SELECT context_id,request_sha256 FROM local_hpi.rag_context_reviews WHERE id=$1',[b.requestId])).rows[0];
  if(previous){if(previous.context_id!==id||previous.request_sha256!==requestSha)fail('La operación ya se utilizó con otra valoración.',409);return {...await state(id,b.purpose,references.length,c),reused:true};}
  const current=await state(id,b.purpose,references.length,c);
  if(current.revision!==b.expectedRevision)fail('Hay una valoración más reciente. Recárgala antes de guardar.',409);
  const inserted=await c.query('INSERT INTO local_hpi.rag_context_reviews(id,context_id,revision,purpose,package_sha256,request_sha256,created_by,data) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(id) DO NOTHING RETURNING id',[b.requestId,id,current.revision+1,b.purpose,b.packageSha256,requestSha,(req as any).workerName||null,{policy:'context-relevance-v1',entries}]);
  if(!inserted.rowCount)fail('La operación ya se utilizó con otra valoración.',409);
  return {...await state(id,b.purpose,references.length,c),reused:false};
 }));
}
