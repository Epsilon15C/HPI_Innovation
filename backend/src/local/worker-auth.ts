import type {FastifyInstance,FastifyRequest,FastifyReply} from 'fastify';
import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pool} from './store.js';
export type WorkerAuth={username:string;salt:string;hash:string;publicBaseUrl:string};
export const tokenHash=(token:string)=>createHash('sha256').update(token).digest('hex');
export const rejectAccess=(message='Acceso no disponible',statusCode=401):never=>{throw Object.assign(new Error(message),{statusCode});};
export const passwordHash=(password:string,salt:string)=>new Promise<Buffer>((resolve,reject)=>scrypt(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024},(error,key)=>error?reject(error):resolve(key)));
export async function loadWorkerAuth(path:string,publicBaseUrl:string):Promise<WorkerAuth>{
 const value=JSON.parse(await readFile(path,'utf8')),url=new URL(publicBaseUrl);
 if(!/^[a-zA-Z0-9_.-]{3,80}$/.test(value.username)||! /^[a-f0-9]{64}$/.test(value.salt)||! /^[a-f0-9]{128}$/.test(value.hash)||url.username||url.password||url.protocol!=='https:'&&!(url.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(url.hostname)))throw new Error('Configura acceso privado y URL HTTPS o loopback');
 return {...value,publicBaseUrl:url.origin};
}
export function readToken(req:FastifyRequest,name:string){const value=req.headers.cookie?.split(';').map(v=>v.trim()).find(v=>v.startsWith(name+'='))?.slice(name.length+1)||'';return /^[A-Za-z0-9_-]{43}$/.test(value)?value:'';}
export function sessionCookie(reply:FastifyReply,name:string,token:string,seconds:number,secure:boolean,path='/'){reply.header('Set-Cookie',`${name}=${token}; Path=${path}; HttpOnly; SameSite=Strict; Max-Age=${Math.max(0,Math.floor(seconds))}${secure?'; Secure':''}`);}
export async function workerSession(req:FastifyRequest){const token=readToken(req,'hpi_worker');if(!token)return null;return (await pool.query("SELECT username FROM local_hpi.access_sessions WHERE token_hash=$1 AND role='worker' AND expires_at>now()",[tokenHash(token)])).rows[0]||null;}
export function registerWorkerAuth(app:FastifyInstance,config:WorkerAuth){
 const secure=new URL(config.publicBaseUrl).protocol==='https:',attempts=new Map<string,{count:number;until:number}>();
 app.addHook('preHandler',async(req,reply)=>{
  reply.header('Cache-Control','no-store').header('X-Content-Type-Options','nosniff').header('Referrer-Policy','no-referrer');
  if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.headers.origin&&req.headers.origin!==new URL(config.publicBaseUrl).origin)rejectAccess('Origen no permitido',403);
  const path=req.routeOptions.url||req.url.split('?')[0];if(path.startsWith('/api/local/')&&path!=='/api/local/health'){const session=await workerSession(req);if(!session)rejectAccess('Inicia sesión como trabajador');(req as any).workerName=session.username;}
 });
 app.get('/api/auth/check',async req=>{const session=await workerSession(req);if(!session)rejectAccess('Inicia sesión como trabajador');return {role:'worker',username:session.username};});
 app.post('/api/auth/login',{schema:{body:{type:'object',additionalProperties:false,required:['username','password'],properties:{username:{type:'string',maxLength:80},password:{type:'string',minLength:1,maxLength:200}}}}},async(req,reply)=>{
  const key=req.ip,now=Date.now();for(const [id,state] of attempts)if(state.until<now)attempts.delete(id);if(attempts.size>10000)rejectAccess('Intenta más tarde',429);const state=attempts.get(key)||{count:0,until:now+300_000};if(state.count>=5)rejectAccess('Demasiados intentos. Espera cinco minutos.',429);state.count++;attempts.set(key,state);
  const b=req.body as {username:string;password:string},hash=await passwordHash(b.password,config.salt);if(b.username!==config.username||!timingSafeEqual(hash,Buffer.from(config.hash,'hex')))rejectAccess('Usuario o contraseña incorrectos');
  attempts.delete(key);const token=randomBytes(32).toString('base64url');await pool.query("INSERT INTO local_hpi.access_sessions(token_hash,role,username,expires_at) VALUES($1,'worker',$2,now()+interval '12 hours')",[tokenHash(token),config.username]);sessionCookie(reply,'hpi_worker',token,43200,secure);return {role:'worker'};
 });
 app.post('/api/auth/logout',async(req,reply)=>{const token=readToken(req,'hpi_worker');if(token)await pool.query("DELETE FROM local_hpi.access_sessions WHERE token_hash=$1 AND role='worker'",[tokenHash(token)]);sessionCookie(reply,'hpi_worker','',0,secure);return {ok:true};});
}
