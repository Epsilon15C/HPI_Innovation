import {snapshotHash} from './domain.js';
import {validateVector,type EmbeddingProfile} from './rag-embeddings.js';
import {reportListBase,type ContextInput} from './rag-context.js';
export type QueryPlan={policy:'token-query-v1';maxTokens:512;maxSegments:8;tokenizer:string};
export type QuerySegment={start:number;end:number;text:string;tokens:number;vector:number[]};
export type QueryEncoding={profile:EmbeddingProfile;plan:QueryPlan;segments:QuerySegment[]};
export const segmentRankingPolicy='cosine-lexical-segments-v1';
export const sectionQueryText=(input:ContextInput)=>[input.component,input.observation,...(reportListBase(input)?[reportListBase(input)!.recommendation]:[])].join('\n');
export function queryTextForReplay(input:ContextInput,policy:string){const full=sectionQueryText(input);if(policy==='cosine-lexical-v1')return full.slice(0,1000);if(policy===segmentRankingPolicy)return full;throw Object.assign(Error('La política de consulta no es compatible.'),{statusCode:409});}
export function validateQueryEncoding(query:string,value:QueryEncoding,profile:EmbeddingProfile){
 const fail=():never=>{throw Object.assign(Error('No se confirmó la cobertura completa de la consulta y sus tokens.'),{statusCode:409});};
 if(typeof query!=='string'||!query.trim()||query.length>4202||/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(query)||!value||!value.profile||snapshotHash(value.profile)!==snapshotHash(profile)||value.plan?.policy!=='token-query-v1'||value.plan.maxTokens!==512||value.plan.maxSegments!==8||value.plan.tokenizer!==profile.model+'@'+profile.revision||!Array.isArray(value.segments)||!value.segments.length||value.segments.length>8)fail();
 let start=0;for(const s of value.segments){if(!s||s.start!==start||!Number.isInteger(s.end)||s.end<=start||s.end>query.length||s.text!==query.slice(start,s.end)||!Number.isInteger(s.tokens)||s.tokens<1||s.tokens>512||s.end<query.length&&/[\uD800-\uDBFF]/u.test(query[s.end-1])&&/[\uDC00-\uDFFF]/u.test(query[s.end]))fail();try{validateVector(s.vector,profile.dimensions);}catch{fail();}start=s.end;}if(start!==query.length)fail();
}
export const fullLexicalQuery=(query:string)=>[...new Set((query.normalize('NFKC').toLocaleLowerCase('es').match(/[\p{L}\p{N}]+/gu)||[]).filter(word=>word.length>2))].join(' OR ');
