import type {PoolClient} from 'pg';
import type {EmbeddingProfile} from './rag-embeddings.js';
import {validateVector} from './rag-embeddings.js';
import {snapshotHash} from './domain.js';
import {normalizeCatalog} from './catalog.js';
import {ragOriginFilter} from './rag-origin.js';
import {assessTextSafety,textGuardPolicy} from './text-safety.js';
import {segmentRankingPolicy,fullLexicalQuery,validateQueryEncoding,type QueryEncoding,type QueryPlan,type QuerySegment} from './rag-query.js';
import {candidateScopeFromInput,candidateScopeMatcher,candidateScopeSelector,validateCandidateScope,type CandidateScope} from './rag-candidate-scope.js';
import type {ContextInput} from './rag-context.js';

type Database=Pick<PoolClient,'query'>;
export const searchSnapshotPolicy={version:'frozen-search-index-v1',scopedVersion:'frozen-search-index-v2',regionVersion:'frozen-search-index-v3',ranking:'cosine-lexical-v1',maxMembers:2000,maxBytes:16*1024*1024};
export type ScopeSelection={scanned:number;pieceRejected:number;workRejected:number;regionRejected?:number;accepted:number};
export type SearchIndex={policy:string;profile:EmbeddingProfile;runtime:Record<string,unknown>;members:any[];eligibility?:CandidateScope;selection?:ScopeSelection};
export type SearchReplay={policy:string;guard:string;indexSha256:string;query:string;lexicalQuery:string;vector:number[];minScore:number;candidateLimit:number;resultLimit:number;lexicalWeight:number;filters:Record<string,unknown>;candidatesSha256:string;sha256:string;queryPlan?:QueryPlan;segments?:(QuerySegment&{position:number;lexicalQuery:string})[]};
function fail(message:string,statusCode=409):never{throw Object.assign(Error(message),{statusCode});}
const hash=/^[a-f0-9]{64}$/u;
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;
const lexical=(query:string)=>(query.match(/[\p{L}\p{N}]+/gu)||[]).filter(word=>word.length>2).slice(0,80).join(' OR ');
const runtimeSql=`jsonb_build_object('postgres',current_setting('server_version_num'),'vector',(SELECT extversion FROM pg_extension WHERE extname='vector'),'collation',(SELECT datcollate FROM pg_database WHERE datname=current_database()),'ctype',(SELECT datctype FROM pg_database WHERE datname=current_database()),'spanish',(SELECT jsonb_agg(jsonb_build_array(m.maptokentype,m.mapseqno,d.dictname,d.dictinitoption,t.tmplname) ORDER BY m.maptokentype,m.mapseqno) FROM pg_ts_config_map m JOIN pg_ts_dict d ON d.oid=m.mapdict JOIN pg_ts_template t ON t.oid=d.dicttemplate WHERE m.mapcfg='pg_catalog.spanish'::regconfig))`;
export async function searchRuntime(db:Database){return (await db.query('SELECT '+runtimeSql+' AS value')).rows[0].value;}
export function validateSearchIndex(index:SearchIndex){
 if(!index||![searchSnapshotPolicy.version,searchSnapshotPolicy.scopedVersion,searchSnapshotPolicy.regionVersion].includes(index.policy)||!index.runtime||!index.profile?.key||index.profile.dimensions!==384||!Array.isArray(index.members))fail('El índice conservado no tiene un formato compatible.');
 if(index.members.length>searchSnapshotPolicy.maxMembers||Buffer.byteLength(JSON.stringify(index),'utf8')>searchSnapshotPolicy.maxBytes)fail('La búsqueda supera 2.000 candidatos o 16 MiB. Delimita la sección antes de buscar.',422);
 let allows:ReturnType<typeof candidateScopeMatcher>|undefined;
 if(index.policy!==searchSnapshotPolicy.version){const region=index.policy===searchSnapshotPolicy.regionVersion;try{validateCandidateScope(index.eligibility);if(index.eligibility.policy!==(region?'context-candidates-v2':'context-candidates-v1'))throw Error();allows=candidateScopeMatcher(index.eligibility);}catch{fail('El criterio del índice conservado no es válido.');}const s=index.selection,keys=['scanned','pieceRejected','workRejected','accepted',...(region?['regionRejected']:[])];if(!s||Object.keys(s).length!==keys.length||!keys.every(k=>Object.hasOwn(s,k)&&Number.isSafeInteger((s as any)[k])&&(s as any)[k]>=0)||s.scanned>searchSnapshotPolicy.maxMembers||s.accepted!==index.members.length||s.scanned!==s.pieceRejected+s.workRejected+(region?s.regionRejected!:0)+s.accepted)fail('La selección previa del índice no coincide.');}
 else if(index.eligibility!==undefined||index.selection!==undefined)fail('Un índice anterior no admite criterios de otra política.');
 const ids=new Set<string>();
 for(const m of index.members){if(!m||!uuid.test(m.id)||ids.has(m.id)||typeof m.text!=='string'||typeof m.embedding!=='string'||m.modelKey!==index.profile.key||!hash.test(m.sourceVersion)||!hash.test(m.embeddingSha256))fail('Un candidato del índice no coincide con su perfil o procedencia.');ids.add(m.id);try{validateVector(JSON.parse(m.embedding),index.profile.dimensions);}catch{fail('Un vector conservado no es válido.');}if(allows&&(typeof m.component!=='string'||!allows(m.text,m.component)))fail('Un candidato no pertenece al criterio conservado.');}
}
export function validateSearchIndexContext(index:SearchIndex,input:ContextInput){
 if(index.policy===searchSnapshotPolicy.version)return;
 try{if(snapshotHash(index.eligibility)!==snapshotHash(candidateScopeFromInput(input)))fail('El criterio conservado no corresponde al contexto.');}catch{fail('El criterio conservado no corresponde al contexto.');}
}
export async function captureSearchIndex(db:Database,b:any,isAdmin:boolean,profile:EmbeddingProfile,eligibility?:CandidateScope):Promise<SearchIndex>{
 if(eligibility)validateCandidateScope(eligibility);
 // Source selection, historical-origin exclusion and vectors share one MVCC read.
 const response=(await db.query(`WITH eligible AS MATERIALIZED (
  SELECT c.id,c.kind,c.component,c.text,jsonb_strip_nulls(jsonb_build_object('pages',c.reference->'pages','file',c.reference->'file')) AS reference,c.source_id AS "sourceId",c.source_version AS "sourceVersion",s.title AS "sourceTitle",s.kind AS "sourceType",s.original_sha256 AS "sourceSha256",''::text AS "reviewNote",s.enabled,e.model_key AS "modelKey",c.embedding_sha256 AS "embeddingSha256",e.embedding::text AS embedding
  FROM local_hpi.rag_chunks c JOIN local_hpi.rag_sources s ON s.id=c.source_id AND s.content_sha256=c.source_version JOIN local_hpi.rag_embeddings e ON e.chunk_id=c.id AND e.text_sha256=c.embedding_sha256 AND e.model_key=$1
  WHERE s.validation_status='valid' AND ($2::boolean OR s.enabled) AND ($3::text IS NULL OR c.kind=$3) AND ($4::text IS NULL OR c.component_key='' OR c.component_key=$4) AND ($5::text IS NULL OR c.report_id IS DISTINCT FROM $5) AND ($6::uuid IS NULL OR s.id=$6) AND ${ragOriginFilter('$7')}
 ) SELECT ${runtimeSql} AS runtime,coalesce((SELECT jsonb_agg(to_jsonb(b) ORDER BY b.id) FROM (SELECT * FROM eligible ORDER BY id LIMIT 2001) b),'[]'::jsonb) AS members`,[profile.key,!!(isAdmin&&b.includeDisabled),b.kind||null,!eligibility&&b.component?normalizeCatalog(b.component):null,b.excludeReportId||null,b.sourceId||null,(b.originExclusion?.documents||[]).map((d:any)=>d.sha256)])).rows[0];
 for(const item of response.members){const reference:Record<string,unknown>={};if(Array.isArray(item.reference.pages))reference.pages=item.reference.pages.filter((p:unknown)=>Number.isInteger(p)&&Number(p)>0).slice(0,20);const file=item.reference.file;if(typeof file==='string'&&file.length<=240&&!/^data:/iu.test(file)&&assessTextSafety(file).status==='clear')reference.file=file;item.reference=reference;}
 const wide={policy:searchSnapshotPolicy.version,profile,runtime:response.runtime,members:response.members};validateSearchIndex(wide);
 if(!eligibility)return wide;
 const select=candidateScopeSelector(eligibility),region=eligibility.policy==='context-candidates-v2',selection:ScopeSelection={scanned:wide.members.length,pieceRejected:0,workRejected:0,accepted:0,...(region?{regionRejected:0}:{})},members=wide.members.filter((m:any)=>{const result=select(m.text,m.component),key=result==='piece'?'pieceRejected':result==='work'?'workRejected':result==='region'?'regionRejected':'accepted';selection[key]=(selection[key]||0)+1;return result==='accepted';});
 const index={...wide,policy:region?searchSnapshotPolicy.regionVersion:searchSnapshotPolicy.scopedVersion,eligibility:structuredClone(eligibility),selection,members};validateSearchIndex(index);return index;
}
export function searchReplayRequest(index:SearchIndex,b:any,vector:number[],candidateLimit?:number,encoding?:QueryEncoding):Omit<SearchReplay,'candidatesSha256'|'sha256'>{
 validateVector(vector,index.profile.dimensions);
 if(encoding)validateQueryEncoding(b.query,encoding,index.profile);
 return {policy:encoding?segmentRankingPolicy:searchSnapshotPolicy.ranking,guard:textGuardPolicy,indexSha256:snapshotHash(index),query:b.query,lexicalQuery:encoding?fullLexicalQuery(b.query):lexical(b.query),vector,minScore:b.minScore,candidateLimit:Math.min(32,b.limit*4),resultLimit:candidateLimit||b.limit,lexicalWeight:0.15,filters:{includeDisabled:false,kind:b.kind||null,componentKey:b.component?normalizeCatalog(b.component):null,excludeReportId:b.excludeReportId||null,sourceId:b.sourceId||null,origin:b.originExclusion||null,...(index.eligibility?{candidateScopeSha256:snapshotHash(index.eligibility)}:{})},...(encoding?{queryPlan:encoding.plan,segments:encoding.segments.map((s,i)=>({...s,position:i+1,lexicalQuery:fullLexicalQuery(s.text)}))}:{})};
}
export async function rankSearchIndex(db:Database,index:SearchIndex,request:Omit<SearchReplay,'candidatesSha256'|'sha256'>){
 validateSearchIndex(index);
 if(index.eligibility&&(request.filters?.candidateScopeSha256!==snapshotHash(index.eligibility)||request.filters.componentKey!==normalizeCatalog(index.eligibility.component)))fail('El recibo no corresponde al criterio conservado.');
 const multiple=request.policy===segmentRankingPolicy;
 if(!multiple&&request.policy!==searchSnapshotPolicy.ranking||request.guard!==textGuardPolicy||request.indexSha256!==snapshotHash(index)||request.lexicalWeight!==0.15||typeof request.query!=='string'||request.query.length>(multiple?4202:1000)||!Number.isFinite(request.minScore)||request.minScore<0||request.minScore>1||!Number.isInteger(request.candidateLimit)||request.candidateLimit<1||request.candidateLimit>32||!Number.isInteger(request.resultLimit)||request.resultLimit<1||request.resultLimit>32)fail('La política de la consulta conservada no es compatible.');
 if(request.lexicalQuery!==(multiple?fullLexicalQuery(request.query):lexical(request.query)))fail('El texto léxico no corresponde a la consulta conservada.');
 try{validateVector(request.vector,index.profile.dimensions);}catch{fail('El vector de consulta conservado no es válido.');}
 if(multiple){validateQueryEncoding(request.query,{profile:index.profile,plan:request.queryPlan!,segments:request.segments!},index.profile);if(snapshotHash(request.vector)!==snapshotHash(request.segments![0].vector)||request.segments!.some((s,i)=>s.position!==i+1||s.lexicalQuery!==fullLexicalQuery(s.text)))fail('Las partes de consulta no coinciden con su orden o vector.');}
 else if(request.segments||request.queryPlan)fail('Una consulta anterior no admite partes de otra política.');
 const ranked=multiple?(await db.query(`WITH queries AS MATERIALIZED (SELECT * FROM jsonb_to_recordset($2::jsonb) AS q(position integer,embedding text,lexical text))
 SELECT m.id,m.kind,m.component,m.text,m.reference,m."sourceId",m."sourceVersion",m."sourceTitle",m."sourceType",m."sourceSha256",m."reviewNote",m.enabled,best.score,m."modelKey",best.position AS "matchedSegment"
 FROM jsonb_to_recordset($1::jsonb) AS m(id text,kind text,component text,text text,reference jsonb,"sourceId" text,"sourceVersion" text,"sourceTitle" text,"sourceType" text,"sourceSha256" text,"reviewNote" text,enabled boolean,embedding text,"modelKey" text)
 CROSS JOIN LATERAL (SELECT (1-(m.embedding::vector <=> q.embedding::vector)) AS score,(m.embedding::vector <=> q.embedding::vector) AS distance,((1-(m.embedding::vector <=> q.embedding::vector))+0.15*ts_rank_cd(to_tsvector('pg_catalog.spanish',m.text),websearch_to_tsquery('pg_catalog.spanish',q.lexical),32)) AS combined,q.position FROM queries q WHERE (1-(m.embedding::vector <=> q.embedding::vector)) >= $3 ORDER BY combined DESC,distance,q.position LIMIT 1) best
 ORDER BY best.combined DESC,best.distance,m.id::uuid LIMIT $4`,[JSON.stringify(index.members),JSON.stringify(request.segments!.map(s=>({position:s.position,embedding:JSON.stringify(s.vector),lexical:s.lexicalQuery}))),request.minScore,request.candidateLimit])).rows:(await db.query(`SELECT m.id,m.kind,m.component,m.text,m.reference,m."sourceId",m."sourceVersion",m."sourceTitle",m."sourceType",m."sourceSha256",m."reviewNote",m.enabled,(1-(m.embedding::vector <=> $2::vector)) AS score,m."modelKey"
 FROM jsonb_to_recordset($1::jsonb) AS m(id text,kind text,component text,text text,reference jsonb,"sourceId" text,"sourceVersion" text,"sourceTitle" text,"sourceType" text,"sourceSha256" text,"reviewNote" text,enabled boolean,embedding text,"modelKey" text)
 WHERE (1-(m.embedding::vector <=> $2::vector)) >= $3 ORDER BY ((1-(m.embedding::vector <=> $2::vector))+0.15*ts_rank_cd(to_tsvector('pg_catalog.spanish',m.text),websearch_to_tsquery('pg_catalog.spanish',$4),32)) DESC,m.embedding::vector <=> $2::vector,m.id::uuid LIMIT $5`,[JSON.stringify(index.members),JSON.stringify(request.vector),request.minScore,request.lexicalQuery,request.candidateLimit])).rows;
 return {blockedCandidates:ranked.filter(r=>assessTextSafety(r.text,r.component||'',r.sourceTitle).status==='review').length,results:ranked.filter(r=>assessTextSafety(r.text,r.component||'',r.sourceTitle).status==='clear').slice(0,request.resultLimit).map(r=>({...r,citation:`rag:${r.sourceId}:${r.sourceVersion}:${r.id}`,reviewStatus:'pendiente_revision'}))};
}
export function bindSearchReplay(request:Omit<SearchReplay,'candidatesSha256'|'sha256'>,results:unknown[]):SearchReplay{const data={...request,candidatesSha256:snapshotHash(results)};return {...data,sha256:snapshotHash(data)};}
export async function persistSearchIndex(db:Database,index:SearchIndex){
 validateSearchIndex(index);const sha256=snapshotHash(index);await db.query('INSERT INTO local_hpi.rag_retrieval_indexes(sha256,data) VALUES($1,$2) ON CONFLICT DO NOTHING',[sha256,index]);
 const stored=(await db.query('SELECT data FROM local_hpi.rag_retrieval_indexes WHERE sha256=$1',[sha256])).rows[0];if(!stored||snapshotHash(stored.data)!==sha256)fail('El índice guardado no coincide con su huella.');return {sha256,members:index.members.length};
}
