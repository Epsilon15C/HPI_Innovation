import type {WorkIntentConfig} from '../../../shared/rag-vocabulary.js';
export type {WorkIntentConfig} from '../../../shared/rag-vocabulary.js';
import {snapshotHash} from './domain.js';
import {assessTextSafety} from './text-safety.js';
export type WorkIntentProfile={policy:'work-intent-v1';version:string;sha256:string;config:WorkIntentConfig};
const fail=(text:string):never=>{throw Object.assign(Error(text),{statusCode:422});};
const only=(v:any,keys:string[])=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
const words=(text:string)=>text.normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('es').match(/[\p{L}\p{N}]+/gu)||[];
const equal=(a:string,b:string)=>a===b||a===b+'s'||a===b+'es'||b===a+'s'||b===a+'es';
const same=(a:string[],b:string[])=>a.length===b.length&&a.every((w,i)=>equal(w,b[i]));
const contains=(tokens:string[],term:string[])=>tokens.some((_,i)=>term.every((word,j)=>tokens[i+j]!==undefined&&equal(word,tokens[i+j])));
export function validateWorkIntentConfig(value:unknown):asserts value is WorkIntentConfig{
 const c=value as any;if(!only(c,['schemaVersion','actions','reviewTerms'])||c.schemaVersion!==1||!Array.isArray(c.actions)||!c.actions.length||c.actions.length>32||!Array.isArray(c.reviewTerms)||!c.reviewTerms.length||c.reviewTerms.length>16||Buffer.byteLength(JSON.stringify(c),'utf8')>16000)fail('El vocabulario de trabajos no tiene un formato válido.');
 const ids=new Set<string>(),terms:string[][]=[],controls:string[][]=[];
 const term=(s:unknown)=>{if(typeof s!=='string'||s.trim().length<2||s.length>80||!/^[\p{L}\p{M}\p{N} -]+$/u.test(s)||assessTextSafety(s).status==='review')fail('El término de trabajo requiere revisión.');const tokens=words(s as string);if(!tokens.length)fail('El término de trabajo está vacío.');return tokens;};
 for(const action of c.actions){
  if(!only(action,['id','role','aliases'])||typeof action.id!=='string'||!/^[a-z][a-z0-9_]{0,49}$/.test(action.id)||ids.has(action.id)||!['main','auxiliary'].includes(action.role)||!Array.isArray(action.aliases)||!action.aliases.length||action.aliases.length>16)fail('La acción o su rol no son válidos.');ids.add(action.id);
  for(const alias of action.aliases){const tokens=term(alias);if(terms.some(t=>same(t,tokens)))fail('Hay acciones repetidas o ambiguas.');terms.push(tokens);}
 }
 for(const control of c.reviewTerms){const tokens=term(control);if(terms.some(t=>same(t,tokens))||controls.some(t=>same(t,tokens)))fail('Hay señales de revisión repetidas o ambiguas.');controls.push(tokens);}
}
export function validateWorkIntentProfile(value:unknown):asserts value is WorkIntentProfile{
 const p=value as any;if(!only(p,['policy','version','sha256','config'])||p.policy!=='work-intent-v1'||typeof p.version!=='string'||!/^[1-9][0-9]{0,18}$/.test(p.version))fail('La política de trabajos no es compatible.');validateWorkIntentConfig(p.config);if(p.sha256!==snapshotHash(p.config))fail('El vocabulario de trabajos no coincide con su huella.');
}
// A lexical constraint, not a mechanical classifier or a complete language parser.
export function workIntentMatcher(recommendation:string,profile:WorkIntentProfile){
 validateWorkIntentProfile(profile);const config=profile.config,actions=config.actions.map(a=>({...a,terms:a.aliases.map(words)})),controls=config.reviewTerms.map(words);
 const matches=(tokens:string[])=>actions.filter(a=>a.terms.some(t=>contains(tokens,t))),review=(tokens:string[])=>controls.some(t=>contains(tokens,t));
 const target=words(recommendation),requested=matches(target),ids=new Set(requested.map(a=>a.id));
 const status=review(target)?'review':requested.length?'matched':'unrecognized';
 return {status,actions:[...ids].sort(),allows:(text:string)=>{if(status!=='matched')return false;const tokens=words(text);if(review(tokens))return false;const found=matches(tokens);return found.some(a=>ids.has(a.id))&&found.every(a=>ids.has(a.id)||a.role==='auxiliary');}};
}
export const workIntentAllows=(input:{workIntent?:WorkIntentProfile;workBase?:{recommendation:string}},text:string)=>!input.workIntent||workIntentMatcher(input.workBase?.recommendation||'',input.workIntent).allows(text);
