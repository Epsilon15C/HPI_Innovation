import type {ComponenteEvaluado} from '../types/hpi';
import {ragRequest,type RagResult} from './rag';
export const sectionContextInput=(reportId:string,component:ComponenteEvaluado)=>({reportId,componentId:component.id,component:component.tipo,observation:component.comentario,currentText:component.recomendacion,section:'recomendacion' as const});
export const sectionContextSignature=(reportId:string,component:ComponenteEvaluado)=>JSON.stringify([reportId,component.id,component.tipo,component.comentario,component.recomendacion]);
export type SectionContext={id:string;packageSha256:string;package:{references:Omit<RagResult,'enabled'|'reviewNote'>[]};budget:{usedBytes:number;maxBytes:number;estimatedTokens:number};selection:{duplicates:number;budget:number;variables:number};usage:null};
export const prepareSectionContext=(reportId:string,component:ComponenteEvaluado,signal:AbortSignal)=>ragRequest<SectionContext>('context','',sectionContextInput(reportId,component),undefined,signal);
