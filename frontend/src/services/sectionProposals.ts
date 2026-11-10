type GuardUsage={inputTokens:number|null;outputTokens:number|null;cachedInputTokens:number|null;providerRequests:number};
export type SectionProposal={guard?:{input:{status:'allowed'|'review'|'unavailable';usage:GuardUsage}|null;output:{status:'allowed'|'review'|'unavailable';usage:GuardUsage}|null};generationUsage?:GuardUsage;referenceSelection?:{referenceIds:string[];includedReferences:number;availableReferences:number;packetBytes:number;fullPacketBytes:number};id:string;contextId:string;provider:'references'|'openai';status:'proposal'|'abstain'|'unavailable';error?:string;modelResolved:string|null;modelRequested:string;reused:boolean;paragraphs:{text:string;citations:{reference:string;quote:string}[]}[];usage:{inputTokens:number|null;outputTokens:number|null;cachedInputTokens:number|null;providerRequests:number;latencyMs:number}};
export type ResolvedProposal={proposalId:string;contextId:string;reportId:string;componentId:string;component:string;observation:string;beforeText:string;text:string;indices:number[];referenceIds:string[];sourceRefs:string[];model:string;section?:'recomendacion'|'conclusion'|'trabajo';excludeComponents?:string[];documentSourceId?:string;texts?:string[];beforeItems?:string[];recommendation?:string;beforeHash?:string;afterHash?:string};
export async function proposalRequest<T>(path:string,body?:unknown,signal?:AbortSignal):Promise<T>{
 let response:Response;try{response=await fetch('/api/local/rag/proposals'+path,{method:body===undefined?'GET':'POST',headers:body===undefined?{}:{'Content-Type':'application/json'},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:signal?AbortSignal.any([signal,AbortSignal.timeout(30000)]):AbortSignal.timeout(30000)});}catch(e){if(signal?.aborted)throw e;throw Error('No se pudo completar la propuesta. Vuelve a prepararla para recuperar un resultado idéntico si ya terminó.');}
 const data=await response.json().catch(()=>({error:'Respuesta no disponible'}));if(!response.ok)throw Error(data.error||data.message||'No se pudo preparar la propuesta');return data;
}

export function proposalReference<T extends {id:string}>(proposal:Pick<SectionProposal,'referenceSelection'>,references:T[],alias:string):T|undefined{
 const selected=proposal.referenceSelection?references.filter(r=>proposal.referenceSelection!.referenceIds.includes(r.id)):references;
 return /^r[1-3]$/.test(alias)?selected[Number(alias.slice(1))-1]:undefined;
}
export function selectedProposalReferences(proposal:SectionProposal,references:{id:string}[],indices:number[]){
 const chosen=new Set(indices.flatMap(i=>(proposal.paragraphs[i]?.citations||[]).flatMap(c=>{const ref=proposalReference(proposal,references,c.reference);return ref?[ref.id]:[];})));
 return references.filter(ref=>chosen.has(ref.id)).map(ref=>ref.id);
}

export function proposalSafetyMessage(proposal:SectionProposal){
 if(!proposal.guard)return null;
 if([proposal.guard.input,proposal.guard.output].some(stage=>stage?.status==='review'))return 'Revisa los textos y sus fuentes antes de redactar. Puedes conservar tu edición.';
 if([proposal.guard.input,proposal.guard.output].some(stage=>stage?.status==='unavailable'))return 'No se pudo completar la comprobación de seguridad. Tu texto se conserva.';
 return null;
}
export function proposalStageUsage(proposal:SectionProposal){
 if(!proposal.guard)return null;
 const rows=[['Entrada',proposal.guard.input?.usage],['Redacción',proposal.generationUsage],['Salida',proposal.guard.output?.usage]] as const;
 return rows.filter(([,usage])=>usage?.providerRequests).map(([name,usage])=>`${name}: ${usage!.inputTokens??'—'} entrada / ${usage!.outputTokens??'—'} salida`).join(' · ');
}
