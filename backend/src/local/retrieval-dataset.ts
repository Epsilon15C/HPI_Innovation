import {snapshotHash} from './domain.js';
import {assessTextSafety} from './text-safety.js';
import type {RetrievalDataset,RetrievalCase,RetrievalGroup,RetrievalReference} from '../../../shared/retrieval-dataset.js';

export const retrievalDatasetPolicy=Object.freeze({version:'retrieval-dataset-v2',seed:'hpi-retrieval-v1',holdoutGroupFraction:0.2,authority:'untrusted_historical_data',referencePool:'shared_frozen_top_results',independence:'query_document_ot_and_exact_query; no paraphrase or statistical independence claim',technicalReview:'pending',replayScope:'frozen_query_results_not_full_historical_index'});
export type RetrievalContextRow={id:string;createdAt:string;reportId:string;componentId:string;packageSha256:string;packet:any;evaluation:any;origin:any;retrieval:any;versionSha256:string|null;versionOt:string|null;sourceSha256:string|null;review:any|null;qaReviews:number};
const fail=(message:string,statusCode=409):never=>{throw Object.assign(Error(message),{statusCode});};
const hash=/^[a-f0-9]{64}$/u;
const unique=(values:string[])=>[...new Set(values)].sort();
const text=(value:unknown):value is string=>typeof value==='string';
const normalized=(value:string)=>value.normalize('NFKC').toLocaleLowerCase('es').replace(/\s+/gu,' ').trim();
export const retrievalOt=(value:string)=>value.normalize('NFKC').trim().toUpperCase().replace(/^OT(?:[\s:_-]+|(?=\d))/u,'').replace(/^0+(?=\d)/u,'');
export function canonicalDatasetJson(value:any):string{if(value===null||typeof value!=='object')return JSON.stringify(value);if(Array.isArray(value))return '['+value.map(canonicalDatasetJson).join(',')+']';return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonicalDatasetJson(value[k])).join(',')+'}';}

