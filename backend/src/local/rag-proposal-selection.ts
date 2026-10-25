import {snapshotHash} from './domain.js';
import {proposalPacket} from './rag-proposal-engine.js';
import type {ContextCandidate,ContextInput} from './rag-context.js';
export type ReferenceSelection={policy:'proposal-references-v1';contextSha256:string;referenceIds:string[];availableReferences:number;includedReferences:number;packetBytes:number;fullPacketBytes:number;sha256:string};
type Context={package_sha256:string;data:{input:ContextInput;package:{references:ContextCandidate[]}}};
const fail=(text:string):never=>{throw Object.assign(Error(text),{statusCode:400});};
export function chooseProposalReferences(context:Context,ids?:string[]){
 const all=context.data.package.references;
 if(ids===undefined)return {references:all,referenceSelection:undefined};
 if(!Array.isArray(ids)||ids.length<1||ids.length>3||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!all.some(ref=>ref.id===id)))fail('Selecciona referencias disponibles de esta búsqueda.');
 const references=all.filter(ref=>ids.includes(ref.id)),data={policy:'proposal-references-v1' as const,contextSha256:context.package_sha256,referenceIds:references.map(ref=>ref.id),availableReferences:all.length,includedReferences:references.length,packetBytes:Buffer.byteLength(JSON.stringify(proposalPacket(context.data.input,references)),'utf8'),fullPacketBytes:Buffer.byteLength(JSON.stringify(proposalPacket(context.data.input,all)),'utf8')};
 return {references,referenceSelection:{...data,sha256:snapshotHash(data)}};
}
export function storedProposalReferences(data:{referenceSelection?:ReferenceSelection;packet:unknown},context:Context){
 if(data.referenceSelection===undefined)return context.data.package.references;
 const chosen=chooseProposalReferences(context,data.referenceSelection?.referenceIds);
 if(!chosen.referenceSelection||snapshotHash(chosen.referenceSelection)!==snapshotHash(data.referenceSelection)||snapshotHash(data.packet)!==snapshotHash(proposalPacket(context.data.input,chosen.references)))fail('La selección de referencias guardada no coincide con la propuesta.');
 return chosen.references;
}
