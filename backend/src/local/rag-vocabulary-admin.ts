import type {FastifyInstance,FastifyReply,FastifyRequest} from 'fastify';
import {pool} from './store.js';
import {snapshotHash} from './domain.js';
import {assessTextSafety} from './text-safety.js';
const fail=(text:string,statusCode=400):never=>{throw Object.assign(Error(text),{statusCode});};
export function vocabularyChanges(before:any,after:any,field:'families'|'actions'|'regions'){
 const old=new Map<string,any>(before[field].map((x:any)=>[x.id,x])),next=new Map<string,any>(after[field].map((x:any)=>[x.id,x]));
 const entries=[...new Set([...old.keys(),...next.keys()])].flatMap(id=>{const a=old.get(id),b=next.get(id);if(snapshotHash(a||null)===snapshotHash(b||null))return [];return [{id,before:a||null,after:b||null,addedAliases:(b?.aliases||[]).filter((x:string)=>!a?.aliases.includes(x)),removedAliases:(a?.aliases||[]).filter((x:string)=>!b?.aliases.includes(x)),roleChanged:!!a&&!!b&&a.role!==b.role}];});
 const a=before.reviewTerms||[],b=after.reviewTerms||[];
 return {entries,orderChanged:snapshotHash(before[field].map((x:any)=>x.id).filter((id:string)=>next.has(id)))!==snapshotHash(after[field].map((x:any)=>x.id).filter((id:string)=>old.has(id))),reviewTerms:{before:a,after:b,added:b.filter((x:string)=>!a.includes(x)),removed:a.filter((x:string)=>!b.includes(x)),orderChanged:snapshotHash(a)!==snapshotHash(b)}};
}
type Options={url:string;table:'rag_piece_scope_configs'|'rag_work_intent_configs'|'rag_region_scope_configs';field:'families'|'actions'|'regions';admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>;read:()=>Promise<any>;validate:(value:unknown)=>void;probe:(config:any,current:any,probe:Record<string,string>)=>unknown};
export function registerVocabularyReview(app:FastifyInstance,o:Options){
 if(!['rag_piece_scope_configs','rag_work_intent_configs','rag_region_scope_configs'].includes(o.table))throw Error('Tabla de vocabulario no permitida');
 app.get(o.url+'/history',{preHandler:o.admin,preValidation:async req=>{const q=req.query as any;if(Object.keys(q||{}).some(k=>!['limit','beforeVersion'].includes(k)))fail('Consulta de versiones inválida.');if(q?.beforeVersion&&(!/^[1-9][0-9]{0,18}$/.test(q.beforeVersion)||BigInt(q.beforeVersion)>9223372036854775807n))fail('Versión de página inválida.');},schema:{querystring:{type:'object',additionalProperties:false,properties:{limit:{type:'integer',minimum:1,maximum:20,default:20},beforeVersion:{type:'string',pattern:'^[1-9][0-9]{0,18}$'}}}}},async req=>{
  const q=req.query as any,rows=(await pool.query(`SELECT version,active,data,created_at FROM local_hpi.${o.table} WHERE ($2::bigint IS NULL OR version<$2::bigint) ORDER BY version DESC LIMIT $1`,[q.limit+1,q.beforeVersion||null])).rows;
  const items=rows.slice(0,q.limit).map(r=>{o.validate(r.data);return {version:String(r.version),active:r.active,createdAt:new Date(r.created_at).toISOString(),sha256:snapshotHash(r.data),config:r.data};}),hasMore=rows.length>q.limit;
  return {items,hasMore,nextBefore:hasMore?items.at(-1)!.version:null};
 });
 app.post(o.url+'/preview',{preHandler:o.admin,preValidation:async req=>{
  const b=req.body as any;if(!b||typeof b!=='object'||Array.isArray(b)||!Object.hasOwn(b,'expectedVersion')||!Object.hasOwn(b,'config')||Object.keys(b).some(k=>!['expectedVersion','config','probe'].includes(k))||typeof b.expectedVersion!=='string'||!/^[1-9][0-9]{0,18}$/.test(b.expectedVersion))fail('Envía versión esperada y vocabulario.');o.validate(b.config);
  if(b.probe!==undefined){const p=b.probe,keys=o.field==='families'?['component','text','referenceComponent']:['recommendation','text'],required=o.field==='families'?['component','text']:['recommendation','text'];if(!p||typeof p!=='object'||Array.isArray(p)||Object.keys(p).some(k=>!keys.includes(k))||required.some(k=>typeof p[k]!=='string'||!p[k].trim())||Object.entries(p).some(([k,v])=>typeof v!=='string'||v.length>(k.toLowerCase().includes('component')?200:2000)))fail('Revisa los campos y el tamaño del texto de prueba.');if(assessTextSafety(...Object.values(p) as string[]).status==='review')fail('El texto de prueba contiene posibles instrucciones. Revisa su origen.',422);}
 }},async req=>{
  const b=req.body as any,current=await o.read();if(current.version!==b.expectedVersion)fail('El vocabulario cambió. Compara con la versión actual antes de activar.',409);
  return {expectedVersion:current.version,baseSha256:current.sha256,configSha256:snapshotHash(b.config),unchanged:current.sha256===snapshotHash(b.config),changes:vocabularyChanges(current.config,b.config,o.field),...(b.probe?{probe:o.probe(b.config,current,b.probe)}:{})};
 });
}
