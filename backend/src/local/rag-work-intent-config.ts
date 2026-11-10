import {registerVocabularyReview} from './rag-vocabulary-admin.js';
import {workIntentMatcher} from './rag-work-intent.js';
import type {FastifyInstance,FastifyReply,FastifyRequest} from 'fastify';
import {pool,transaction} from './store.js';
import {snapshotHash} from './domain.js';
import {validateWorkIntentConfig,validateWorkIntentProfile,type WorkIntentProfile} from './rag-work-intent.js';
type Database=Pick<typeof pool,'query'>;
const fail=(text:string,statusCode=409):never=>{throw Object.assign(Error(text),{statusCode});};
const profile=(row:any):WorkIntentProfile=>({policy:'work-intent-v1',version:String(row.version),config:row.data,sha256:snapshotHash(row.data)});
export async function activeWorkIntent(db:Database=pool):Promise<WorkIntentProfile>{
 const row=(await db.query('SELECT version,data FROM local_hpi.rag_work_intent_configs WHERE active')).rows[0];if(!row)fail('No hay un vocabulario de trabajos activo.',503);
 const value=profile(row);try{validateWorkIntentProfile(value);}catch{fail('Revisa la configuración de alcance de trabajos antes de buscar.',503);}return value;
}
export async function requireActiveWorkIntent(input:{section?:string;workBase?:unknown;workIntent?:WorkIntentProfile},db:Database=pool){
 if(input.section!=='trabajo'||!input.workBase)return;
 if(!input.workIntent)fail('La política de trabajos cambió. Busca de nuevo antes de aplicar.');
 validateWorkIntentProfile(input.workIntent);if(snapshotHash(input.workIntent)!==snapshotHash(await activeWorkIntent(db)))fail('El vocabulario de trabajos cambió. Busca de nuevo antes de aplicar.');
}
export function registerWorkIntentConfig(app:FastifyInstance,admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>){
 const url='/api/local/rag/admin/work-intent';
 registerVocabularyReview(app,{url,table:'rag_work_intent_configs',field:'actions',admin,read:()=>activeWorkIntent(),validate:validateWorkIntentConfig,probe:(config,current,p)=>{const result=workIntentMatcher(p.recommendation,{...current,config,sha256:snapshotHash(config)});return {allowed:result.allows(p.text),status:result.status,actions:result.actions};}});
 app.get(url,{preHandler:admin},()=>activeWorkIntent());
 app.post(url,{preHandler:admin,preValidation:async req=>{const b=req.body as any;if(!b||Object.keys(b).length!==2||!Object.hasOwn(b,'expectedVersion')||!Object.hasOwn(b,'config')||typeof b.expectedVersion!=='string'||!/^[1-9][0-9]{0,18}$/.test(b.expectedVersion))fail('Envía versión esperada y vocabulario.',400);validateWorkIntentConfig(b.config);}},async req=>transaction(async c=>{
  const b=req.body as any;await c.query('LOCK TABLE local_hpi.rag_work_intent_configs IN EXCLUSIVE MODE');const current=await activeWorkIntent(c);if(current.version!==b.expectedVersion)fail('El vocabulario cambió. Recarga antes de activar.');
  if(current.sha256===snapshotHash(b.config))return {...current,reused:true};
  await c.query('UPDATE local_hpi.rag_work_intent_configs SET active=false WHERE active');const row=(await c.query('INSERT INTO local_hpi.rag_work_intent_configs(active,data) VALUES(true,$1) RETURNING version,data',[b.config])).rows[0];return {...profile(row),reused:false};
 }));
}
