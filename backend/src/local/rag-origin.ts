import type {PoolClient} from 'pg';
import {snapshotHash} from './domain.js';
import {pool} from './store.js';
export type OriginExclusion={policy:'document-origin-v1';reportId:string;documents:{id:string;sha256:string}[];missingSourceIds:string[];unresolvedStoredSource:boolean};
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/u;
export async function resolveRagOrigin(c:Pick<PoolClient,'query'>,reportId:string,declared?:string):Promise<OriginExclusion>{
 const stored=(await c.query('SELECT content->>\'sourceId\' AS source FROM local_hpi.saved_evaluations WHERE id=$1 AND deleted_at IS NULL',[reportId])).rows[0]?.source;
 const ids=[...new Set([stored,declared].filter((v):v is string=>typeof v==='string'&&uuid.test(v)))].sort();
 const documents=ids.length?(await c.query('SELECT id::text AS id,sha256 FROM local_hpi.sources WHERE id::text=ANY($1::text[]) ORDER BY id',[ids])).rows:[];
 const missingSourceIds=ids.filter(id=>!documents.some(d=>d.id===id));
 if(declared&&(!uuid.test(declared)||missingSourceIds.includes(declared)))throw Object.assign(Error('El documento de origen no está disponible. Revisa su vínculo antes de buscar.'),{statusCode:422});
 return {policy:'document-origin-v1',reportId,documents,missingSourceIds,unresolvedStoredSource:!!stored&&!uuid.test(stored)};
}
export function validateRagOrigin(origin:OriginExclusion,reportId:string){
 if(!origin||origin.policy!=='document-origin-v1'||origin.reportId!==reportId||!Array.isArray(origin.documents)||origin.documents.length>2||origin.documents.some(d=>!d||!uuid.test(d.id)||!/^[a-f0-9]{64}$/u.test(d.sha256))||!Array.isArray(origin.missingSourceIds)||origin.missingSourceIds.length>2||origin.missingSourceIds.some(id=>!uuid.test(id))||typeof origin.unresolvedStoredSource!=='boolean')throw Object.assign(Error('El alcance del documento no es válido.'),{statusCode:422});
}
// Historical reads/replays keep the frozen scope. New use must match the current link.
export async function requireCurrentRagOrigin(input:{reportId:string;documentSourceId?:string;originExclusion?:OriginExclusion},c:Pick<PoolClient,'query'>=pool){
 const current=await resolveRagOrigin(c,input.reportId,input.documentSourceId),saved=input.originExclusion;
 const scope=(v:OriginExclusion|undefined)=>({documents:v?.documents||[],missingSourceIds:v?.missingSourceIds||[],unresolvedStoredSource:v?.unresolvedStoredSource||false});
 if(snapshotHash(scope(current))!==snapshotHash(scope(saved)))throw Object.assign(Error('El origen del informe cambió. Busca de nuevo antes de usar los textos.'),{statusCode:409});
}
// $hashes is a fixed query parameter supplied by server code, never user SQL.
export const ragOriginFilter=(hashes:string)=>`NOT (s.original_sha256=ANY(${hashes}::text[]) OR coalesce(c.reference->>'sha256','')=ANY(${hashes}::text[]) OR EXISTS(SELECT 1 FROM local_hpi.saved_evaluations linked JOIN local_hpi.sources origin ON origin.id::text=linked.content->>'sourceId' WHERE linked.id=c.report_id AND origin.sha256=ANY(${hashes}::text[])) OR EXISTS(SELECT 1 FROM local_hpi.saved_evaluation_versions historical JOIN local_hpi.sources original ON original.id::text=historical.content->>'sourceId' WHERE historical.id=c.report_id AND historical.revision::text=c.reference->>'revision' AND (nullif(c.reference->>'sha256','') IS NULL OR historical.sha256=c.reference->>'sha256') AND original.sha256=ANY(${hashes}::text[])))`;
export function originAllows(origin:OriginExclusion|undefined,reference:{sourceSha256?:string;reportId?:string;reference?:Record<string,unknown>}){
 return !origin||reference.reportId!==origin.reportId&&!origin.documents.some(d=>d.sha256===reference.sourceSha256||d.sha256===reference.reference?.sha256);
}
