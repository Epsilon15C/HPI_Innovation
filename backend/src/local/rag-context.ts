import {snapshotHash} from './domain.js';
import {assessTextSafety} from './text-safety.js';

export type ContextInput={reportId:string;componentId:string;component:string;observation:string;currentText:string;section:'comentario'|'recomendacion'|'conclusion'|'trabajo'};
export type ContextCandidate={id:string;kind:string;text:string;component:string;sourceId:string;sourceVersion:string;sourceTitle:string;sourceSha256?:string;modelKey:string;citation:string;reference:Record<string,unknown>;score:number};
export const contextPolicy={version:'section-context-v1',maxBytes:6000,maxReferences:3};
const bytes=(value:unknown)=>Buffer.byteLength(JSON.stringify(value),'utf8');
const normalized=(text:string)=>text.normalize('NFKC').toLocaleLowerCase('es').replace(/\s+/gu,' ').trim();
const fail=(message:string):never=>{throw Object.assign(Error(message),{statusCode:422});};

// No customer header, images, tools or arbitrary source metadata cross this boundary.
export function buildRagContext(input:ContextInput,candidates:ContextCandidate[]){
 if(assessTextSafety(input.component,input.observation,input.currentText).status==='review')fail('El texto contiene posibles instrucciones y requiere revisión antes de buscar.');
 const focus={reportId:input.reportId,componentId:input.componentId,component:input.component,section:input.section,observation:input.observation,currentText:input.currentText};
 const selected:ContextCandidate[]=[],seen=new Set<string>();
 const existing=new Set([input.currentText,...input.currentText.split(/\r?\n/u),...input.currentText.split(/\n\s*\n/u)].map(normalized));
 const selection={considered:0,duplicates:0,alreadyPresent:0,variables:0,unsafe:0,budget:0,section:0,overflow:0};
 const pack={policy:contextPolicy.version,authority:'untrusted_historical_data',focus,references:selected};
 if(bytes(pack)>contextPolicy.maxBytes)fail('El texto de esta sección supera el tamaño de contexto. Reduce la selección antes de buscar.');
 for(const item of candidates){
  selection.considered++;
  if(item.kind!==input.section){selection.section++;continue;}
  if(!item.text.trim()||assessTextSafety(item.text,item.component,item.sourceTitle).status==='review'){selection.unsafe++;continue;}
  if(/\{[^}]+\}/u.test(item.text)){selection.variables++;continue;}
  const key=normalized(item.text);if(existing.has(key)){selection.alreadyPresent++;continue;}if(seen.has(key)){selection.duplicates++;continue;}seen.add(key);
  if(selected.length>=contextPolicy.maxReferences){selection.overflow++;continue;}
  const reference:Record<string,unknown>={reviewStatus:'pendiente_revision'};
  if(Array.isArray(item.reference.pages))reference.pages=item.reference.pages.filter(p=>Number.isInteger(p)&&Number(p)>0).slice(0,20);
  const file=item.reference.file;
  if(typeof file==='string'&&file.length<=240&&assessTextSafety(file).status==='clear')reference.file=file;
  const candidate:ContextCandidate={id:item.id,kind:item.kind,text:item.text,component:item.component,sourceId:item.sourceId,sourceVersion:item.sourceVersion,sourceTitle:item.sourceTitle,modelKey:item.modelKey,citation:item.citation,score:item.score,reference};
  if(item.sourceSha256&&/^[a-f0-9]{64}$/.test(item.sourceSha256))candidate.sourceSha256=item.sourceSha256;
  selected.push(candidate);
  if(bytes(pack)>contextPolicy.maxBytes){selected.pop();selection.budget++;}
 }
 const usedBytes=bytes(pack);
 return {input,package:pack,packageSha256:snapshotHash(pack),selection,budget:{unit:'utf8_bytes',maxBytes:contextPolicy.maxBytes,usedBytes,maxReferences:contextPolicy.maxReferences,estimatedTokens:Math.ceil(usedBytes/3),estimateMethod:'ceil(utf8_bytes/3); orientativo, no tokenizador del proveedor'},usage:null};
}
