import type {PieceScopeConfig} from '../../../shared/rag-vocabulary';
import type {RegionScopeConfig} from '../../../shared/rag-vocabulary';
import type {WorkIntentConfig} from '../../../shared/rag-vocabulary';
export type VocabularyKind='pieces'|'works'|'zones';
export type VocabularyConfig=PieceScopeConfig|WorkIntentConfig|RegionScopeConfig;
export type VocabularyEntry={id:string;role:string;aliases:string[]};
export type VocabularyProfile={version:string;policy:string;sha256:string;config:VocabularyConfig};
export type VocabularyDraft={base:VocabularyProfile;config:VocabularyConfig;latest?:VocabularyProfile};
const stable=(value:any):any=>Array.isArray(value)?value.map(stable):value&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,stable(value[k])])):value;
export const vocabularyEqual=(a:unknown,b:unknown)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
export const vocabularyEntries=(kind:VocabularyKind,config:VocabularyConfig):VocabularyEntry[]=>kind==='pieces'?(config as PieceScopeConfig).families:kind==='works'?(config as WorkIntentConfig).actions:(config as RegionScopeConfig).regions;
export const vocabularyDraft=(base:VocabularyProfile):VocabularyDraft=>({base,config:structuredClone(base.config)});
export const vocabularyDirty=(draft:VocabularyDraft)=>!vocabularyEqual(draft.base.config,draft.config);
export const refreshVocabulary=(draft:VocabularyDraft,live:VocabularyProfile):VocabularyDraft=>!vocabularyDirty(draft)||vocabularyEqual(draft.config,live.config)?vocabularyDraft(live):{...draft,latest:live.version===draft.base.version?undefined:live};
export const completeVocabularySave=(draft:VocabularyDraft,live:VocabularyProfile):VocabularyDraft=>vocabularyEqual(draft.config,live.config)?vocabularyDraft(live):{base:live,config:draft.config};
export function vocabularyTerms(raw:string,max=16){const terms=raw.split(/\r?\n/u).map(s=>s.trim()).filter(Boolean);if(!terms.length||terms.length>max||terms.some(s=>s.length<2||s.length>80||!/^[\p{L}\p{M}\p{N} -]+$/u.test(s)))throw Error('Usa entre 1 y '+max+' términos, de 2 a 80 caracteres por línea.');const keys=terms.map(s=>s.normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('es'));if(new Set(keys).size!==keys.length)throw Error('Hay términos repetidos.');return terms;}
export function editVocabulary(kind:VocabularyKind,config:VocabularyConfig,id:string|null,raw:string,role:string):VocabularyConfig{
 const roles=kind==='pieces'?['structural','accessory']:kind==='works'?['main','auxiliary']:['context','reference'];if(!roles.includes(role))throw Error('Selecciona un rol válido.');
 const aliases=vocabularyTerms(raw),rows=vocabularyEntries(kind,config);if(id&&!rows.some(r=>r.id===id))throw Error('La entrada cambió. Vuelve a abrirla.');if(!id&&rows.length>=32)throw Error('El vocabulario admite hasta 32 entradas.');
 let key=id;if(!key){let stem=aliases[0].normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase('es').replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'');if(!/^[a-z]/.test(stem))stem='termino_'+stem;stem=stem.slice(0,50);key=stem;let n=2;while(rows.some(r=>r.id===key)){const suffix='_'+n++;key=stem.slice(0,50-suffix.length)+suffix;}}
 const entry={id:key,role,aliases},next=structuredClone(config) as any,field=kind==='pieces'?'families':kind==='works'?'actions':'regions';next[field]=id?next[field].map((r:VocabularyEntry)=>r.id===id?entry:r):[...next[field],entry];return next;
}
export function removeVocabulary(kind:VocabularyKind,config:VocabularyConfig,id:string):VocabularyConfig{const rows=vocabularyEntries(kind,config);if(!rows.some(r=>r.id===id))throw Error('La entrada cambió. Vuelve a abrirla.');if(rows.length<=1)throw Error('Conserva al menos una entrada.');const next=structuredClone(config) as any;next[kind==='pieces'?'families':kind==='works'?'actions':'regions']=next[kind==='pieces'?'families':kind==='works'?'actions':'regions'].filter((r:VocabularyEntry)=>r.id!==id);return next;}
export function editReviewTerms(config:VocabularyConfig,raw:string):VocabularyConfig{return {...structuredClone(config),reviewTerms:vocabularyTerms(raw)} as WorkIntentConfig;}
