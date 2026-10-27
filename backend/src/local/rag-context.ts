import {workIntentMatcher,workIntentAllows,validateWorkIntentProfile,type WorkIntentProfile} from './rag-work-intent.js';
import {pieceScopeMatcher,pieceScopeAllows,contextScopeHash,validatePieceScopeProfile,type PieceScopeProfile} from './rag-piece-scope.js';
import {snapshotHash} from './domain.js';
import {regionContextText,regionScopeMatcher,regionScopeAllows,validateRegionScopeProfile,type RegionScopeProfile} from './rag-region-scope.js';
import {assessTextSafety} from './text-safety.js';
import {originAllows,validateRagOrigin,type OriginExclusion} from './rag-origin.js';

export type ReportListBase={items:string[];recommendation:string};
export const reportListBase=(input:ContextInput)=>input.conclusionBase||input.workBase;
export type ContextInput={reportId:string;componentId:string;component:string;observation:string;currentText:string;section:'comentario'|'recomendacion'|'conclusion'|'trabajo';documentSourceId?:string;originExclusion?:OriginExclusion;excludeComponents?:string[];conclusionBase?:ReportListBase;workBase?:ReportListBase;pieceScope?:PieceScopeProfile;workIntent?:WorkIntentProfile;regionScope?:RegionScopeProfile};
export type ContextCandidate={id:string;kind:string;text:string;component:string;sourceId:string;sourceVersion:string;sourceTitle:string;sourceSha256?:string;modelKey:string;citation:string;reference:Record<string,unknown>;score:number};
export const contextPolicy={version:'section-context-v1',maxBytes:6000,maxReferences:3};
const bytes=(value:unknown)=>Buffer.byteLength(JSON.stringify(value),'utf8');
const normalized=(text:string)=>text.normalize('NFKC').toLocaleLowerCase('es').replace(/\s+/gu,' ').trim();
const fail=(message:string):never=>{throw Object.assign(Error(message),{statusCode:422});};
export const contextScopeAllows=(input:ContextInput,text:string,component='')=>pieceScopeAllows(input,text,component)&&workIntentAllows(input,text)&&regionScopeAllows(input,text);

// No customer header, images, tools or arbitrary source metadata cross this boundary.
export function buildRagContext(input:ContextInput,candidates:ContextCandidate[]){
 if(input.regionScope)validateRegionScopeProfile(input.regionScope);
 if(input.workIntent){validateWorkIntentProfile(input.workIntent);if(input.section!=='trabajo'||!input.workBase)fail('El alcance de trabajos requiere su recomendación actual.');}
 const base=reportListBase(input);if(input.pieceScope)validatePieceScopeProfile(input.pieceScope);
 if(input.conclusionBase&&input.workBase)fail('Envía una sola base de lista.');
 if(input.originExclusion)validateRagOrigin(input.originExclusion,input.reportId);
 if(input.excludeComponents!==undefined&&(!Array.isArray(input.excludeComponents)||input.excludeComponents.length>100||input.excludeComponents.some(v=>typeof v!=='string'||!v.trim()||v.length>200)))fail('El alcance de piezas no es válido.');
 if(input.excludeComponents?.some(v=>assessTextSafety(v).status==='review'))fail('El alcance contiene posibles instrucciones y requiere revisión.');
 if(base&&((input.conclusionBase?input.section!=='conclusion':input.section!=='trabajo')||input.currentText!==''||!Array.isArray(base.items)||base.items.length>100||base.items.some(v=>typeof v!=='string'||v.length>4000)||Buffer.byteLength(JSON.stringify(base.items),'utf8')>128*1024||typeof base.recommendation!=='string'||base.recommendation.length>2000))fail('La base de la lista supera los límites o no corresponde a esta sección.');
 if(base&&(assessTextSafety(base.recommendation).status==='review'||base.items.some(v=>assessTextSafety(v).status==='review')))fail('El texto contiene posibles instrucciones y requiere revisión antes de buscar.');
 if(assessTextSafety(input.component,input.observation,input.currentText).status==='review')fail('El texto contiene posibles instrucciones y requiere revisión antes de buscar.');
 const focus={reportId:input.reportId,componentId:input.componentId,component:input.component,section:input.section,observation:input.observation,currentText:input.currentText,...(base?{recommendation:base.recommendation,baseItemsSha256:snapshotHash(base.items)}:{}),...(contextScopeHash(input)?{scopeSha256:contextScopeHash(input)}:{}),...(input.originExclusion?{originSha256:snapshotHash(input.originExclusion)}:{})};
 const selected:ContextCandidate[]=[],seen=new Set<string>(),allows=pieceScopeMatcher(input),intent=input.workIntent?workIntentMatcher(input.workBase!.recommendation,input.workIntent):null,region=input.regionScope?regionScopeMatcher(regionContextText(input),input.regionScope):null;
 const textKey=input.pieceScope?.policy==='piece-scope-v3'?(text:string)=>normalized(text).normalize('NFD').replace(/\u0301/gu,'').normalize('NFC').replace(/[.!?;:]+$/u,'').trim():normalized;
 const existing=new Set([input.currentText,...input.currentText.split(/\r?\n/u),...input.currentText.split(/\n\s*\n/u),...(base?.items||[])].map(textKey));
 const selection={considered:0,duplicates:0,alreadyPresent:0,variables:0,unsafe:0,budget:0,section:0,overflow:0,scope:0,origin:0,...(intent?{intent:0}:{}),...(region?{region:0}:{})};
 const version=input.pieceScope?.policy==='piece-scope-v3'?'v3':input.pieceScope?'v2':'v1';
 const pack={policy:input.workIntent?'section-context-work-v4':base?(input.section==='trabajo'?'section-context-work-':'section-context-conclusion-')+version:'section-context-'+version,authority:'untrusted_historical_data',focus,references:selected};
 if(bytes(pack)>contextPolicy.maxBytes)fail('El texto de esta sección supera el tamaño de contexto. Reduce la selección antes de buscar.');
 for(const item of candidates){
  selection.considered++;
  if(item.kind!==input.section){selection.section++;continue;}
  if(!originAllows(input.originExclusion,item)){selection.origin++;continue;}
  if(!item.text.trim()||assessTextSafety(item.text,item.component,item.sourceTitle).status==='review'){selection.unsafe++;continue;}
  if(/\{[^}]+\}/u.test(item.text)){selection.variables++;continue;}
  if(!allows(item.text,item.component)){selection.scope++;continue;}
  if(intent&&existing.has(textKey(item.text))){selection.alreadyPresent++;continue;}
  if(intent&&!intent.allows(item.text)){selection.intent=(selection.intent||0)+1;continue;}
  if(region&&!region.allows(item.text)){selection.region=(selection.region||0)+1;continue;}
  const key=textKey(item.text);if(existing.has(key)){selection.alreadyPresent++;continue;}if(seen.has(key)){selection.duplicates++;continue;}seen.add(key);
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
 return {...(intent?{intent:{status:intent.status,actions:intent.actions}}:{}),input,package:pack,packageSha256:snapshotHash(pack),selection,budget:{unit:'utf8_bytes',maxBytes:contextPolicy.maxBytes,usedBytes,maxReferences:contextPolicy.maxReferences,estimatedTokens:Math.ceil(usedBytes/3),estimateMethod:'ceil(utf8_bytes/3); orientativo, no tokenizador del proveedor'},usage:null};
}
