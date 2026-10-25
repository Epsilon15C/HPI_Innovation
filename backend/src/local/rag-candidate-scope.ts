import type {ContextInput} from './rag-context.js';
import {pieceScopeMatcher,validatePieceScopeProfile,type PieceScopeProfile} from './rag-piece-scope.js';
import {workIntentMatcher,validateWorkIntentProfile,type WorkIntentProfile} from './rag-work-intent.js';
import {assessTextSafety} from './text-safety.js';

type Source=Pick<ContextInput,'component'|'excludeComponents'|'pieceScope'|'workIntent'>&{workBase?:{recommendation:string}};
export type CandidateScope={policy:'context-candidates-v1';component:string;excludeComponents:string[];pieceScope:PieceScopeProfile;workIntent?:WorkIntentProfile;recommendation?:string};
function fail():never{throw Object.assign(Error('El criterio de candidatos no tiene un formato compatible.'),{statusCode:422});}
export function validateCandidateScope(value:unknown):asserts value is CandidateScope{
 const s=value as any,required=['policy','component','excludeComponents','pieceScope'],allowed=[...required,'workIntent','recommendation'];
 if(!s||typeof s!=='object'||Array.isArray(s)||required.some(k=>!Object.hasOwn(s,k))||Object.keys(s).some(k=>!allowed.includes(k))||s.policy!=='context-candidates-v1'||typeof s.component!=='string'||!s.component.trim()||s.component.length>200||!Array.isArray(s.excludeComponents)||s.excludeComponents.length>100||s.excludeComponents.some((v:unknown)=>typeof v!=='string'||!v.trim()||v.length>200)||Buffer.byteLength(JSON.stringify(s),'utf8')>64000)fail();
 validatePieceScopeProfile(s.pieceScope);
 if(Object.hasOwn(s,'workIntent')!==Object.hasOwn(s,'recommendation'))fail();
 if(s.workIntent!==undefined){validateWorkIntentProfile(s.workIntent);if(typeof s.recommendation!=='string'||!s.recommendation.trim()||s.recommendation.length>2000||workIntentMatcher(s.recommendation,s.workIntent).status!=='matched')fail();}
 if(assessTextSafety(s.component,...s.excludeComponents,s.recommendation||'').status==='review')fail();
}
export function candidateScopeFromInput(input:Source):CandidateScope{
 const value=structuredClone({policy:'context-candidates-v1' as const,component:input.component,excludeComponents:input.excludeComponents||[],pieceScope:input.pieceScope!,...(input.workIntent?{workIntent:input.workIntent,recommendation:input.workBase?.recommendation}: {})});
 validateCandidateScope(value);return value;
}
export function candidateScopeSelector(scope:CandidateScope){
 validateCandidateScope(scope);const piece=pieceScopeMatcher(scope),intent=scope.workIntent?workIntentMatcher(scope.recommendation!,scope.workIntent):null;
 return (text:string,component:string)=>!piece(text,component)?'piece':intent&&!intent.allows(text)?'work':'accepted';
}
export function candidateScopeMatcher(scope:CandidateScope){const select=candidateScopeSelector(scope);return (text:string,component:string)=>select(text,component)==='accepted';}
