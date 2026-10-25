import {chooseProposalReferences,storedProposalReferences} from './rag-proposal-selection.js';
import {requireActiveWorkIntent} from './rag-work-intent-config.js';
import {requireActiveRegionScope} from './rag-region-scope-config.js';
import type {FastifyInstance} from 'fastify';
import type {PoolClient} from 'pg';
import {pool,transaction} from './store.js';
import {snapshotHash} from './domain.js';
import {assessTextSafety} from './text-safety.js';
import {generationGuardPolicy,validGenerationReceipt} from './proposal-generation-guard.js';
import {ProposalGateway,proposalPacket,proposalPolicyFor,type ProposalProvider,type ProposalRun} from './rag-proposal-engine.js';
import type {EmbeddingClient} from './rag-embeddings.js';
import type {DecisionSettings} from './decision-providers.js';
import {ragOriginFilter,originAllows,requireCurrentRagOrigin} from './rag-origin.js';
import {requireActivePieceScope} from './rag-piece-scope-config.js';
import {reportListBase,buildRagContext,contextScopeAllows} from './rag-context.js';
const base='/api/local/rag/proposals',uuid={type:'string',pattern:'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'},params={type:'object',required:['id'],additionalProperties:false,properties:{id:uuid}};
const fail=(message:string,statusCode=409):never=>{throw Object.assign(Error(message),{statusCode});};
const reply=(row:any,reused=false)=>({id:row.id,contextId:row.context_id,provider:row.provider,createdAt:new Date(row.created_at).toISOString(),...row.data,reused});
async function readContext(c:Pick<PoolClient,'query'>,id:string){
 const row=(await c.query('SELECT id,package_sha256,data FROM local_hpi.rag_contexts WHERE id=$1',[id])).rows[0];if(!row)fail('Contexto no encontrado',404);
 if(snapshotHash(row.data.package)!==row.package_sha256||!['recomendacion','conclusion','trabajo'].includes(row.data.input.section)||row.data.input.section==='conclusion'&&!row.data.input.conclusionBase||row.data.input.section==='trabajo'&&!row.data.input.workBase||snapshotHash(buildRagContext(row.data.input,[]).package.focus)!==snapshotHash(row.data.package.focus))fail('Prepara un contexto de sección válido');
 proposalPacket(row.data.input,row.data.package.references);return row;
}
function selection(row:any,context:any,indices:number[],requireGuard=false){
 const data=row.data as ProposalRun;if(data.status!=='proposal'||indices.length<1||indices.some(i=>!Number.isInteger(i)||i<0||i>=data.paragraphs.length)||new Set(indices).size!==indices.length)fail('Selecciona párrafos disponibles',400);
 const available=storedProposalReferences(data,context);
 if(requireGuard&&row.provider==='openai'&&(snapshotHash(data.packet)!==snapshotHash(proposalPacket(context.data.input,available))||!validGenerationReceipt(data.guard,proposalPacket(context.data.input,available),{status:data.status as 'proposal',paragraphs:data.paragraphs},data.modelResolved||data.modelRequested)))fail('Vuelve a redactar con las comprobaciones de seguridad actuales.');
 if(indices.some(i=>data.paragraphs[i].citations.some(c=>!/^r[1-3]$/.test(c.reference)||!available[Number(c.reference.slice(1))-1])))fail('La cita no pertenece a las referencias de la propuesta.');
 const selected=[...indices].sort((a,b)=>a-b),referenceIds=[...new Set(selected.flatMap(i=>data.paragraphs[i].citations.map(c=>Number(c.reference.slice(1))-1)))].map(i=>available[i].id),references=available.filter((r:any)=>referenceIds.includes(r.id));
 const texts=selected.map(i=>data.paragraphs[i].text),input=context.data.input,base=reportListBase(input);
 if(references.some((r:any)=>!originAllows(input.originExclusion,r)))fail('La referencia pertenece al documento de origen. Busca de nuevo.');
 if(references.some((r:any)=>!contextScopeAllows(input,r.text,r.component))||texts.some(text=>!contextScopeAllows(input,text)))fail('La propuesta no corresponde a la pieza o al trabajo solicitado. Busca de nuevo.');
 if(base){const seen=new Set(base.items.map(textKey));for(const text of texts){const key=textKey(text);if(seen.has(key))fail('El texto ya está en la lista o está repetida en la selección.');seen.add(key);}}
 return {proposalId:row.id,contextId:row.context_id,reportId:input.reportId,componentId:input.componentId,component:input.component,observation:input.observation,beforeText:input.currentText,text:texts.join('\n\n'),texts,section:input.section,indices:selected,referenceIds,sourceRefs:references.map((r:any)=>r.citation),model:data.modelResolved||data.modelRequested,...(input.documentSourceId?{documentSourceId:input.documentSourceId}:{}),...(input.excludeComponents?{excludeComponents:input.excludeComponents}:{}),...(base?{recommendation:base.recommendation,beforeItems:base.items,beforeHash:snapshotHash(base.items),afterHash:snapshotHash([...base.items,...texts])}:{})};
}
async function linkComponentProposals(c:PoolClient,content:any,previous:any){
 for(const component of content.componentesEvaluados){
  if(component.appliedAiSuggestions!==undefined&&!Array.isArray(component.appliedAiSuggestions))fail('Procedencia de textos inválida',400);
  for(const item of component.appliedAiSuggestions||[]){
   const provenance=item?.citation;if(provenance?.proposalId===undefined)continue;
   if(typeof provenance.proposalId!=='string'||!new RegExp(uuid.pattern).test(provenance.proposalId)||!Array.isArray(provenance.indices))fail('Referencia de propuesta inválida',400);
   const row=(await c.query('SELECT * FROM local_hpi.rag_proposals WHERE id=$1',[provenance.proposalId])).rows[0];if(!row)fail('Propuesta no encontrada');
   const preserved=previous?.componentesEvaluados?.find((c:any)=>c.id===component.id)?.appliedAiSuggestions?.some((old:any)=>snapshotHash(old)===snapshotHash(item));
   const context=await readContext(c,row.context_id),resolved=selection(row,context,provenance.indices,!preserved),afterText=[resolved.beforeText.trimEnd(),resolved.text].filter(Boolean).join('\n\n');
   const expectedCitation={proposalId:resolved.proposalId,contextId:resolved.contextId,indices:resolved.indices,referenceIds:resolved.referenceIds};
   if(resolved.section!=='recomendacion'||resolved.reportId!==content.id||resolved.componentId!==component.id||item.target!=='recomendacion'||item.id!=='proposal:'+resolved.proposalId+':'+resolved.indices.join('-')||item.text!==resolved.text||item.beforeText!==resolved.beforeText||item.afterText!==afterText||item.model!==resolved.model||snapshotHash(item.sourceRefs??null)!==snapshotHash(resolved.sourceRefs)||snapshotHash(provenance)!==snapshotHash(expectedCitation))fail('La propuesta o su procedencia no corresponden a esta pieza');
  }
 }
}
const textKey=(value:string)=>value.normalize('NFKC').toLocaleLowerCase('es').replace(/\s+/gu,' ').trim();
const suggestionKeys=['id','target','componentId','texts','model','sourceRefs','citation','beforeHash','afterHash','appliedAt'];
const citationKeys=['proposalId','contextId','indices','referenceIds'];
export const reportSuggestionsSchema={type:'array',maxItems:100,items:{type:'object',additionalProperties:false,required:suggestionKeys,properties:{id:{type:'string',maxLength:160},target:{enum:['conclusiones','trabajos']},componentId:{type:'string',minLength:1,maxLength:100},texts:{type:'array',minItems:1,maxItems:3,items:{type:'string',minLength:1,maxLength:1000}},model:{type:'string',maxLength:100},sourceRefs:{type:'array',minItems:1,maxItems:3,items:{type:'string',maxLength:300}},citation:{type:'object',additionalProperties:false,required:citationKeys,properties:{proposalId:uuid,contextId:uuid,indices:{type:'array',minItems:1,maxItems:3,uniqueItems:true,items:{type:'integer',minimum:0,maximum:2}},referenceIds:{type:'array',minItems:1,maxItems:3,uniqueItems:true,items:uuid}}},beforeHash:{type:'string',pattern:'^[a-f0-9]{64}$'},afterHash:{type:'string',pattern:'^[a-f0-9]{64}$'},appliedAt:{type:'string',maxLength:40}}}};
export function validateRawReportSuggestions(content:any){
 const list=content?.appliedReportSuggestions;if(list===undefined)return;
 if(!Array.isArray(list)||list.length>100)fail('Procedencia de textos de cierre inválida',400);
 for(const item of list){if(!item||typeof item!=='object'||Object.keys(item).length!==suggestionKeys.length||suggestionKeys.some(k=>!Object.hasOwn(item,k))||!item.citation||Object.keys(item.citation).length!==citationKeys.length||citationKeys.some(k=>!Object.hasOwn(item.citation,k))||!Array.isArray(item.citation.indices)||item.citation.indices.some((n:unknown)=>!Number.isInteger(n)))fail('Metadatos de texto de cierre inválidos',400);}
}
export async function linkRagProposals(c:PoolClient,content:any,previous?:any){
 await linkComponentProposals(c,content,previous);validateRawReportSuggestions(content);const list=content.appliedReportSuggestions||[];
 if(new Set(list.map((r:any)=>r.id)).size!==list.length)fail('Procedencia de textos de cierre repetida',400);
 for(const item of list){
  const row=(await c.query('SELECT * FROM local_hpi.rag_proposals WHERE id=$1',[item.citation.proposalId])).rows[0];if(!row)fail('Propuesta de cierre no encontrada');
  const preserved=previous?.appliedReportSuggestions?.some((old:any)=>snapshotHash(old)===snapshotHash(item));
  const context=await readContext(c,row.context_id),resolved=selection(row,context,item.citation.indices,!preserved),expectedCitation={proposalId:resolved.proposalId,contextId:resolved.contextId,indices:resolved.indices,referenceIds:resolved.referenceIds};
  if(!['conclusion','trabajo'].includes(resolved.section)||resolved.reportId!==content.id||item.componentId!==resolved.componentId||item.target!==(resolved.section==='trabajo'?'trabajos':'conclusiones')||item.id!==resolved.section+':'+resolved.proposalId+':'+resolved.indices.join('-')||snapshotHash(item.texts)!==snapshotHash(resolved.texts)||item.model!==resolved.model||snapshotHash(item.sourceRefs)!==snapshotHash(resolved.sourceRefs)||snapshotHash(item.citation)!==snapshotHash(expectedCitation)||item.beforeHash!==resolved.beforeHash||item.afterHash!==resolved.afterHash||!Number.isFinite(Date.parse(item.appliedAt)))fail('El texto o su procedencia no pertenecen a este informe');
 }
}
export function registerRagProposals(app:FastifyInstance,options:{client:EmbeddingClient;settings?:DecisionSettings;fetcher?:typeof fetch}){
 const gateway=new ProposalGateway(options.settings,options.fetcher);
 const validateSources=async(c:Pick<PoolClient,'query'>,context:any,refs=context.data.package.references)=>{
  await requireActivePieceScope(context.data.input,c);await requireActiveWorkIntent(context.data.input,c);await requireActiveRegionScope(context.data.input,c);await requireCurrentRagOrigin(context.data.input,c);if(!refs.length)return;const status=await options.client.status();if(!status.ready)fail('Modelo local no disponible. Conserva el texto y reintenta.',503);
  for(const ref of refs){
   const row=(await c.query(`SELECT c.text,c.component,s.title FROM local_hpi.rag_chunks c JOIN local_hpi.rag_sources s ON s.id=c.source_id AND s.content_sha256=c.source_version JOIN local_hpi.rag_embeddings e ON e.chunk_id=c.id AND e.text_sha256=c.embedding_sha256 WHERE c.id=$1 AND c.source_id=$2 AND c.source_version=$3 AND e.model_key=$4 AND c.kind=$5 AND s.enabled AND s.validation_status='valid' AND ${ragOriginFilter('$6')} AND c.report_id IS DISTINCT FROM $7::text`,[ref.id,ref.sourceId,ref.sourceVersion,ref.modelKey,context.data.input.section,(context.data.input.originExclusion?.documents||[]).map((d:any)=>d.sha256),context.data.input.reportId])).rows[0];
   if(!row||ref.modelKey!==status.profile.key||row.text!==ref.text||assessTextSafety(row.text,row.component,row.title).status==='review')fail('La fuente o el modelo cambió. Busca de nuevo.');
  }
 };
 app.get(base+'/status',async()=>gateway.availability());
 app.get(base+'/:id',{schema:{params}},async req=>{const row=(await pool.query('SELECT * FROM local_hpi.rag_proposals WHERE id=$1',[(req.params as any).id])).rows[0];if(!row)fail('Propuesta no encontrada',404);return reply(row);});
 app.post(base,{preValidation:async req=>{if(req.body&&typeof req.body==='object'&&Object.keys(req.body).some(k=>!['contextId','provider','referenceIds'].includes(k)))fail('Envía contexto, modo y referencias opcionales',400);},schema:{body:{type:'object',required:['contextId','provider'],additionalProperties:false,properties:{contextId:uuid,provider:{enum:['references','openai']},referenceIds:{type:'array',minItems:1,maxItems:3,uniqueItems:true,items:uuid}}}}},async req=>{
  const b=req.body as {contextId:string;provider:ProposalProvider;referenceIds?:string[]};if(!gateway.availability()[b.provider].enabled)fail('Redacción externa sin configurar',503);
  return transaction(async c=>{
   const context=await readContext(c,b.contextId),chosen=chooseProposalReferences(context,b.referenceIds),packet=proposalPacket(context.data.input,chosen.references),previousBase=[context.package_sha256,b.provider,gateway.model(b.provider),proposalPolicyFor(context.data.input.section,b.provider==='openai')],baseKey=b.provider==='openai'?[...previousBase,generationGuardPolicy]:previousBase,key=snapshotHash(chosen.referenceSelection?[...baseKey,chosen.referenceSelection.sha256]:baseKey);
   const locked=(await c.query('SELECT pg_try_advisory_xact_lock(hashtextextended($1,0)) AS locked',['rag-proposal:'+key])).rows[0].locked;if(!locked)fail('La propuesta ya se está preparando. Espera y vuelve a consultar.');
   await validateSources(c,context,chosen.references);
   const previous=(await c.query("SELECT * FROM local_hpi.rag_proposals WHERE request_key=$1 AND data->>'status' IN ('proposal','abstain')",[key])).rows[0];if(previous)return reply(previous,true);
   const data=await gateway.run(b.provider,packet);
   if(chosen.referenceSelection)data.referenceSelection=chosen.referenceSelection;
   if(data.paragraphs.some(p=>!contextScopeAllows(context.data.input,p.text))){data.status='unavailable';data.paragraphs=[];data.error='scope_mismatch';}
   try{await validateSources(c,context,chosen.references);}catch{data.status='unavailable';data.paragraphs=[];data.error='source_changed';}
   const row=(await c.query('INSERT INTO local_hpi.rag_proposals(context_id,provider,request_key,data) VALUES($1,$2,$3,$4) RETURNING *',[context.id,b.provider,key,data])).rows[0];return reply(row);
  });
 });
 app.post(base+'/:id/resolve',{schema:{params,body:{type:'object',required:['indices'],additionalProperties:false,properties:{indices:{type:'array',minItems:1,maxItems:3,uniqueItems:true,items:{type:'integer',minimum:0,maximum:2}}}}}},async req=>transaction(async c=>{
  const row=(await c.query('SELECT * FROM local_hpi.rag_proposals WHERE id=$1',[(req.params as any).id])).rows[0];if(!row)fail('Propuesta no encontrada',404);const context=await readContext(c,row.context_id);await validateSources(c,context,storedProposalReferences(row.data,context));return selection(row,context,(req.body as any).indices,true);
 }));
}
