import assert from 'node:assert/strict';
import {buildApp} from '../src/local/app.js';import {pool} from '../src/local/store.js';
import {passwordHash,tokenHash} from '../src/local/worker-auth.js';import {issueWorkerJwt,verifyWorkerJwt} from '../src/local/worker-jwt.js';
export async function jwtAuthChecks(t:any){await t.test('R180 administrador JWT, cookie segura y sesión revocable sin acceso opaco de cliente',async()=>{
 const config={username:'admin@hpimanufacturing',role:'admin' as const,salt:'c'.repeat(64),hash:(await passwordHash('only-isolated-auth-test','c'.repeat(64))).toString('hex'),jwtKey:'d'.repeat(64),publicBaseUrl:'https://hpi.example.test'},app=buildApp({auth:config});
 const call=(method:string,url:string,payload?:any,cookie?:string,origin?:string)=>app.inject({method:method as any,url,payload,headers:{...(cookie?{cookie}:{}),...(origin?{origin}:{})}});
 try{
  assert.equal((await call('GET','/api/local/saved-evaluations')).statusCode,401);
  assert.equal((await call('POST','/api/auth/login',{username:config.username,password:'incorrect'})).statusCode,401);
  const login=await call('POST','/api/auth/login',{username:config.username,password:'only-isolated-auth-test'},undefined,config.publicBaseUrl);assert.equal(login.statusCode,200,login.body);assert.deepEqual(login.json(),{role:'admin'});
  const header=String(login.headers['set-cookie']),cookie=header.split(';')[0],jwt=cookie.slice('hpi_worker='.length);assert.match(header,/HttpOnly; SameSite=Strict;.*Secure/);assert.equal(jwt.split('.').length,3);assert.equal((await verifyWorkerJwt(jwt,config))?.sub,config.username);
  assert.equal((await call('GET','/api/auth/check',undefined,cookie)).json().role,'admin');assert.equal((await call('GET','/api/local/saved-evaluations',undefined,cookie)).statusCode,200);
  assert.equal((await call('POST','/api/auth/logout',{},cookie,'https://wrong.example.test')).statusCode,403);
  assert.equal((await call('GET','/api/auth/check',undefined,'hpi_worker='+'a'.repeat(43))).statusCode,401);
  const unregistered=await issueWorkerJwt(config);assert.equal((await call('GET','/api/auth/check',undefined,'hpi_worker='+unregistered)).statusCode,401);
  await pool.query("UPDATE local_hpi.access_sessions SET expires_at=now()-interval '1 second' WHERE token_hash=$1",[tokenHash(jwt)]);assert.equal((await call('GET','/api/auth/check',undefined,cookie)).statusCode,401);
  const second=await call('POST','/api/auth/login',{username:config.username,password:'only-isolated-auth-test'}),cookie2=String(second.headers['set-cookie']).split(';')[0];assert.equal((await call('POST','/api/auth/logout',{},cookie2)).statusCode,200);assert.equal((await call('GET','/api/local/saved-evaluations',undefined,cookie2)).statusCode,401);
 }finally{await pool.query("DELETE FROM local_hpi.access_sessions WHERE username=$1 AND role='worker'",[config.username]);await app.close();}
});}
