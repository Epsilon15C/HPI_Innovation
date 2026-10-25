import {registerVocabularyReview} from './rag-vocabulary-admin.js';
import {pieceScopeAllows} from './rag-piece-scope.js';
import type {FastifyInstance,FastifyReply,FastifyRequest} from 'fastify';
import {pool,transaction} from './store.js';
import {snapshotHash} from './domain.js';
import {validatePieceScopeConfig,validatePieceScopeProfile,type PieceScopeProfile} from './rag-piece-scope.js';
type Database=Pick<typeof pool,'query'>;
const fail=(text:string,statusCode=409):never=>{throw Object.assign(Error(text),{statusCode});};
const profile=(row:any):PieceScopeProfile=>({policy:'piece-scope-v3',version:String(row.version),config:row.data,sha256:snapshotHash(row.data)});
export async function activePieceScope(db:Database=pool):Promise<PieceScopeProfile>{
 const row=(await db.query('SELECT version,data FROM local_hpi.rag_piece_scope_configs WHERE active')).rows[0];if(!row)fail('No hay un vocabulario de piezas activo.',503);
 const value=profile(row);try{validatePieceScopeProfile(value);}catch{fail('Revisa la configuración de alcance de piezas antes de buscar.',503);}return value;
}
export async function requireActivePieceScope(input:{pieceScope?:PieceScopeProfile},db:Database=pool){
 if(!input.pieceScope)fail('La política de piezas cambió. Busca de nuevo antes de aplicar.');
 validatePieceScopeProfile(input.pieceScope);if(snapshotHash(input.pieceScope)!==snapshotHash(await activePieceScope(db)))fail('El vocabulario de piezas cambió. Busca de nuevo antes de aplicar.');
}
export function registerPieceScopeConfig(app:FastifyInstance,admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>){
 const url='/api/local/rag/admin/piece-scope';
 registerVocabularyReview(app,{url,table:'rag_piece_scope_configs',field:'families',admin,read:()=>activePieceScope(),validate:validatePieceScopeConfig,probe:(config,current,p)=>({allowed:pieceScopeAllows({component:p.component,pieceScope:{...current,config,sha256:snapshotHash(config)}},p.text,p.referenceComponent||''),status:'matched'})});
 app.get(url,{preHandler:admin},()=>activePieceScope());
 app.post(url,{preHandler:admin,preValidation:async req=>{const b=req.body as any;if(!b||Object.keys(b).length!==2||!Object.hasOwn(b,'expectedVersion')||!Object.hasOwn(b,'config')||typeof b.expectedVersion!=='string'||!/^[1-9][0-9]{0,18}$/.test(b.expectedVersion))fail('Envía versión esperada y vocabulario.',400);validatePieceScopeConfig(b.config);}},async req=>transaction(async c=>{
  const b=req.body as any;await c.query('LOCK TABLE local_hpi.rag_piece_scope_configs IN EXCLUSIVE MODE');const current=await activePieceScope(c);if(current.version!==b.expectedVersion)fail('El vocabulario cambió. Recarga antes de activar.');
  if(current.sha256===snapshotHash(b.config))return {...current,reused:true};
  await c.query('UPDATE local_hpi.rag_piece_scope_configs SET active=false WHERE active');const row=(await c.query('INSERT INTO local_hpi.rag_piece_scope_configs(active,data) VALUES(true,$1) RETURNING version,data',[b.config])).rows[0];return {...profile(row),reused:false};
 }));
}
