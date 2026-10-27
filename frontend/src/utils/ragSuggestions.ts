import type {ComponenteEvaluado,Evaluation} from '../types/hpi';
import type {RagResult} from '../services/rag';
import {otherReportComponents,type ReportListTarget} from '../services/sectionContext';
import type {ResolvedProposal} from '../services/sectionProposals';
export function applySectionProposal(latest:ComponenteEvaluado,reportId:string,result:ResolvedProposal):Partial<ComponenteEvaluado>{
 if(result.section&&result.section!=='recomendacion')return {};
 if(reportId!==result.reportId||latest.id!==result.componentId||latest.tipo!==result.component||latest.comentario!==result.observation||latest.recomendacion!==result.beforeText||!result.text.trim())return {};
 const id='proposal:'+result.proposalId+':'+result.indices.join('-');if(latest.appliedAiSuggestions?.some(item=>item.id===id)||latest.recomendacion.includes(result.text.trim()))return {};
 const beforeText=latest.recomendacion,afterText=[beforeText.trimEnd(),result.text].filter(Boolean).join('\n\n');return {recomendacion:afterText,appliedAiSuggestions:[...(latest.appliedAiSuggestions||[]),{id,target:'recomendacion',text:result.text,model:result.model,sourceRefs:result.sourceRefs,citation:{proposalId:result.proposalId,contextId:result.contextId,indices:result.indices,referenceIds:result.referenceIds},appliedAt:new Date().toISOString(),beforeText,afterText}]};
}
const conclusionKey=(text:string)=>text.normalize('NFKC').toLocaleLowerCase('es').replace(/\s+/gu,' ').trim();
export function applyReportListProposal(latest:Evaluation,result:ResolvedProposal,target:ReportListTarget,appliedAt=new Date().toISOString()):Partial<Evaluation>{
 const component=latest.componentesEvaluados.find(c=>c.id===result.componentId),texts=result.texts;
 if(result.section!==(target==='trabajos'?'trabajo':'conclusion')||latest.id!==result.reportId||!component||component.tipo!==result.component||component.comentario!==result.observation||component.recomendacion!==result.recommendation||!Array.isArray(result.beforeItems)||JSON.stringify(latest[target])!==JSON.stringify(result.beforeItems)||!Array.isArray(texts)||!texts.length||texts.length>3||texts.some(t=>typeof t!=='string'||!t.trim())||result.text!==texts.join('\n\n')||!/^[a-f0-9]{64}$/.test(result.beforeHash||'')||!/^[a-f0-9]{64}$/.test(result.afterHash||''))return {};
 if(result.documentSourceId&&latest.sourceId!==result.documentSourceId)return {};
 if(result.excludeComponents&&JSON.stringify(otherReportComponents(latest,component))!==JSON.stringify(result.excludeComponents))return {};
 const id=result.section+':'+result.proposalId+':'+result.indices.join('-');if(latest.appliedReportSuggestions?.some(r=>r.id===id))return {};
 const seen=new Set(latest[target].map(conclusionKey));for(const text of texts){const key=conclusionKey(text);if(seen.has(key))return {};seen.add(key);}
 return {[target]:[...latest[target],...texts],appliedReportSuggestions:[...(latest.appliedReportSuggestions||[]),{id,target,componentId:component.id,texts:[...texts],model:result.model,sourceRefs:[...result.sourceRefs],citation:{proposalId:result.proposalId,contextId:result.contextId,indices:[...result.indices],referenceIds:[...result.referenceIds]},beforeHash:result.beforeHash!,afterHash:result.afterHash!,appliedAt}]};
}
export const applyConclusionProposal=(latest:Evaluation,result:ResolvedProposal,appliedAt?:string)=>applyReportListProposal(latest,result,'conclusiones',appliedAt);
export const applyWorkProposal=(latest:Evaluation,result:ResolvedProposal,appliedAt?:string)=>applyReportListProposal(latest,result,'trabajos',appliedAt);
export type ReportListUndo={target:ReportListTarget;reportId:string;beforeItems:string[];afterItems:string[];beforeProvenance:Evaluation['appliedReportSuggestions'];afterProvenance:Evaluation['appliedReportSuggestions']};
export type ConclusionUndo=ReportListUndo;
export function reportListUndo(before:Evaluation,patch:Partial<Evaluation>,target:ReportListTarget):ReportListUndo|null{return patch[target]&&patch.appliedReportSuggestions?{target,reportId:before.id,beforeItems:[...before[target]],afterItems:[...patch[target]!],beforeProvenance:before.appliedReportSuggestions,afterProvenance:patch.appliedReportSuggestions}:null;}
export function canUndoReportList(latest:Evaluation,undo:ReportListUndo|null){return !!undo&&latest.id===undo.reportId&&JSON.stringify(latest[undo.target])===JSON.stringify(undo.afterItems)&&JSON.stringify(latest.appliedReportSuggestions)===JSON.stringify(undo.afterProvenance);}
export function undoReportListProposal(latest:Evaluation,undo:ReportListUndo|null):Partial<Evaluation>{return canUndoReportList(latest,undo)?{[undo!.target]:[...undo!.beforeItems],appliedReportSuggestions:undo!.beforeProvenance}:{};}
export const conclusionUndo=(before:Evaluation,patch:Partial<Evaluation>)=>reportListUndo(before,patch,'conclusiones');
export const workUndo=(before:Evaluation,patch:Partial<Evaluation>)=>reportListUndo(before,patch,'trabajos');
export const canUndoConclusion=canUndoReportList;
export const undoConclusionProposal=undoReportListProposal;
export const undoWorkProposal=undoReportListProposal;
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