export function buildRetrievalDataset(rows:RetrievalContextRow[],reportId:string|null=null):RetrievalDataset{
 if(rows.length>1000)fail('Hay más de 1.000 consultas. Selecciona un informe para delimitar el conjunto.',422);
 if(reportId&&rows.some(row=>row.reportId!==reportId))fail('Las consultas no corresponden al alcance solicitado.');
 let inputBytes=0;for(const row of rows){inputBytes+=Buffer.byteLength(canonicalDatasetJson(row.packet??null),'utf8');if(inputBytes>8*1024*1024)fail('La preparación supera 8 MiB. Selecciona un informe para delimitarla.',422);}
 const excludedContexts:{id:string;reason:string}[]=[],prepared:{entry:RetrievalCase;stamp:string;reviewStamp:string}[]=[];
 const exclude=(row:RetrievalContextRow,reason:string)=>excludedContexts.push({id:row.id,reason});
 for(const row of [...rows].sort((a,b)=>a.id.localeCompare(b.id))){
  const e=row.evaluation,p=row.packet,f=p?.focus,o=row.origin;
  if(!row.versionSha256||!e||e.reportId!==row.reportId||e.sha256!==row.versionSha256||!Number.isInteger(e.revision)||!text(e.ot)||!retrievalOt(e.ot)||retrievalOt(e.ot)!==retrievalOt(row.versionOt||'')||!text(e.documentCode)){exclude(row,'unverified_report_version');continue;}
  if(!row.sourceSha256||!o||o.policy!=='document-origin-v1'||o.reportId!==row.reportId||!Array.isArray(o.documents)||!o.documents.length||!o.documents.some((d:any)=>d.sha256===row.sourceSha256)||o.documents.some((d:any)=>!hash.test(d.sha256))||!Array.isArray(o.missingSourceIds)||o.missingSourceIds.length||o.unresolvedStoredSource!==false){exclude(row,'unverified_origin');continue;}
  if(!p||!text(p.policy)||snapshotHash(p)!==row.packageSha256||!Array.isArray(p.references)||p.references.length>3||!f||f.reportId!==row.reportId||f.componentId!==row.componentId||f.originSha256!==snapshotHash(o))fail('Una consulta no coincide con su snapshot. Revisa su procedencia antes de congelar.');
  if(!['recomendacion','conclusion','trabajo'].includes(f.section)||![f.component,f.observation,f.currentText].every(text)||f.section==='trabajo'&&(!text(f.recommendation)||!hash.test(f.baseItemsSha256))){exclude(row,'unsupported_query');continue;}
  const profile=row.retrieval?.profile;
  if(!profile||!text(profile.key)||!text(profile.model)){exclude(row,'unknown_retrieval_profile');continue;}
  const focus={component:f.component,section:f.section as 'recomendacion'|'conclusion'|'trabajo',observation:f.observation,currentText:f.currentText,recommendation:f.recommendation||'',scopeSha256:f.scopeSha256||null,baseItemsSha256:f.baseItemsSha256||null};
  if(assessTextSafety(focus.component,focus.observation,focus.currentText,focus.recommendation).status==='review'){exclude(row,'unsafe_query');continue;}
  const review=row.review,labels=new Map<string,any>();
  if(review){
   if(!text(review.id)||!Number.isInteger(review.revision)||review.revision<1||!Number.isFinite(Date.parse(review.createdAt))||review.packageSha256!==row.packageSha256||!Array.isArray(review.entries)||review.entries.length>3)fail('Una valoración no coincide con el contexto congelado.');
   for(const label of review.entries){
    const rank=p.references.findIndex((r:any)=>r.id===label.referenceId),ref=p.references[rank];
    if(!ref||labels.has(label.referenceId)||!['useful','irrelevant','uncertain'].includes(label.label)||label.rank!==rank+1||label.sourceId!==ref.sourceId||label.sourceVersion!==ref.sourceVersion||label.textSha256!==snapshotHash(ref.text)||!text(label.note)||label.note.length>400)fail('Una valoración contiene referencias o etiquetas que no corresponden a la consulta.');
    labels.set(label.referenceId,label);
   }
  }
  const references:RetrievalReference[]=p.references.map((r:any,index:number)=>{
   if(!text(r.id)||!text(r.text)||!text(r.component)||!text(r.sourceId)||!hash.test(r.sourceVersion)||!text(r.sourceTitle)||!text(r.citation)||r.kind!==focus.section||r.modelKey!==profile.key||!Number.isFinite(r.score)||!r.reference||typeof r.reference!=='object'||Array.isArray(r.reference))fail('Una referencia histórica no tiene un formato verificable.');
   const label=labels.get(r.id);
   return {id:r.id,kind:r.kind,component:r.component,text:r.text,sourceId:r.sourceId,sourceVersion:r.sourceVersion,sourceTitle:r.sourceTitle,sourceSha256:r.sourceSha256||null,modelKey:r.modelKey,citation:r.citation,reference:r.reference,score:r.score,rank:index+1,label:label?.label||'unreviewed',note:label?.note||''};
  });
  if(references.some(r=>assessTextSafety(r.text,r.component,r.sourceTitle).status==='review')){exclude(row,'unsafe_reference');continue;}
  const documents=unique(o.documents.map((d:any)=>d.sha256));
  const queryHash=snapshotHash({...focus,component:normalized(focus.component),observation:normalized(focus.observation),currentText:normalized(focus.currentText),recommendation:normalized(focus.recommendation)});
  const publicProfile=Object.fromEntries(['key','model','revision','dimensions','dtype','pooling','normalize','runtime','prefixes'].map(k=>[k,profile[k]??null]));
  let index:RetrievalCase['retrieval']['index'];
  if(row.retrieval.index||row.retrieval.replay){const saved=row.retrieval.index,receipt=row.retrieval.replay;if(!saved||!receipt||!hash.test(saved.sha256)||!Number.isInteger(saved.members)||saved.members<0||saved.members>2000||receipt.indexSha256!==saved.sha256||!hash.test(receipt.sha256))fail('El vínculo de búsqueda no tiene un recibo válido.');const {sha256,...data}=receipt;if(snapshotHash(data)!==sha256)fail('El recibo de búsqueda no coincide con su huella.');index={sha256:saved.sha256,members:saved.members,receiptSha256:sha256};}
  const retrieval={method:row.retrieval.method||'unknown',mode:row.retrieval.mode||'unknown',contextPolicy:p.policy,contextBytes:Buffer.byteLength(canonicalDatasetJson(p),'utf8'),usage:null,...(index?{index}:{})};
  const id=snapshotHash({queryHash,documents,ot:retrievalOt(e.ot),profile:publicProfile,retrieval:{method:retrieval.method,mode:retrieval.mode,contextPolicy:retrieval.contextPolicy,...(index?{index}:{})},references:references.map(({label,note,...ref})=>ref)});
  prepared.push({entry:{id,contextId:row.id,equivalentContextIds:[row.id],packageSha256:row.packageSha256,queryHash,groupId:'',split:'development',report:{id:row.reportId,revision:e.revision,sha256:e.sha256,documentCode:e.documentCode,ot:e.ot},documents,focus,profile:publicProfile,retrieval,references,review:{id:review?.id||null,revision:review?.revision||null,status:review?'provisional':'pending'},status:references.length?'references':'no_references'},stamp:new Date(row.createdAt).toISOString(),reviewStamp:review?new Date(review.createdAt).toISOString():''});
 }
 const variants=new Map<string,typeof prepared>();for(const item of prepared){const group=variants.get(item.entry.id)||[];group.push(item);variants.set(item.entry.id,group);}
 const cases=[...variants.values()].map(variants=>{variants.sort((a,b)=>b.reviewStamp.localeCompare(a.reviewStamp)||b.stamp.localeCompare(a.stamp)||a.entry.contextId.localeCompare(b.entry.contextId));return {...variants[0].entry,equivalentContextIds:variants.map(v=>v.entry.contextId).sort()};}).sort((a,b)=>a.id.localeCompare(b.id));
 // Connect query identities only. Sharing the retrieval corpus is explicit and
 // does not assert statistical independence or remove semantic paraphrases.
 const parent=new Map<string,string>();
 const root=(key:string):string=>{const value=parent.get(key);if(!value){parent.set(key,key);return key;}if(value===key)return key;const found=root(value);parent.set(key,found);return found;};
 const join=(a:string,b:string)=>{const left=root(a),right=root(b);if(left!==right)parent.set(left<right?right:left,left<right?left:right);};
 const tokens=(entry:RetrievalCase)=>[...entry.documents.map(d=>'doc:'+d),'ot:'+retrievalOt(entry.report.ot),'query:'+entry.queryHash];
 for(const entry of cases){const names=tokens(entry);for(const name of names)join(names[0],name);}
 const connected=new Map<string,RetrievalCase[]>();for(const entry of cases){const key=root(tokens(entry)[0]),group=connected.get(key)||[];group.push(entry);connected.set(key,group);}
 const groups:RetrievalGroup[]=[...connected.values()].map(group=>({id:snapshotHash(unique(group.flatMap(tokens))),documents:unique(group.flatMap(c=>c.documents)),ots:unique(group.map(c=>retrievalOt(c.report.ot))),queryHashes:unique(group.map(c=>c.queryHash)),caseIds:group.map(c=>c.id).sort(),split:'development'}));
 const order=[...groups].sort((a,b)=>snapshotHash([retrievalDatasetPolicy.seed,a.id]).localeCompare(snapshotHash([retrievalDatasetPolicy.seed,b.id]))),reserve=groups.length<2?0:Math.min(groups.length-1,Math.max(1,Math.round(groups.length*retrievalDatasetPolicy.holdoutGroupFraction)));
 for(const group of order.slice(0,reserve))group.split='holdout';groups.sort((a,b)=>a.id.localeCompare(b.id));
 for(const group of groups)for(const id of group.caseIds){const entry=cases.find(c=>c.id===id)!;entry.groupId=group.id;entry.split=group.split;}
 const refs=cases.flatMap(c=>c.references),excluded:Record<string,number>={};for(const row of excludedContexts)excluded[row.reason]=(excluded[row.reason]||0)+1;
 const data:RetrievalDataset={schemaVersion:1,policy:retrievalDatasetPolicy,scope:{reportId},summary:{contexts:rows.length,cases:cases.length,duplicates:prepared.length-cases.length,groups:groups.length,development:cases.filter(c=>c.split==='development').length,holdout:cases.filter(c=>c.split==='holdout').length,references:refs.length,reviewedReferences:refs.filter(r=>r.label!=='unreviewed').length,uncertainReferences:refs.filter(r=>r.label==='uncertain').length,unreviewedReferences:refs.filter(r=>r.label==='unreviewed').length,noReferences:cases.filter(c=>!c.references.length).length,qaReviewsExcluded:rows.reduce((n,r)=>n+Number(r.qaReviews||0),0),excluded,partitionStatus:groups.length<2?'insufficient_groups':'pending_technical_review'},groups,cases,excludedContexts};
 if(Buffer.byteLength(canonicalDatasetJson(data),'utf8')>8*1024*1024)fail('El conjunto supera 8 MiB. Selecciona un informe para delimitarlo.',422);
 return data;
}
