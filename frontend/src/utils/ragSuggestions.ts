import type {ComponenteEvaluado} from '../types/hpi';
import type {RagResult} from '../services/rag';
import type {ResolvedProposal} from '../services/sectionProposals';
export function applySectionProposal(latest:ComponenteEvaluado,reportId:string,result:ResolvedProposal):Partial<ComponenteEvaluado>{
 if(reportId!==result.reportId||latest.id!==result.componentId||latest.tipo!==result.component||latest.comentario!==result.observation||latest.recomendacion!==result.beforeText||!result.text.trim())return {};
 const id='proposal:'+result.proposalId+':'+result.indices.join('-');if(latest.appliedAiSuggestions?.some(item=>item.id===id)||latest.recomendacion.includes(result.text.trim()))return {};
 const beforeText=latest.recomendacion,afterText=[beforeText.trimEnd(),result.text].filter(Boolean).join('\n\n');return {recomendacion:afterText,appliedAiSuggestions:[...(latest.appliedAiSuggestions||[]),{id,target:'recomendacion',text:result.text,model:result.model,sourceRefs:result.sourceRefs,citation:{proposalId:result.proposalId,contextId:result.contextId,indices:result.indices,referenceIds:result.referenceIds},appliedAt:new Date().toISOString(),beforeText,afterText}]};
}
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
