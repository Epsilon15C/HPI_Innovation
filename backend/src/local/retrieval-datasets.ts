import type {FastifyInstance,FastifyRequest,FastifyReply} from 'fastify';
import type {PoolClient} from 'pg';
import {createHash} from 'node:crypto';
import {pool,transaction} from './store.js';
import {snapshotHash} from './domain.js';
import {buildRetrievalDataset,canonicalDatasetJson,type RetrievalContextRow} from './retrieval-dataset.js';
import type {RetrievalDataset,RetrievalDatasetInfo} from '../../../shared/retrieval-dataset.js';

const base='/api/local/rag/admin/retrieval-datasets',uuid={type:'string',pattern:'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'},shortId={type:'string',minLength:1,maxLength:100,pattern:'^[a-zA-Z0-9_-]+$'},sha={type:'string',pattern:'^[a-f0-9]{64}$'};
const params={type:'object',additionalProperties:false,required:['id'],properties:{id:uuid}};
const fail=(message:string,statusCode=400):never=>{throw Object.assign(Error(message),{statusCode});};
const columns='id,snapshot_sha256 AS "snapshotSha256",created_at AS "createdAt",data';
const rawHash=(value:string)=>createHash('sha256').update(value).digest('hex');
const info=(row:any):RetrievalDatasetInfo=>({id:row.id,createdAt:new Date(row.createdAt).toISOString(),snapshotSha256:row.snapshotSha256,summary:row.data.summary});
const caseIndex=(data:RetrievalDataset)=>data.cases.map(c=>({id:c.id,documentCode:c.report.documentCode,ot:c.report.ot,revision:c.report.revision,component:c.focus.component,section:c.focus.section,split:c.split,review:c.review.status}));
async function prepare(reportId:string|null,c?:PoolClient){
 // A single SQL statement binds each historical context to its immutable report
 // version and last evaluation-purpose review. No report photos are selected.
 const rows=(await (c||pool).query(`SELECT c.id,c.created_at AS "createdAt",c.report_id AS "reportId",c.component_id AS "componentId",c.package_sha256 AS "packageSha256",
  c.data->'package' AS packet,c.data->'evaluation' AS evaluation,c.data#>'{input,originExclusion}' AS origin,c.data->'retrieval' AS retrieval,
  v.sha256 AS "versionSha256",v.content->>'ot' AS "versionOt",s.sha256 AS "sourceSha256",
  (SELECT jsonb_build_object('id',r.id,'revision',r.revision,'createdAt',r.created_at,'packageSha256',r.package_sha256,'entries',r.data->'entries') FROM local_hpi.rag_context_reviews r WHERE r.context_id=c.id AND r.purpose='evaluation' ORDER BY r.revision DESC LIMIT 1) AS review,
  (SELECT count(*)::integer FROM local_hpi.rag_context_reviews r WHERE r.context_id=c.id AND r.purpose='qa') AS "qaReviews"
  FROM local_hpi.rag_contexts c LEFT JOIN local_hpi.saved_evaluation_versions v ON v.id=c.report_id AND v.revision=CASE WHEN c.data#>>'{evaluation,revision}' ~ '^[0-9]{1,9}$' THEN (c.data#>>'{evaluation,revision}')::integer ELSE NULL END
  LEFT JOIN local_hpi.sources s ON s.id::text=v.content->>'sourceId'
  WHERE c.data#>>'{evaluation,mode}'='saved_report_trial' AND ($1::text IS NULL OR c.report_id=$1) ORDER BY c.id LIMIT 1001`,[reportId])).rows as RetrievalContextRow[];
 const data=buildRetrievalDataset(rows,reportId);return {data,fingerprint:snapshotHash(data)};
}
async function read(id:string){
 const row=(await pool.query(`SELECT ${columns} FROM local_hpi.rag_retrieval_datasets WHERE id=$1`,[id])).rows[0];
 if(!row)fail('Conjunto no encontrado',404);
 if(snapshotHash(row.data)!==row.snapshotSha256)fail('El conjunto no coincide con su huella. Conserva el archivo anterior y revisa el respaldo.',409);
 return row;
}
export function registerRetrievalDatasets(app:FastifyInstance,admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>){
 app.get(base+'/preview',{preHandler:admin,schema:{querystring:{type:'object',additionalProperties:false,properties:{reportId:shortId}}}},async req=>{
  const {data,fingerprint}=await prepare((req.query as any).reportId||null);
  return {fingerprint,scope:data.scope,summary:data.summary};
 });
 app.get(base,{preHandler:admin},async()=> (await pool.query(`SELECT id,snapshot_sha256 AS "snapshotSha256",created_at AS "createdAt",jsonb_build_object('summary',data->'summary') AS data FROM local_hpi.rag_retrieval_datasets ORDER BY created_at DESC,id LIMIT 10`)).rows.map(info));
 app.post(base,{preHandler:admin,preValidation:async req=>{const b=req.body;if(b&&typeof b==='object'&&Object.keys(b).some(k=>!['requestId','expectedFingerprint','reportId'].includes(k)))fail('Envía sólo la vista previa y su alcance.');},schema:{body:{type:'object',additionalProperties:false,required:['requestId','expectedFingerprint'],properties:{requestId:uuid,expectedFingerprint:sha,reportId:shortId}}}},async req=>transaction(async c=>{
  const b=req.body as any,existing=(await c.query(`SELECT ${columns} FROM local_hpi.rag_retrieval_datasets WHERE id=$1`,[b.requestId])).rows[0];
  if(existing){if(existing.snapshotSha256!==b.expectedFingerprint||existing.data.scope.reportId!==(b.reportId||null))fail('La operación ya se utilizó para otro conjunto.',409);return {...info(existing),reused:true};}
  const {data,fingerprint}=await prepare(b.reportId||null,c);
  if(fingerprint!==b.expectedFingerprint)fail('Las consultas o valoraciones cambiaron. Actualiza la vista previa antes de congelar.',409);
  if(!data.cases.length)fail('No hay consultas con versión y origen verificables para este alcance.',422);
  const inserted=(await c.query(`INSERT INTO local_hpi.rag_retrieval_datasets(id,snapshot_sha256,created_by,data) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING ${columns}`,[b.requestId,fingerprint,(req as any).workerName||null,data])).rows[0];
  if(inserted)return {...info(inserted),reused:false};
  const duplicate=(await c.query(`SELECT ${columns} FROM local_hpi.rag_retrieval_datasets WHERE id=$1 OR snapshot_sha256=$2 ORDER BY (id=$1) DESC LIMIT 1`,[b.requestId,fingerprint])).rows[0];
  if(!duplicate||duplicate.snapshotSha256!==fingerprint)fail('La operación coincide con otro conjunto. Actualiza antes de repetir.',409);
  return {...info(duplicate),reused:true};
 }));
 app.get(base+'/:id',{preHandler:admin,schema:{params}},async req=>{const row=await read((req.params as any).id);return {...info(row),policy:row.data.policy,scope:row.data.scope,groups:row.data.groups,caseIndex:caseIndex(row.data).map((item,i)=>({...item,...(row.data.cases[i].retrieval.index?{replay:true}:{})}))};});
 app.get(base+'/:id/cases/:caseId',{preHandler:admin,schema:{params:{...params,required:['id','caseId'],properties:{id:uuid,caseId:sha}}}},async req=>{
  const p=req.params as any,row=await read(p.id),entry=row.data.cases.find((c:any)=>c.id===p.caseId);if(!entry)fail('Consulta no encontrada en este conjunto',404);return entry;
 });
 app.get(base+'/:id/export',{preHandler:admin,schema:{params,querystring:{type:'object',additionalProperties:false,required:['format'],properties:{format:{enum:['manifest','jsonl']}}}}},async(req,reply)=>{
  const row=await read((req.params as any).id),data=row.data as RetrievalDataset;
  const jsonl=data.cases.map(canonicalDatasetJson).join('\n')+'\n';
  const manifest={...info(row),schemaVersion:data.schemaVersion,policy:data.policy,scope:data.scope,groups:data.groups,caseIndex:caseIndex(data),excludedContexts:data.excludedContexts,jsonlSha256:rawHash(jsonl)};
  const format=(req.query as any).format,body=format==='jsonl'?jsonl:canonicalDatasetJson(manifest)+'\n',extension=format==='jsonl'?'jsonl':'json';
  reply.header('Cache-Control','no-store').header('X-Content-SHA256',rawHash(body)).header('Content-Disposition',`attachment; filename="rag-evaluacion-${row.snapshotSha256.slice(0,12)}.${extension}"`).type(format==='jsonl'?'application/x-ndjson; charset=utf-8':'application/json; charset=utf-8');
  return reply.send(body);
 });
}
