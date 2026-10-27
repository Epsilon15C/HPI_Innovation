import type {FastifyInstance,FastifyReply,FastifyRequest} from 'fastify';
import {pool,transaction} from './store.js';
import {snapshotHash} from './domain.js';
import {registerVocabularyReview} from './rag-vocabulary-admin.js';
import {regionScopeMatcher,validateRegionScopeConfig,validateRegionScopeProfile,type RegionScopeProfile} from './rag-region-scope.js';
type Database=Pick<typeof pool,'query'>;
const fail=(s:string,statusCode=409):never=>{throw Object.assign(Error(s),{statusCode});};
const profile=(row:any):RegionScopeProfile=>({policy:'region-context-v1',version:String(row.version),config:row.data,sha256:snapshotHash(row.data)});
export async function activeRegionScope(db:Database=pool):Promise<RegionScopeProfile>{
 const row=(await db.query('SELECT version,data FROM local_hpi.rag_region_scope_configs WHERE active')).rows[0];if(!row)fail('No hay un vocabulario de zonas activo.',503);const value=profile(row);try{validateRegionScopeProfile(value);}catch{fail('Revisa la configuración de zonas antes de buscar.',503);}return value;
}
export async function requireActiveRegionScope(input:{regionScope?:RegionScopeProfile},db:Database=pool){
 if(!input.regionScope)fail('El filtro de zonas cambió. Busca de nuevo antes de usar los textos.');validateRegionScopeProfile(input.regionScope);if(snapshotHash(input.regionScope)!==snapshotHash(await activeRegionScope(db)))fail('El vocabulario de zonas cambió. Busca de nuevo antes de usar los textos.');
}
export function registerRegionScopeConfig(app:FastifyInstance,admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>){
 const url='/api/local/rag/admin/region-scope';
 registerVocabularyReview(app,{url,table:'rag_region_scope_configs',field:'regions',admin,read:()=>activeRegionScope(),validate:validateRegionScopeConfig,probe:(config,current,p)=>regionScopeMatcher(p.recommendation,{...current,config,sha256:snapshotHash(config)}).explain(p.text)});
 app.get(url,{preHandler:admin},()=>activeRegionScope());
 app.post(url,{preHandler:admin,preValidation:async req=>{const b=req.body as any;if(!b||Object.keys(b).length!==2||!Object.hasOwn(b,'expectedVersion')||!Object.hasOwn(b,'config')||typeof b.expectedVersion!=='string'||!/^[1-9][0-9]{0,18}$/u.test(b.expectedVersion))fail('Envía versión esperada y vocabulario.',400);validateRegionScopeConfig(b.config);}},async req=>transaction(async c=>{
  const b=req.body as any;await c.query('LOCK TABLE local_hpi.rag_region_scope_configs IN EXCLUSIVE MODE');const current=await activeRegionScope(c);if(current.version!==b.expectedVersion)fail('El vocabulario cambió. Recarga antes de activar.');if(current.sha256===snapshotHash(b.config))return {...current,reused:true};await c.query('UPDATE local_hpi.rag_region_scope_configs SET active=false WHERE active');const row=(await c.query('INSERT INTO local_hpi.rag_region_scope_configs(active,data) VALUES(true,$1) RETURNING version,data',[b.config])).rows[0];return {...profile(row),reused:false};
 }));
}
