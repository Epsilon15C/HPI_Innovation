import type {FastifyInstance,FastifyReply,FastifyRequest} from 'fastify';
import {pool} from './store.js';
import {snapshotHash} from './domain.js';
import {DecisionGateway,decisionPolicy,decisionProviders,type DecisionProvider,type DecisionSettings} from './decision-providers.js';
import type {EmbeddingClient} from './rag-embeddings.js';
import {registerDecisionDatasets} from './decision-datasets.js';
import {registerTextGuardEvaluations} from './text-guard-evaluations.js';
const uuid={type:'string',pattern:'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'};
const base='/api/local/rag/admin/decision-evaluations';
const fail=(message:string,statusCode=400):never=>{throw Object.assign(Error(message),{statusCode});};
export function registerDecisionEvaluations(app:FastifyInstance,options:{admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>;client:EmbeddingClient;settings?:DecisionSettings;fetcher?:typeof fetch}){
 const gateway=new DecisionGateway(options.client,options.settings,options.fetcher),admin=options.admin;
 registerTextGuardEvaluations(app,admin);
 app.get(base+'/providers',{preHandler:admin},async()=>({providers:gateway.availability(),policy:decisionPolicy}));
 app.get(base,{preHandler:admin},async()=> (await pool.query('SELECT id,report_id AS "reportId",report_revision AS revision,component_id AS "componentId",config_version AS "configVersion",created_at AS "createdAt",data->\'documentCode\' AS "documentCode",data->\'component\' AS component FROM local_hpi.decision_evaluations ORDER BY created_at DESC,id LIMIT 30')).rows);
 app.get(base+'/reports/:id/targets',{preHandler:admin,schema:{params:{type:'object',additionalProperties:false,required:['id'],properties:{id:{type:'string',minLength:1,maxLength:100}}}}},async req=>{
  const row=(await pool.query(`SELECT id,document_code AS "documentCode",revision,
   (SELECT jsonb_agg(jsonb_build_object('id',piece->>'id','name',concat_ws(' · ',nullif(piece->>'tipo',''),nullif(piece->>'posicion',''))) ORDER BY ordinal)
    FROM jsonb_array_elements(content->'componentesEvaluados') WITH ORDINALITY AS pieces(piece,ordinal)) AS components
   FROM local_hpi.saved_evaluations WHERE id=$1 AND deleted_at IS NULL`,[(req.params as any).id])).rows[0];if(!row)fail('Informe no encontrado',404);
  return {...row,components:row.components||[]};
 });
 app.get(base+'/:id',{preHandler:admin,schema:{params:{type:'object',additionalProperties:false,required:['id'],properties:{id:uuid}}}},async req=>{
  const row=(await pool.query('SELECT id,created_at AS "createdAt",data FROM local_hpi.decision_evaluations WHERE id=$1',[(req.params as any).id])).rows[0];if(!row)fail('Evaluación no encontrada',404);return {id:row.id,createdAt:row.createdAt,...row.data};
 });
 const evaluate=async(body:{reportId:string;revision:number;componentId:string;providers:DecisionProvider[]},configVersion?:string)=>{
  const saved=(await pool.query(`SELECT s.document_code AS "documentCode",
   (SELECT jsonb_build_object('id',piece->>'id','tipo',piece->>'tipo','comentario',piece->>'comentario','recomendacion',piece->>'recomendacion')
    FROM jsonb_array_elements(v.content->'componentesEvaluados') AS pieces(piece) WHERE piece->>'id'=$3 LIMIT 1) AS component
   FROM local_hpi.saved_evaluation_versions v JOIN local_hpi.saved_evaluations s ON s.id=v.id WHERE v.id=$1 AND v.revision=$2 AND s.deleted_at IS NULL`,[body.reportId,body.revision,body.componentId])).rows[0];if(!saved)fail('Versión guardada no encontrada',404);
  const component=saved.component;if(!component)fail('La pieza no pertenece a esta versión',404);
  const config=(await pool.query(configVersion?'SELECT version,data FROM local_hpi.work_classification_configs WHERE version=$1':'SELECT version,data FROM local_hpi.work_classification_configs WHERE active',configVersion?[configVersion]:[])).rows[0];if(!config)fail('Falta configuración del clasificador',503);
  const input={reportId:body.reportId,components:[{id:component.id,observation:component.comentario,recommendation:component.recomendacion}],points:[]};
  const runs=await Promise.all(body.providers.map(provider=>gateway.run(provider,input,config.data)));
  const data={reportId:body.reportId,revision:body.revision,documentCode:saved.documentCode,componentId:component.id,component:component.tipo,configVersion:String(config.version),configSha256:snapshotHash(config.data),policy:decisionPolicy,input,runs};
  const row=(await pool.query('INSERT INTO local_hpi.decision_evaluations(report_id,report_revision,component_id,config_version,input_sha256,data) VALUES($1,$2,$3,$4,$5,$6) RETURNING id,created_at AS "createdAt"',[body.reportId,body.revision,component.id,config.version,snapshotHash(input),data])).rows[0];
  return {...row,...data};
 };
 registerDecisionDatasets(app,admin,evaluate);
 app.post(base,{preHandler:admin,schema:{body:{type:'object',additionalProperties:false,required:['reportId','revision','componentId','providers'],properties:{reportId:{type:'string',minLength:1,maxLength:100},revision:{type:'integer',minimum:1},componentId:{type:'string',minLength:1,maxLength:100},providers:{type:'array',minItems:1,maxItems:3,uniqueItems:true,items:{enum:decisionProviders}}}}}},async req=>evaluate(req.body as {reportId:string;revision:number;componentId:string;providers:DecisionProvider[]}));
}
