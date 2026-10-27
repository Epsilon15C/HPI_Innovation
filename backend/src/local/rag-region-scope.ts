import type {RegionScopeConfig} from '../../../shared/rag-vocabulary.js';
export type {RegionScopeConfig} from '../../../shared/rag-vocabulary.js';
import {snapshotHash} from './domain.js';
import {assessTextSafety} from './text-safety.js';
export type RegionScopeProfile={policy:'region-context-v1';version:string;sha256:string;config:RegionScopeConfig};
const words=(s:string)=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('es').match(/[\p{L}\p{N}]+/gu)||[];
const equal=(a:string,b:string)=>a===b||a===b+'s'||a===b+'es'||b===a+'s'||b===a+'es';
const contains=(tokens:string[],term:string[])=>tokens.some((_,i)=>term.every((word,j)=>tokens[i+j]!==undefined&&equal(word,tokens[i+j])));
const only=(v:any,keys:string[])=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const fail=(s:string):never=>{throw Object.assign(Error(s),{statusCode:422});};
export function validateRegionScopeConfig(value:unknown):asserts value is RegionScopeConfig{
 const c=value as any;if(!only(c,['schemaVersion','regions'])||c.schemaVersion!==1||!Array.isArray(c.regions)||!c.regions.length||c.regions.length>32||Buffer.byteLength(JSON.stringify(c),'utf8')>16000)fail('El vocabulario de zonas no tiene un formato válido.');
 const ids=new Set<string>(),terms:{id:string;tokens:string[]}[]=[];
 for(const row of c.regions){
  if(!only(row,['id','role','aliases'])||typeof row.id!=='string'||!/^[a-z][a-z0-9_]{0,49}$/u.test(row.id)||ids.has(row.id)||!['context','reference'].includes(row.role)||!Array.isArray(row.aliases)||!row.aliases.length||row.aliases.length>16)fail('La zona o su rol no son válidos.');ids.add(row.id);
  for(const alias of row.aliases){
   if(typeof alias!=='string'||alias.trim().length<2||alias.length>80||!/^[\p{L}\p{M}\p{N} -]+$/u.test(alias)||assessTextSafety(alias).status==='review')fail('El término de zona requiere revisión.');
   const tokens=words(alias);if(!tokens.length||terms.some(t=>t.tokens.length===tokens.length&&contains(t.tokens,tokens)||t.id!==row.id&&(contains(t.tokens,tokens)||contains(tokens,t.tokens))))fail('Hay términos de zona repetidos o solapados entre entradas.');terms.push({id:row.id,tokens});
  }
 }
}
export function validateRegionScopeProfile(value:unknown):asserts value is RegionScopeProfile{
 const p=value as any;if(!only(p,['policy','version','sha256','config'])||p.policy!=='region-context-v1'||typeof p.version!=='string'||!/^[1-9][0-9]{0,18}$/u.test(p.version))fail('La política de zonas no es compatible.');validateRegionScopeConfig(p.config);if(p.sha256!==snapshotHash(p.config))fail('El vocabulario de zonas no coincide con su huella.');
}
type Context={observation:string;currentText:string;workBase?:{recommendation:string};conclusionBase?:{recommendation:string};regionScope?:RegionScopeProfile};
export const regionContextText=(input:Context)=>[input.observation,input.conclusionBase?.recommendation??input.workBase?.recommendation??input.currentText].join('\n');
// A textual context requirement; it does not establish geometry, polarity or mechanical suitability.
export function regionScopeMatcher(context:string,profile:RegionScopeProfile){
 validateRegionScopeProfile(profile);const rows=profile.config.regions.map(r=>({...r,terms:r.aliases.map(words)})),matches=(text:string)=>{const tokens=words(text);return rows.filter(r=>r.terms.some(t=>contains(tokens,t)));},present=new Set(matches(context).map(r=>r.id));
 const explain=(text:string)=>{const mentioned=matches(text),missing=mentioned.filter(r=>r.role==='context'&&!present.has(r.id)).map(r=>r.id);return {allowed:!missing.length,status:missing.length?'missing_context':'allowed',missing,mentioned:mentioned.map(r=>r.id)};};
 return {explain,allows:(text:string)=>explain(text).allowed};
}
export const regionScopeAllows=(input:Context,text:string)=>!input.regionScope||regionScopeMatcher(regionContextText(input),input.regionScope).allows(text);
