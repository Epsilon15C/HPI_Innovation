import type {ComponenteEvaluado,Evaluation} from '../types/hpi';
import type {RagResult} from '../services/rag';
import {otherReportComponents} from '../services/sectionContext';
import type {ResolvedProposal} from '../services/sectionProposals';
export function applySectionProposal(latest:ComponenteEvaluado,reportId:string,result:ResolvedProposal):Partial<ComponenteEvaluado>{
 if(result.section&&result.section!=='recomendacion')return {};
 if(reportId!==result.reportId||latest.id!==result.componentId||latest.tipo!==result.component||latest.comentario!==result.observation||latest.recomendacion!==result.beforeText||!result.text.trim())return {};
 const id='proposal:'+result.proposalId+':'+result.indices.join('-');if(latest.appliedAiSuggestions?.some(item=>item.id===id)||latest.recomendacion.includes(result.text.trim()))return {};
 const beforeText=latest.recomendacion,afterText=[beforeText.trimEnd(),result.text].filter(Boolean).join('\n\n');return {recomendacion:afterText,appliedAiSuggestions:[...(latest.appliedAiSuggestions||[]),{id,target:'recomendacion',text:result.text,model:result.model,sourceRefs:result.sourceRefs,citation:{proposalId:result.proposalId,contextId:result.contextId,indices:result.indices,referenceIds:result.referenceIds},appliedAt:new Date().toISOString(),beforeText,afterText}]};
}
const conclusionKey=(text:string)=>text.normalize('NFKC').toLocaleLowerCase('es').replace(/\s+/gu,' ').trim();
export function applyConclusionProposal(latest:Evaluation,result:ResolvedProposal,appliedAt=new Date().toISOString()):Partial<Evaluation>{
 const component=latest.componentesEvaluados.find(c=>c.id===result.componentId),texts=result.texts;
 if(result.section!=='conclusion'||latest.id!==result.reportId||!component||component.tipo!==result.component||component.comentario!==result.observation||component.recomendacion!==result.recommendation||!Array.isArray(result.beforeItems)||JSON.stringify(latest.conclusiones)!==JSON.stringify(result.beforeItems)||!Array.isArray(texts)||!texts.length||texts.length>3||texts.some(t=>typeof t!=='string'||!t.trim())||result.text!==texts.join('\n\n')||!/^[a-f0-9]{64}$/.test(result.beforeHash||'')||!/^[a-f0-9]{64}$/.test(result.afterHash||''))return {};
 if(result.documentSourceId&&latest.sourceId!==result.documentSourceId)return {};
 if(result.excludeComponents&&JSON.stringify(otherReportComponents(latest,component))!==JSON.stringify(result.excludeComponents))return {};
 const id='conclusion:'+result.proposalId+':'+result.indices.join('-');if(latest.appliedReportSuggestions?.some(r=>r.id===id))return {};
 const seen=new Set(latest.conclusiones.map(conclusionKey));for(const text of texts){const key=conclusionKey(text);if(seen.has(key))return {};seen.add(key);}
 return {conclusiones:[...latest.conclusiones,...texts],appliedReportSuggestions:[...(latest.appliedReportSuggestions||[]),{id,target:'conclusiones',componentId:component.id,texts:[...texts],model:result.model,sourceRefs:[...result.sourceRefs],citation:{proposalId:result.proposalId,contextId:result.contextId,indices:[...result.indices],referenceIds:[...result.referenceIds]},beforeHash:result.beforeHash!,afterHash:result.afterHash!,appliedAt}]};
}
export type ConclusionUndo={reportId:string;beforeItems:string[];afterItems:string[];beforeProvenance:Evaluation['appliedReportSuggestions'];afterProvenance:Evaluation['appliedReportSuggestions']};
export function conclusionUndo(before:Evaluation,patch:Partial<Evaluation>):ConclusionUndo|null{return patch.conclusiones&&patch.appliedReportSuggestions?{reportId:before.id,beforeItems:[...before.conclusiones],afterItems:[...patch.conclusiones],beforeProvenance:before.appliedReportSuggestions,afterProvenance:patch.appliedReportSuggestions}:null;}
export function canUndoConclusion(latest:Evaluation,undo:ConclusionUndo|null){return !!undo&&latest.id===undo.reportId&&JSON.stringify(latest.conclusiones)===JSON.stringify(undo.afterItems)&&JSON.stringify(latest.appliedReportSuggestions)===JSON.stringify(undo.afterProvenance);}
export function undoConclusionProposal(latest:Evaluation,undo:ConclusionUndo|null):Partial<Evaluation>{return canUndoConclusion(latest,undo)?{conclusiones:[...undo!.beforeItems],appliedReportSuggestions:undo!.beforeProvenance}:{};}
export function applyRagResult(latest:ComponenteEvaluado,result:RagResult):Partial<ComponenteEvaluado>{
 if(!['comentario','recomendacion','hallazgo'].includes(result.kind)||/\{[^}]+\}/.test(result.text)||latest.appliedAiSuggestions?.some(item=>item.id===result.id))return {};
 const target=result.kind==='recomendacion'?'recomendacion':'comentario',beforeText=latest[target],text=result.text.trim();
 if(beforeText.includes(text))return {};
 const afterText=[beforeText.trimEnd(),text].filter(Boolean).join('\n\n');
 return {[target]:afterText,appliedAiSuggestions:[...(latest.appliedAiSuggestions||[]),{id:result.id,target,text,model:result.modelKey,sourceRefs:[result.citation],citation:{sourceId:result.sourceId,sourceVersion:result.sourceVersion,sourceTitle:result.sourceTitle,reference:result.reference,score:result.score,...(result.contextId?{contextId:result.contextId}:{})},appliedAt:new Date().toISOString(),beforeText,afterText}]};
}
export function undoRagResult(latest:ComponenteEvaluado,id:string):Partial<ComponenteEvaluado>{
 const applied=latest.appliedAiSuggestions||[],last=applied[applied.length-1];if(!last||last.id!==id||last.afterText===undefined||last.afterText!==latest[last.target])return {};
 return {[last.target]:last.beforeText||'',appliedAiSuggestions:applied.slice(0,-1)};
}
