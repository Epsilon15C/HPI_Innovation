import {test} from 'node:test';
import assert from 'node:assert/strict';
import {snapshotHash} from '../src/local/domain.js';
import {buildRetrievalDataset,canonicalDatasetJson,retrievalOt,type RetrievalContextRow} from '../src/local/retrieval-dataset.js';
function fixture(id:string,ot:string,doc:string,observation='Rayas '+id,profileKey='profile'):RetrievalContextRow{
 const reportId='report-'+id,origin={policy:'document-origin-v1',reportId,documents:[{id:'source',sha256:doc.repeat(64)}],missingSourceIds:[],unresolvedStoredSource:false};
 const focus={reportId,componentId:'piece',component:'Camisa',section:'recomendacion',observation,currentText:'Pulir',originSha256:snapshotHash(origin)};
 const references=[{id:'reference',kind:'recomendacion',component:'Camisa',text:'Revisar acabado',sourceId:'reference-source',sourceVersion:'f'.repeat(64),sourceTitle:'Fuente',modelKey:profileKey,citation:'rag:reference',reference:{pages:[2]},score:0.9}];
 const packet={policy:'section-context-v1',focus,references};
 return {id,createdAt:'2026-10-25T07:00:00Z',reportId,componentId:'piece',packageSha256:snapshotHash(packet),packet,evaluation:{mode:'saved_report_trial',reportId,revision:1,sha256:'e'.repeat(64),documentCode:'INF-'+id,ot},origin,retrieval:{method:'cosine_lexical',mode:'extractivo_local',profile:{key:profileKey,model:'fixture',revision:'1',dimensions:384}},versionSha256:'e'.repeat(64),versionOt:ot,sourceSha256:doc.repeat(64),review:null,qaReviews:0};
}
function review(row:RetrievalContextRow,label='useful'){
 const ref=row.packet.references[0];return {id:'review',revision:1,createdAt:'2026-10-25T07:01:00Z',packageSha256:row.packageSha256,entries:[{referenceId:ref.id,label,note:'Provisional',rank:1,sourceId:ref.sourceId,sourceVersion:ref.sourceVersion,textSha256:snapshotHash(ref.text)}]};
}
test('R152: el conjunto conserva vínculo/recibo de búsqueda y distingue inventarios',()=>{
 const a=fixture('new','2321','a'),b=structuredClone(a);b.id='newer';const replay={indexSha256:'1'.repeat(64),policy:'cosine-lexical-v1'},bound={...replay,sha256:snapshotHash(replay)};a.retrieval={...a.retrieval,index:{sha256:replay.indexSha256,members:4},replay:bound};b.retrieval={...b.retrieval,index:{sha256:'2'.repeat(64),members:5},replay:{...bound,indexSha256:'2'.repeat(64),sha256:snapshotHash({...replay,indexSha256:'2'.repeat(64)})}};
 const result=buildRetrievalDataset([a,b],null);assert.equal(result.cases.length,2);assert.equal(result.cases[0].retrieval.index?.receiptSha256!==undefined,true);assert.equal(result.groups.length,1);a.retrieval.replay.sha256='0'.repeat(64);assert.throws(()=>buildRetrievalDataset([a],null),/recibo|búsqueda/);
});
test('R151: agrupa documento/OT/consulta en forma transitiva y particiona sin fuga',()=>{
 const a=fixture('a','002321','a'),b=fixture('b','OT-2321','b'),c=fixture('c','9999','b'),d=fixture('d','3000','c','Rayas repetidas'),e=fixture('e','4000','d','Rayas repetidas'),f=fixture('f','5000','e');
 const data=buildRetrievalDataset([a,b,c,d,e,f]);assert.equal(data.summary.groups,3);assert.equal(new Set(data.cases.filter(x=>['a','b','c'].includes(x.contextId)).map(x=>x.groupId)).size,1);assert.equal(new Set(data.cases.filter(x=>['d','e'].includes(x.contextId)).map(x=>x.groupId)).size,1);
 assert.ok(data.cases.some(c=>c.split==='holdout'));assert.ok(data.cases.some(c=>c.split==='development'));
 for(const group of data.groups)assert.equal(new Set(data.cases.filter(c=>c.groupId===group.id).map(c=>c.split)).size,1);
 assert.equal(canonicalDatasetJson(data),canonicalDatasetJson(buildRetrievalDataset([f,e,d,c,b,a])));
 assert.equal(retrievalOt('OT: 002321'),'2321');assert.equal(retrievalOt('OTTO'),'OTTO');
});
test('R151: deduplica copias equivalentes, prefiere valoración y conserva variantes',()=>{
 const a=fixture('a','2321','a','Rayas'),b=fixture('copy-long-identity','2321','a','Rayas'),c=fixture('c','2321','a','Rayas','profile-v2');a.review=review(a);b.qaReviews=1;
 const data=buildRetrievalDataset([a,b,c]);assert.equal(data.summary.cases,2);assert.equal(data.summary.duplicates,1);assert.equal(data.summary.qaReviewsExcluded,1);assert.equal(data.summary.reviewedReferences,1);
 const chosen=data.cases.find(c=>c.review.id==='review')!;assert.equal(chosen.contextId,'a');assert.deepEqual(chosen.equivalentContextIds,['a','copy-long-identity']);assert.equal(chosen.review.status,'provisional');assert.equal(data.policy.technicalReview,'pending');
 const newer=structuredClone(b);newer.review={...review(newer),id:'clear-review',createdAt:'2026-10-25T07:02:00Z',entries:[]};const revised=buildRetrievalDataset([a,newer]);assert.equal(revised.cases[0].review.id,'clear-review');assert.equal(revised.cases[0].references[0].label,'unreviewed');
});
test('R151: conserva abstenciones y explicita origen o versión no verificables',()=>{
 const missing=fixture('missing','2321','a'),empty=fixture('empty','2322','b'),orphan=fixture('orphan','2323','c');missing.origin.documents=[];empty.packet.references=[];empty.packageSha256=snapshotHash(empty.packet);orphan.versionSha256=null;
 const data=buildRetrievalDataset([missing,empty,orphan]);assert.equal(data.summary.cases,1);assert.equal(data.summary.noReferences,1);assert.equal(data.cases[0].status,'no_references');assert.equal(data.summary.partitionStatus,'insufficient_groups');assert.deepEqual(data.summary.excluded,{unverified_origin:1,unverified_report_version:1});
});
test('R151: integridad, alcance, etiquetas y límites bloquean snapshots inválidos',()=>{
 const row=fixture('valid','2321','a');
 assert.throws(()=>buildRetrievalDataset([{...row,packageSha256:'f'.repeat(64)}]));
 const bad=structuredClone(row);bad.review=review(row);bad.review.entries[0].rank=2;assert.throws(()=>buildRetrievalDataset([bad]));
 assert.throws(()=>buildRetrievalDataset([row],'otro'));
 assert.throws(()=>buildRetrievalDataset(Array.from({length:1001},()=>row)));
 const large=structuredClone(row);large.packet.references[0].text='A'.repeat(9*1024*1024);large.packageSha256=snapshotHash(large.packet);assert.throws(()=>buildRetrievalDataset([large]),/8 MiB/);
});


