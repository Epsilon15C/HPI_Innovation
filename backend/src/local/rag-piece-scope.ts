import type {PieceScopeConfig} from '../../../shared/rag-vocabulary.js';
export type {PieceScopeConfig} from '../../../shared/rag-vocabulary.js';
import {validateWorkIntentProfile,type WorkIntentProfile} from './rag-work-intent.js';
import {validateRegionScopeProfile,type RegionScopeProfile} from './rag-region-scope.js';
import {stageScopeMatcher} from './rag-stage-scope.js';
import {snapshotHash} from './domain.js';
import {assessTextSafety} from './text-safety.js';
export type PieceScopeProfile={policy:'piece-scope-v2'|'piece-scope-v3';version:string;sha256:string;config:PieceScopeConfig};
type ScopeInput={component:string;excludeComponents?:string[];pieceScope?:PieceScopeProfile;workIntent?:WorkIntentProfile;regionScope?:RegionScopeProfile};
const fail=(text:string):never=>{throw Object.assign(Error(text),{statusCode:422});};
const only=(value:any,keys:string[])=>value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===keys.length&&keys.every(k=>Object.hasOwn(value,k));
// Frozen v1 normalization and matching: historic contexts have no profile.
const words=(text:string)=>text.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('es').match(/[\p{L}\p{N}]+/gu)||[];
const aliases=(text:string)=>text.split('/').map(words).filter(w=>w.length);
const sameWord=(a:string,b:string)=>a===b||a===b+'s'||a===b+'es'||b===a+'s'||b===a+'es';
const sameAlias=(a:string[],b:string[])=>a.length===b.length&&a.every((w,i)=>sameWord(w,b[i]));
const contains=(tokens:string[],alias:string[])=>tokens.some((_,i)=>alias.every((word,j)=>tokens[i+j]!==undefined&&sameWord(word,tokens[i+j])));
export function legacyPieceScope(input:ScopeInput,text:string){const tokens=words(text),own=aliases(input.component);return !(input.excludeComponents||[]).flatMap(aliases).filter(alias=>!own.some(part=>sameAlias(part,alias))).some(alias=>contains(tokens,alias));}
export function validatePieceScopeConfig(value:unknown):asserts value is PieceScopeConfig{
 const c=value as any;
 if(!only(c,['schemaVersion','families'])||c.schemaVersion!==1||!Array.isArray(c.families)||!c.families.length||c.families.length>32||Buffer.byteLength(JSON.stringify(c),'utf8')>16000)fail('El vocabulario de piezas no tiene un formato válido.');
 const ids=new Set<string>(),terms:{family:string;tokens:string[]}[]=[];
 for(const f of c.families){
  if(!only(f,['id','role','aliases'])||typeof f.id!=='string'||!/^[a-z][a-z0-9_]{0,49}$/.test(f.id)||ids.has(f.id)||!['structural','accessory'].includes(f.role)||!Array.isArray(f.aliases)||!f.aliases.length||f.aliases.length>16)fail('La familia de piezas o su rol no son válidos.');ids.add(f.id);
  for(const term of f.aliases){
   if(typeof term!=='string'||term.trim().length<2||term.length>80||!/^[\p{L}\p{M}\p{N} -]+$/u.test(term)||assessTextSafety(term).status==='review')fail('El alias de pieza requiere revisión.');
   const tokens=words(term.normalize('NFKC'));if(!tokens.length||terms.some(t=>sameAlias(t.tokens,tokens)))fail('Hay alias repetidos o ambiguos entre familias.');terms.push({family:f.id,tokens});
  }
 }
}
export function validatePieceScopeProfile(value:unknown):asserts value is PieceScopeProfile{
 const p=value as any;
 if(!only(p,['policy','version','sha256','config'])||!['piece-scope-v2','piece-scope-v3'].includes(p.policy)||typeof p.version!=='string'||!/^[1-9][0-9]{0,18}$/.test(p.version))fail('La política de piezas no es compatible.');
 validatePieceScopeConfig(p.config);if(p.sha256!==snapshotHash(p.config))fail('El vocabulario no coincide con su huella.');
}
export function contextScopeHash(input:ScopeInput){if(input.regionScope){validateRegionScopeProfile(input.regionScope);if(input.pieceScope)validatePieceScopeProfile(input.pieceScope);if(input.workIntent)validateWorkIntentProfile(input.workIntent);return snapshotHash({excludeComponents:input.excludeComponents||[],...(input.pieceScope?{pieceScope:input.pieceScope}:{}),...(input.workIntent?{workIntent:input.workIntent}:{}),regionScope:input.regionScope});}if(input.workIntent){validateWorkIntentProfile(input.workIntent);if(input.pieceScope)validatePieceScopeProfile(input.pieceScope);return snapshotHash({excludeComponents:input.excludeComponents||[],...(input.pieceScope?{pieceScope:input.pieceScope}:{}),workIntent:input.workIntent});}if(input.pieceScope){validatePieceScopeProfile(input.pieceScope);return snapshotHash({excludeComponents:input.excludeComponents||[],pieceScope:input.pieceScope});}return input.excludeComponents?snapshotHash(input.excludeComponents):undefined;}
// Prepare aliases once per packet; do not cache mutable caller inputs across requests.
export function pieceScopeMatcher(input:ScopeInput){
 if(!input.pieceScope)return (text:string,_component='')=>legacyPieceScope(input,text);
 validatePieceScopeProfile(input.pieceScope);
 const families=input.pieceScope.config.families.map(f=>({...f,terms:f.aliases.map(a=>words(a.normalize('NFKC')))}));
 const mentions=(value:string)=>{const tokens=words(value.normalize('NFKC'));return families.filter(f=>f.terms.some(a=>contains(tokens,a)));};
 const own=mentions(input.component),unknown={...input,excludeComponents:input.excludeComponents?.filter(name=>!mentions(name).length)};
 const structuralOwn=new Set(own.filter(f=>f.role==='structural').map(f=>f.id)),accessoryOwn=new Set(own.map(f=>f.id));
 const familyAllows=(text:string,component='')=>{
  if(!own.length)return legacyPieceScope(input,text)&&legacyPieceScope(input,component);
  if(!legacyPieceScope(unknown,text)||!legacyPieceScope(unknown,component))return false;
  const inText=mentions(text),inMetadata=mentions(component),structural=[...inText,...inMetadata].filter(f=>f.role==='structural');
  if(structuralOwn.size)return !structural.some(f=>!structuralOwn.has(f.id));
  if(structural.length&&!inText.some(f=>accessoryOwn.has(f.id)))return false;
  return ![...inText,...inMetadata].some(f=>f.role==='accessory'&&!accessoryOwn.has(f.id));
 };
 if(input.pieceScope.policy==='piece-scope-v2')return familyAllows;
 const stageAllows=stageScopeMatcher(input.component);return (text:string,component='')=>familyAllows(text,component)&&stageAllows(text,component);
}
export const pieceScopeAllows=(input:ScopeInput,text:string,component='')=>pieceScopeMatcher(input)(text,component);
