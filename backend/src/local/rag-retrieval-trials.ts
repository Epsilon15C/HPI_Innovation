import type {FastifyInstance,FastifyReply,FastifyRequest} from 'fastify';
import {pool} from './store.js';
import type {ContextInput} from './rag-context.js';
export type RetrievalSnapshot={mode:'saved_report_trial';reportId:string;revision:number;sha256:string;documentCode:string;ot:string};
const base='/api/local/rag/admin/retrieval-reports',key={type:'string',minLength:1,maxLength:100,pattern:'^[a-zA-Z0-9_-]+$'},params={type:'object',required:['id'],additionalProperties:false,properties:{id:key}};
const fail=(message:string,statusCode=400):never=>{throw Object.assign(Error(message),{statusCode});};
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;
async function selectedReport(id:string){
 const row=(await pool.query(`SELECT s.id,s.document_code AS "documentCode",s.revision,s.sha256,s.editing_status AS "editingStatus",coalesce(s.content->>'ot','') AS ot,s.content->>'sourceId' AS "sourceId",(SELECT filename FROM local_hpi.sources original WHERE original.id::text=s.content->>'sourceId') AS "sourceFilename",s.content->'conclusiones' AS conclusions,s.content->'trabajos' AS works,
  (SELECT coalesce(jsonb_agg(jsonb_build_object('id',piece->>'id','component',piece->>'tipo','observation',piece->>'comentario','recommendation',piece->>'recomendacion') ORDER BY ordinal),'[]'::jsonb) FROM jsonb_array_elements(s.content->'componentesEvaluados') WITH ORDINALITY AS p(piece,ordinal)) AS components
  FROM local_hpi.saved_evaluations s WHERE s.id=$1 AND s.deleted_at IS NULL`,[id])).rows[0];
 if(!row)fail('Informe no encontrado',404);
 if(row.components.length>100||Buffer.byteLength(JSON.stringify(row),'utf8')>512*1024)fail('La ficha supera el tamaño de esta prueba. Delimita sus textos antes de consultar.',422);
 return row;
}
export function registerRagRetrievalTrials(app:FastifyInstance,options:{admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>;prepare:(input:ContextInput,snapshot:RetrievalSnapshot)=>Promise<unknown>}){
 app.get(base,{preHandler:options.admin,schema:{querystring:{type:'object',additionalProperties:false,properties:{query:{type:'string',maxLength:100,default:''}}}}},async req=>{
  const query=(req.query as any).query.trim().replace(/[\\%_]/g,(v:string)=>'\\'+v);
  const rows=(await pool.query(`SELECT id,document_code AS "documentCode",revision,coalesce(content->>'ot','') AS ot FROM local_hpi.saved_evaluations WHERE deleted_at IS NULL AND (document_code ILIKE $1 OR coalesce(content->>'ot','') ILIKE $1) ORDER BY saved_at DESC,id LIMIT 51`,['%'+query+'%'])).rows;
  return {items:rows.slice(0,50),hasMore:rows.length>50};
 });
 app.get(base+'/:id',{preHandler:options.admin,schema:{params}},async req=>selectedReport((req.params as any).id));
 app.get(base+'/:id/contexts',{preHandler:options.admin,schema:{params}},async req=>{
  const id=(req.params as any).id;await selectedReport(id);
  return (await pool.query(`SELECT id,created_at AS "createdAt",data->'evaluation' AS evaluation,data#>>'{input,component}' AS component,data#>>'{input,section}' AS section FROM local_hpi.rag_contexts WHERE report_id=$1 AND data#>>'{evaluation,mode}'='saved_report_trial' ORDER BY created_at DESC,id LIMIT 10`,[id])).rows;
 });
 app.post(base+'/:id/contexts',{preHandler:options.admin,preValidation:async req=>{if(req.body&&typeof req.body==='object'&&Object.keys(req.body).some(k=>!['expectedRevision','componentId','section'].includes(k)))fail('Envía sólo versión, pieza y sección');},schema:{params,body:{type:'object',additionalProperties:false,required:['expectedRevision','componentId','section'],properties:{expectedRevision:{type:'integer',minimum:0},componentId:key,section:{enum:['recomendacion','conclusion','trabajo']}}}}},async req=>{
  const b=req.body as any,row=await selectedReport((req.params as any).id);if(row.revision!==b.expectedRevision)fail('El informe cambió. Vuelve a seleccionarlo antes de probar.',409);
  const component=row.components.find((c:any)=>c.id===b.componentId);if(!component)fail('Pieza no encontrada',404);
  if(component.component.length>200||component.observation.length>2000||component.recommendation.length>2000)fail('El texto de esta pieza supera el tamaño de contexto. Revísalo antes de buscar.',422);
  const input:ContextInput={reportId:row.id,componentId:component.id,component:component.component,observation:component.observation,currentText:b.section==='recomendacion'?component.recommendation:'',section:b.section,excludeComponents:[...new Set<string>(row.components.filter((c:any)=>c.id!==component.id&&c.component!==component.component).map((c:any)=>c.component.trim()).filter(Boolean))].sort(),...(uuid.test(row.sourceId||'')?{documentSourceId:row.sourceId}:{}),...(b.section==='conclusion'?{conclusionBase:{items:row.conclusions,recommendation:component.recommendation}}:{}),...(b.section==='trabajo'?{workBase:{items:row.works,recommendation:component.recommendation}}:{})};
  return options.prepare(input,{mode:'saved_report_trial',reportId:row.id,revision:row.revision,sha256:row.sha256,documentCode:row.documentCode,ot:row.ot});
 });
}
