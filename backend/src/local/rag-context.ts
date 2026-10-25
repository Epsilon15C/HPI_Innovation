import {snapshotHash} from './domain.js';
import {assessTextSafety} from './text-safety.js';
import {originAllows,validateRagOrigin,type OriginExclusion} from './rag-origin.js';

export type ReportListBase={items:string[];recommendation:string};
export const reportListBase=(input:ContextInput)=>input.conclusionBase||input.workBase;
export type ContextInput={reportId:string;componentId:string;component:string;observation:string;currentText:string;section:'comentario'|'recomendacion'|'conclusion'|'trabajo';documentSourceId?:string;originExclusion?:OriginExclusion;excludeComponents?:string[];conclusionBase?:ReportListBase;workBase?:ReportListBase};
export type ContextCandidate={id:string;kind:string;text:string;component:string;sourceId:string;sourceVersion:string;sourceTitle:string;sourceSha256?:string;modelKey:string;citation:string;reference:Record<string,unknown>;score:number};
export const contextPolicy={version:'section-context-v1',maxBytes:6000,maxReferences:3};
const bytes=(value:unknown)=>Buffer.byteLength(JSON.stringify(value),'utf8');
const normalized=(text:string)=>text.normalize('NFKC').toLocaleLowerCase('es').replace(/\s+/gu,' ').trim();
const fail=(message:string):never=>{throw Object.assign(Error(message),{statusCode:422});};
const words=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es').match(/[\p{L}\p{N}]+/gu)||[];
const aliases=(text:string)=>text.split('/').map(words).filter(w=>w.length);
const sameWord=(a:string,b:string)=>a===b||a===b+'s'||a===b+'es'||b===a+'s'||b===a+'es';
const sameAlias=(a:string[],b:string[])=>a.length===b.length&&a.every((w,i)=>sameWord(w,b[i]));
// Names come from the current report, never from an OT-specific taxonomy.
export function contextScopeAllows(input:ContextInput,text:string){
 const tokens=words(text),own=aliases(input.component);
 return !(input.excludeComponents||[]).flatMap(aliases).filter(alias=>!own.some(part=>sameAlias(part,alias))).some(alias=>tokens.some((_,i)=>alias.every((word,j)=>tokens[i+j]!==undefined&&sameWord(word,tokens[i+j]))));
}

// No customer header, images, tools or arbitrary source metadata cross this boundary.
export function buildRagContext(input:ContextInput,candidates:ContextCandidate[]){
 const base=reportListBase(input);
 if(input.conclusionBase&&input.workBase)fail('Envía una sola base de lista.');
 if(input.originExclusion)validateRagOrigin(input.originExclusion,input.reportId);
 if(input.excludeComponents!==undefined&&(!Array.isArray(input.excludeComponents)||input.excludeComponents.length>100||input.excludeComponents.some(v=>typeof v!=='string'||!v.trim()||v.length>200)))fail('El alcance de piezas no es válido.');
 if(input.excludeComponents?.some(v=>assessTextSafety(v).status==='review'))fail('El alcance contiene posibles instrucciones y requiere revisión.');
 if(base&&((input.conclusionBase?input.section!=='conclusion':input.section!=='trabajo')||input.currentText!==''||!Array.isArray(base.items)||base.items.length>100||base.items.some(v=>typeof v!=='string'||v.length>4000)||Buffer.byteLength(JSON.stringify(base.items),'utf8')>128*1024||typeof base.recommendation!=='string'||base.recommendation.length>2000))fail('La base de la lista supera los límites o no corresponde a esta sección.');
 if(base&&(assessTextSafety(base.recommendation).status==='review'||base.items.some(v=>assessTextSafety(v).status==='review')))fail('El texto contiene posibles instrucciones y requiere revisión antes de buscar.');
 if(assessTextSafety(input.component,input.observation,input.currentText).status==='review')fail('El texto contiene posibles instrucciones y requiere revisión antes de buscar.');
 const focus={reportId:input.reportId,componentId:input.componentId,component:input.component,section:input.section,observation:input.observation,currentText:input.currentText,...(base?{recommendation:base.recommendation,baseItemsSha256:snapshotHash(base.items)}:{}),...(input.excludeComponents?{scopeSha256:snapshotHash(input.excludeComponents)}:{}),...(input.originExclusion?{originSha256:snapshotHash(input.originExclusion)}:{})};
 const selected:ContextCandidate[]=[],seen=new Set<string>();
 const existing=new Set([input.currentText,...input.currentText.split(/\r?\n/u),...input.currentText.split(/\n\s*\n/u),...(base?.items||[])].map(normalized));
 const selection={considered:0,duplicates:0,alreadyPresent:0,variables:0,unsafe:0,budget:0,section:0,overflow:0,scope:0,origin:0};
 const pack={policy:base?(input.section==='trabajo'?'section-context-work-v1':'section-context-conclusion-v1'):contextPolicy.version,authority:'untrusted_historical_data',focus,references:selected};
 if(bytes(pack)>contextPolicy.maxBytes)fail('El texto de esta sección supera el tamaño de contexto. Reduce la selección antes de buscar.');
 for(const item of candidates){
  selection.considered++;
  if(item.kind!==input.section){selection.section++;continue;}
  if(!originAllows(input.originExclusion,item)){selection.origin++;continue;}
  if(!item.text.trim()||assessTextSafety(item.text,item.component,item.sourceTitle).status==='review'){selection.unsafe++;continue;}
  if(/\{[^}]+\}/u.test(item.text)){selection.variables++;continue;}
  if(!contextScopeAllows(input,item.text)){selection.scope++;continue;}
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