test('R155: casos trabajo entran al conjunto v2 y comparten grupo de OT con otras secciones',()=>{
 const rec=fixture('rec','2325','a'),work=fixture('work','2325','b');
 work.packet.focus={...work.packet.focus,section:'trabajo',currentText:'',recommendation:'Bruñido del cilindro.',baseItemsSha256:snapshotHash(['Trabajo manual.'])};work.packet.references[0]={...work.packet.references[0],kind:'trabajo',text:'Revisar superficie.'};work.packet.policy='section-context-work-v1';work.packageSha256=snapshotHash(work.packet);work.qaReviews=1;
 const result=buildRetrievalDataset([rec,work]);assert.equal(result.cases.length,2);assert.equal(result.policy.version,'retrieval-dataset-v2');assert.equal(result.groups.length,1);assert.equal(result.cases.find(c=>c.contextId==='work')!.references[0].kind,'trabajo');assert.equal(result.summary.unreviewedReferences,2);assert.equal(result.summary.qaReviewsExcluded,1);assert.equal(new Set(result.cases.map(c=>c.split)).size,1);assert.equal(canonicalDatasetJson(result),canonicalDatasetJson(buildRetrievalDataset([work,rec])));
});

test('R155: trabajo sin versión no entra y referencia de otra sección no se admite',()=>{
 const work=fixture('work','2328','a');work.packet.focus={...work.packet.focus,section:'trabajo',recommendation:'Pulir.',baseItemsSha256:snapshotHash([])};work.packet.references[0].kind='trabajo';work.packageSha256=snapshotHash(work.packet);
 assert.equal(buildRetrievalDataset([{...work,versionSha256:null}]).summary.cases,0);const noBase=structuredClone(work);delete noBase.packet.focus.baseItemsSha256;noBase.packageSha256=snapshotHash(noBase.packet);assert.equal(buildRetrievalDataset([noBase]).summary.excluded.unsupported_query,1);
 const bad=structuredClone(work);bad.packet.references[0].kind='conclusion';bad.packageSha256=snapshotHash(bad.packet);assert.throws(()=>buildRetrievalDataset([bad]),/referencia/);
 const empty=structuredClone(work);empty.packet.references=[];empty.packageSha256=snapshotHash(empty.packet);const result=buildRetrievalDataset([empty]);assert.equal(result.summary.cases,1);assert.equal(result.summary.noReferences,1);assert.equal(result.cases[0].status,'no_references');
});
