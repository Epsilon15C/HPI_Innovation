import {snapshotHash} from './domain.js';
import {classificationTargets,validateConfig,type Config,type Input} from './work-classification.js';
export const datasetPolicy={version:'independent-dataset-v1',normalization:'NFKD, sin diacríticos/formato invisible, minúsculas, palabras y números separados por espacios',split:'Documento/hash y OT completos; coincidencia exacta de texto y cláusulas normalizados',manualOrigins:'Sólo criterios iniciales idénticos por ID, texto y nivel al archivo de migración conservado; cualquier otro ejemplo sin fuente impide declarar independencia',limit:'No detecta paráfrasis ni demuestra independencia estadística'};
export const levelOrder=['good','minor','work'] as const;
export type DatasetLevel=typeof levelOrder[number];
export type SourceIdentity={id:string;sha256:string;ots:string[]};
export type DatasetCandidate={reportId:string;revision:number;documentCode:string;sourceId:string|null;ot:string;componentId:string;component:string;observation:string;recommendation:string};
export type DatasetCase=Omit<DatasetCandidate,'observation'|'recommendation'> & {id:string;sourceSha256:string|null;input:Input;inputSha256:string;reasons:string[]};
export type DatasetReview={revision:number;status:'pending'|'reviewed';levels:DatasetLevel[];reviewer?:string;note?:string;createdAt?:string};
export const normalizeDatasetText=(value:string)=>value.normalize('NFKD').replace(/[\p{M}\p{Cf}]/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
const normalizeOt=(value:string)=>normalizeDatasetText(value).replace(/^ot\s*/,'').replace(/^0+(?=\d)/,'');
function phrases(observation:string,recommendation:string){return [...new Set([observation,recommendation,...observation.split(/\n+|[.;]\s+/),...recommendation.split(/\n+|[.;]\s+/)].map(normalizeDatasetText).filter(Boolean))];}
export function prepareDatasetCases(candidates:DatasetCandidate[],config:Config,sources:SourceIdentity[],manualExamples:Config['examples']=[]):DatasetCase[]{
 validateConfig(config);const index=new Map(sources.map(s=>[s.id,s])),exampleSources=new Set<string>(),exampleOts=new Set<string>(),exampleTexts=new Set<string>();let unknownExample=false;
 const manualHashes=new Set(manualExamples.map(e=>snapshotHash([e.id,e.level,e.text])));
 for(const example of config.examples){
  phrases('',example.text).forEach(value=>exampleTexts.add(value));if(example.source===undefined||example.source===null){if(!manualHashes.has(snapshotHash([example.id,example.level,example.text])))unknownExample=true;continue;}
  const reference=example.source as any,source=index.get(reference?.id);
  if(!source||reference.sha256!==source.sha256||!source.ots.length){unknownExample=true;continue;}
  exampleSources.add(source.sha256);source.ots.forEach(ot=>exampleOts.add(normalizeOt(ot)));
 }
 const seen=new Set<string>();return candidates.map(candidate=>{
  const {observation,recommendation,...identity}=candidate,input={reportId:candidate.reportId,components:[{id:candidate.componentId,observation,recommendation}],points:[]},inputSha256=snapshotHash(input),source=index.get(candidate.sourceId||''),reasons:string[]=[];
  const target=classificationTargets(input)[0];
  if(unknownExample)reasons.push('unknown_example_source');
  if(!source||source.ots.length!==1||!source.sha256)reasons.push('unknown_source');
  else{
   if(normalizeOt(source.ots[0])!==normalizeOt(candidate.ot))reasons.push('source_ot_mismatch');
   if(exampleSources.has(source.sha256))reasons.push('example_document');
   if(exampleOts.has(normalizeOt(candidate.ot)))reasons.push('example_ot');
  }
  if(phrases(observation,recommendation).some(text=>exampleTexts.has(text)))reasons.push('example_text');
  if(target.safety.status==='review')reasons.push('unsafe_text');if(target.limited)reasons.push('input_limit');if(!target.phrases.length&&target.safety.status!=='review'&&!target.limited)reasons.push('empty');
  const duplicate=snapshotHash([source?.sha256,normalizeDatasetText(observation),normalizeDatasetText(recommendation)]);
  if(!reasons.length){if(seen.has(duplicate))reasons.push('duplicate');else seen.add(duplicate);}
  return {...identity,id:snapshotHash([identity.reportId,identity.revision,identity.componentId,inputSha256]),sourceSha256:source?.sha256||null,input,inputSha256,reasons};
 });
}
export function datasetMetrics(cases:(DatasetCase&{review:DatasetReview})[],evaluations:any[],configVersion:string,configHash:string){
 const eligible=cases.filter(c=>!c.reasons.length),index=new Map(eligible.map(c=>[c.inputSha256,c])),groups=new Map<string,{identity:any;cases:Map<string,{entry:typeof eligible[number];run:any;stamp:string}>}>();
 for(const evaluation of evaluations){
  const data=evaluation.data;if(String(data.configVersion)!==configVersion||data.configSha256!==configHash)continue;
  const entry=index.get(snapshotHash(data.input));if(!entry)continue;
  for(const run of data.runs){
   const identity={provider:run.provider,modelRequested:run.modelRequested,modelResolved:run.modelResolved,profileKey:run.profile?.key||null,metric:run.metric,policyVersion:data.policy.version,policySha256:snapshotHash(data.policy)};
   const key=snapshotHash(identity);let group=groups.get(key);if(!group){group={identity,cases:new Map()};groups.set(key,group);}
   const stamp=new Date(evaluation.createdAt).toISOString()+evaluation.id,old=group.cases.get(entry.id);if(!old||stamp>old.stamp)group.cases.set(entry.id,{entry,run,stamp});
  }
 }
 return {total:cases.length,eligible:eligible.length,excluded:cases.length-eligible.length,reviewed:eligible.filter(c=>c.review.status==='reviewed').length,groups:[...groups.values()].map(group=>{
  const values=[...group.cases.values()],classified=values.filter(v=>v.run.status==='classified'),labelled=values.filter(v=>v.entry.review.status==='reviewed'),compared=labelled.filter(v=>v.run.status==='classified'),matches=compared.filter(v=>snapshotHash([...v.run.levels].sort())===snapshotHash([...v.entry.review.levels].sort())).length;
  return {...group.identity,evaluated:values.length,classified:classified.length,abstained:values.filter(v=>v.run.status==='pending').length,unavailable:values.filter(v=>v.run.status==='unavailable').length,evaluationRate:eligible.length?values.length/eligible.length:null,coverage:values.length?classified.length/values.length:null,reviewedEvaluated:labelled.length,reviewedClassified:compared.length,reviewedAbstained:labelled.filter(v=>v.run.status==='pending').length,exactMatches:matches,selectiveAccuracy:compared.length?matches/compared.length:null,perLevel:levelOrder.map(level=>{
   const tp=compared.filter(v=>v.run.levels.includes(level)&&v.entry.review.levels.includes(level)).length,fp=compared.filter(v=>v.run.levels.includes(level)&&!v.entry.review.levels.includes(level)).length,fn=compared.filter(v=>!v.run.levels.includes(level)&&v.entry.review.levels.includes(level)).length;
   return {level,tp,fp,fn,precision:tp+fp?tp/(tp+fp):null,recall:tp+fn?tp/(tp+fn):null};
  })};
 })};
}
