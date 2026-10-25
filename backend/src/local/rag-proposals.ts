import type {FastifyInstance} from 'fastify';
import type {PoolClient} from 'pg';
import {pool,transaction} from './store.js';
import {snapshotHash} from './domain.js';
import {assessTextSafety} from './text-safety.js';
import {ProposalGateway,proposalPacket,proposalPolicy,type ProposalProvider,type ProposalRun} from './rag-proposal-engine.js';
import type {EmbeddingClient} from './rag-embeddings.js';
import type {DecisionSettings} from './decision-providers.js';
const base='/api/local/rag/proposals',uuid={type:'string',pattern:'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'},params={type:'object',required:['id'],additionalProperties:false,properties:{id:uuid}};
const fail=(message:string,statusCode=409):never=>{throw Object.assign(Error(message),{statusCode});};
const reply=(row:any,reused=false)=>({id:row.id,contextId:row.context_id,provider:row.provider,createdAt:new Date(row.created_at).toISOString(),...row.data,reused});
async function readContext(c:Pick<PoolClient,'query'>,id:string){
 const row=(await c.query('SELECT id,package_sha256,data FROM local_hpi.rag_contexts WHERE id=$1',[id])).rows[0];if(!row)fail('Contexto no encontrado',404);
 if(snapshotHash(row.data.package)!==row.package_sha256||row.data.input.section!=='recomendacion')fail('Prepara un contexto de recomendaciones válido');
 proposalPacket(row.data.input,row.data.package.references);return row;
}
function selection(row:any,context:any,indices:number[]){
 const data=row.data as ProposalRun;if(data.status!=='proposal'||indices.length<1||indices.some(i=>!Number.isInteger(i)||i<0||i>=data.paragraphs.length)||new Set(indices).size!==indices.length)fail('Selecciona párrafos disponibles',400);
 const selected=[...indices].sort((a,b)=>a-b),referenceIds=[...new Set(selected.flatMap(i=>data.paragraphs[i].citations.map(c=>Number(c.reference.slice(1))-1)))].map(i=>context.data.package.references[i].id),references=context.data.package.references.filter((r:any)=>referenceIds.includes(r.id));
 return {proposalId:row.id,contextId:row.context_id,reportId:context.data.input.reportId,componentId:context.data.input.componentId,component:context.data.input.component,observation:context.data.input.observation,beforeText:context.data.input.currentText,text:selected.map(i=>data.paragraphs[i].text).join('\n\n'),indices:selected,referenceIds,sourceRefs:references.map((r:any)=>r.citation),model:data.modelResolved||data.modelRequested};
}
export async function linkRagProposals(c:PoolClient,content:any){
 for(const component of content.componentesEvaluados){
  if(component.appliedAiSuggestions!==undefined&&!Array.isArray(component.appliedAiSuggestions))fail('Procedencia de textos inválida',400);
  for(const item of component.appliedAiSuggestions||[]){
   const provenance=item?.citation;if(provenance?.proposalId===undefined)continue;
   if(typeof provenance.proposalId!=='string'||!new RegExp(uuid.pattern).test(provenance.proposalId)||!Array.isArray(provenance.indices))fail('Referencia de propuesta inválida',400);
   const row=(await c.query('SELECT * FROM local_hpi.rag_proposals WHERE id=$1',[provenance.proposalId])).rows[0];if(!row)fail('Propuesta no encontrada');
   const context=await readContext(c,row.context_id),resolved=selection(row,context,provenance.indices),afterText=[resolved.beforeText.trimEnd(),resolved.text].filter(Boolean).join('\n\n');
   const expectedCitation={proposalId:resolved.proposalId,contextId:resolved.contextId,indices:resolved.indices,referenceIds:resolved.referenceIds};
   if(resolved.reportId!==content.id||resolved.componentId!==component.id||item.target!=='recomendacion'||item.id!=='proposal:'+resolved.proposalId+':'+resolved.indices.join('-')||item.text!==resolved.text||item.beforeText!==resolved.beforeText||item.afterText!==afterText||item.model!==resolved.model||snapshotHash(item.sourceRefs??null)!==snapshotHash(resolved.sourceRefs)||snapshotHash(provenance)!==snapshotHash(expectedCitation))fail('La propuesta o su procedencia no corresponden a esta pieza');
  }
 }
}
export function registerRagProposals(app:FastifyInstance,options:{client:EmbeddingClient;settings?:DecisionSettings;fetcher?:typeof fetch}){
 const gateway=new ProposalGateway(options.settings,options.fetcher);
 const validateSources=async(c:Pick<PoolClient,'query'>,context:any)=>{
  const refs=context.data.package.references;if(!refs.length)return;const status=await options.client.status();if(!status.ready)fail('Modelo local no disponible. Conserva el texto y reintenta.',503);
  for(const ref of refs){
   const row=(await c.query(`SELECT c.text,c.component,s.title FROM local_hpi.rag_chunks c JOIN local_hpi.rag_sources s ON s.id=c.source_id AND s.content_sha256=c.source_version JOIN local_hpi.rag_embeddings e ON e.chunk_id=c.id AND e.text_sha256=c.embedding_sha256 WHERE c.id=$1 AND c.source_id=$2 AND c.source_version=$3 AND e.model_key=$4 AND c.kind='recomendacion' AND s.enabled AND s.validation_status='valid'`,[ref.id,ref.sourceId,ref.sourceVersion,ref.modelKey])).rows[0];
   if(!row||ref.modelKey!==status.profile.key||row.text!==ref.text||assessTextSafety(row.text,row.component,row.title).status==='review')fail('La fuente o el modelo cambió. Busca de nuevo.');
  }
 };
 app.get(base+'/status',async()=>gateway.availability());
 app.get(base+'/:id',{schema:{params}},async req=>{const row=(await pool.query('SELECT * FROM local_hpi.rag_proposals WHERE id=$1',[(req.params as any).id])).rows[0];if(!row)fail('Propuesta no encontrada',404);return reply(row);});
 app.post(base,{preValidation:async req=>{if(req.body&&typeof req.body==='object'&&Object.keys(req.body).some(k=>!['contextId','provider'].includes(k)))fail('Envía sólo contexto y modo de propuesta',400);},schema:{body:{type:'object',required:['contextId','provider'],additionalProperties:false,properties:{contextId:uuid,provider:{enum:['references','openai']}}}}},async req=>{
  const b=req.body as {contextId:string;provider:ProposalProvider};if(!gateway.availability()[b.provider].enabled)fail('Redacción externa sin configurar',503);
  return transaction(async c=>{
   const context=await readContext(c,b.contextId),packet=proposalPacket(context.data.input,context.data.package.references),key=snapshotHash([context.package_sha256,b.provider,gateway.model(b.provider),proposalPolicy]);
   const locked=(await c.query('SELECT pg_try_advisory_xact_lock(hashtextextended($1,0)) AS locked',['rag-proposal:'+key])).rows[0].locked;if(!locked)fail('La propuesta ya se está preparando. Espera y vuelve a consultar.');
   await validateSources(c,context);
   const previous=(await c.query("SELECT * FROM local_hpi.rag_proposals WHERE request_key=$1 AND data->>'status' IN ('proposal','abstain')",[key])).rows[0];if(previous)return reply(previous,true);
   const data=await gateway.run(b.provider,packet);
   try{await validateSources(c,context);}catch{data.status='unavailable';data.paragraphs=[];data.error='source_changed';}
   const row=(await c.query('INSERT INTO local_hpi.rag_proposals(context_id,provider,request_key,data) VALUES($1,$2,$3,$4) RETURNING *',[context.id,b.provider,key,data])).rows[0];return reply(row);
  });
 });
 app.post(base+'/:id/resolve',{schema:{params,body:{type:'object',required:['indices'],additionalProperties:false,properties:{indices:{type:'array',minItems:1,maxItems:3,uniqueItems:true,items:{type:'integer',minimum:0,maximum:2}}}}}},async req=>transaction(async c=>{
  const row=(await c.query('SELECT * FROM local_hpi.rag_proposals WHERE id=$1',[(req.params as any).id])).rows[0];if(!row)fail('Propuesta no encontrada',404);const context=await readContext(c,row.context_id);await validateSources(c,context);return selection(row,context,(req.body as any).indices);
 }));
}
