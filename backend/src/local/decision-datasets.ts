import type {FastifyInstance,FastifyReply,FastifyRequest} from 'fastify';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {pool,transaction} from './store.js';
import {snapshotHash} from './domain.js';
import {datasetPolicy,prepareDatasetCases,datasetMetrics,levelOrder,type DatasetCase,type DatasetReview} from './decision-dataset.js';
const base='/api/local/rag/admin/decision-evaluations/datasets';
const uuid={type:'string',pattern:'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'},caseId={type:'string',pattern:'^[a-f0-9]{64}$'};
const params={type:'object',required:['id'],additionalProperties:false,properties:{id:uuid}};
const caseParams={type:'object',required:['id','caseId'],additionalProperties:false,properties:{id:uuid,caseId}};
const fail=(message:string,statusCode=400):never=>{throw Object.assign(Error(message),{statusCode});};
type Evaluate=(body:{reportId:string;revision:number;componentId:string;providers:['local']},configVersion:string)=>Promise<unknown>;
export function registerDecisionDatasets(app:FastifyInstance,admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>,evaluate:Evaluate){
 const load=async(id:string)=>{
  const row=(await pool.query('SELECT id,created_at AS "createdAt",data FROM local_hpi.decision_datasets WHERE id=$1',[id])).rows[0];if(!row)fail('Conjunto no encontrado',404);
  const reviews=(await pool.query('SELECT DISTINCT ON(case_id) case_id,revision,data,created_at AS "createdAt" FROM local_hpi.decision_dataset_reviews WHERE dataset_id=$1 ORDER BY case_id,revision DESC',[id])).rows;
  const index=new Map(reviews.map(r=>[r.case_id,{...r.data,revision:r.revision,createdAt:r.createdAt}]));
  return {id:row.id,createdAt:row.createdAt,...row.data,cases:row.data.cases.map((c:DatasetCase)=>({...c,review:index.get(c.id)||{revision:0,status:'pending',levels:[]}}))};
 };
 app.get(base,{preHandler:admin},async()=> (await pool.query('SELECT id,created_at AS "createdAt",config_version AS "configVersion",jsonb_array_length(data->\'cases\') AS total FROM local_hpi.decision_datasets ORDER BY created_at DESC,id LIMIT 10')).rows);
 app.post(base,{preHandler:admin,schema:{body:{type:'object',additionalProperties:false}}},async()=>{
  const row=await transaction(async c=>{
   await c.query('SET TRANSACTION ISOLATION LEVEL REPEATABLE READ');
   const config=(await c.query('SELECT version,data FROM local_hpi.work_classification_configs WHERE active')).rows[0];if(!config)fail('Falta configuración del clasificador',503);
   const manualSource=await readFile(new URL('../../sql/170_work_classification.sql',import.meta.url),'utf8'),manualJson=manualSource.match(/SELECT true,'(\{"engine"[^\r\n]+\})'::jsonb/);
   if(!manualJson)fail('No se pudo verificar el origen de los criterios iniciales',503);
   const manualExamples=JSON.parse(manualJson![1]).examples;
   const sources=(await c.query(`SELECT s.id,s.sha256,array_agg(DISTINCT r.ot ORDER BY r.ot) FILTER(WHERE r.ot IS NOT NULL) AS ots FROM local_hpi.sources s LEFT JOIN local_hpi.reports r ON r.source_id=s.id GROUP BY s.id,s.sha256 ORDER BY s.id`)).rows.map(s=>({...s,ots:s.ots||[]}));
   const candidates=(await c.query(`SELECT s.id AS "reportId",s.revision,s.document_code AS "documentCode",s.content->>'sourceId' AS "sourceId",coalesce(s.content->>'ot','') AS ot,piece->>'id' AS "componentId",concat_ws(' · ',nullif(piece->>'tipo',''),nullif(piece->>'posicion','')) AS component,coalesce(piece->>'comentario','') AS observation,coalesce(piece->>'recomendacion','') AS recommendation
    FROM local_hpi.saved_evaluations s CROSS JOIN LATERAL jsonb_array_elements(s.content->'componentesEvaluados') WITH ORDINALITY AS p(piece,ordinal) WHERE s.deleted_at IS NULL ORDER BY s.document_code,s.id,ordinal LIMIT 1001`)).rows;
   if(candidates.length>1000)fail('El conjunto supera 1.000 piezas. Delimita los informes antes de preparar.',409);
   const cases=prepareDatasetCases(candidates,config.data,sources,manualExamples),data={policy:datasetPolicy,configVersion:String(config.version),configSha256:snapshotHash(config.data),sourceInventorySha256:snapshotHash(sources),manualOrigins:{reference:'170_work_classification.sql',sha256:createHash('sha256').update(manualSource).digest('hex'),exampleHashes:manualExamples.map((e:any)=>snapshotHash([e.id,e.level,e.text]))},cases};
   return (await c.query('INSERT INTO local_hpi.decision_datasets(config_version,data) VALUES($1,$2) RETURNING id',[config.version,data])).rows[0];
  });return load(row.id);
 });
 app.get(base+'/:id',{preHandler:admin,schema:{params}},async req=>load((req.params as any).id));
 app.get(base+'/:id/metrics',{preHandler:admin,schema:{params}},async req=>{
  const dataset=await load((req.params as any).id),hashes=dataset.cases.filter((c:DatasetCase)=>!c.reasons.length).map((c:DatasetCase)=>c.inputSha256);
  const evaluations=hashes.length?(await pool.query('SELECT id,created_at AS "createdAt",data FROM local_hpi.decision_evaluations WHERE config_version=$1 AND input_sha256=ANY($2::text[]) ORDER BY created_at,id',[dataset.configVersion,hashes])).rows:[];
  return datasetMetrics(dataset.cases,evaluations,dataset.configVersion,dataset.configSha256);
 });
 app.post(base+'/:id/cases/:caseId/reviews',{preHandler:admin,schema:{params:caseParams,body:{type:'object',additionalProperties:false,required:['expectedRevision','status','levels','reviewer','note'],properties:{expectedRevision:{type:'integer',minimum:0},status:{enum:['pending','reviewed']},levels:{type:'array',maxItems:2,uniqueItems:true,items:{enum:levelOrder}},reviewer:{type:'string',minLength:2,maxLength:80},note:{type:'string',minLength:3,maxLength:1000}}}}},async req=>{
  const p=req.params as any,b=req.body as DatasetReview&{expectedRevision:number;reviewer:string;note:string};
  if(b.reviewer.trim().length<2||b.note.trim().length<3||(b.status==='reviewed'&&!b.levels.length)||(b.status==='pending'&&b.levels.length)||(b.levels.includes('good')&&b.levels.length>1))fail('Revisa niveles, nombre y motivo de la revisión');
  return transaction(async c=>{
   const dataset=(await c.query('SELECT data FROM local_hpi.decision_datasets WHERE id=$1 FOR UPDATE',[p.id])).rows[0];if(!dataset)fail('Conjunto no encontrado',404);
   const entry=dataset.data.cases.find((v:DatasetCase)=>v.id===p.caseId);if(!entry)fail('Caso no encontrado',404);if(entry.reasons.length)fail('Este caso está excluido del conjunto independiente',409);
   const previous=(await c.query('SELECT revision FROM local_hpi.decision_dataset_reviews WHERE dataset_id=$1 AND case_id=$2 ORDER BY revision DESC LIMIT 1',[p.id,p.caseId])).rows[0];
   if((previous?.revision||0)!==b.expectedRevision)fail('La revisión cambió. Abre de nuevo el conjunto.',409);
   const revision=b.expectedRevision+1,data={status:b.status,levels:levelOrder.filter(v=>b.levels.includes(v)),reviewer:b.reviewer.trim(),note:b.note.trim()};
   const row=(await c.query('INSERT INTO local_hpi.decision_dataset_reviews(dataset_id,case_id,revision,data) VALUES($1,$2,$3,$4) RETURNING created_at AS "createdAt"',[p.id,p.caseId,revision,data])).rows[0];return {...data,revision,...row};
  });
 });
 app.post(base+'/:id/cases/:caseId/evaluate',{preHandler:admin,schema:{params:caseParams,body:{type:'object',additionalProperties:false}}},async req=>{
  const p=req.params as any,dataset=await load(p.id),entry=dataset.cases.find((v:DatasetCase)=>v.id===p.caseId);if(!entry)fail('Caso no encontrado',404);if(entry.reasons.length)fail('Este caso está excluido del conjunto independiente',409);
  return evaluate({reportId:entry.reportId,revision:entry.revision,componentId:entry.componentId,providers:['local']},dataset.configVersion);
 });
}
