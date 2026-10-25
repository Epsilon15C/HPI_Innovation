import type {ComponenteEvaluado} from '../types/hpi';
import type {RagResult} from '../services/rag';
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
