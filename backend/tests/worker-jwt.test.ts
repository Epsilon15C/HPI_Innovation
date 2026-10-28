import test from 'node:test';import assert from 'node:assert/strict';
import {issueWorkerJwt,verifyWorkerJwt} from '../src/local/worker-jwt.js';
const config={username:'admin@hpimanufacturing',role:'admin' as const,jwtKey:'a'.repeat(64),publicBaseUrl:'https://hpimanufacturing.example.test'};
test('R180 JWT con identidad, ámbito y expiración explícitos; no contiene contraseña',async()=>{
 const token=await issueWorkerJwt(config),claims=await verifyWorkerJwt(token,config);assert.equal(token.split('.').length,3);assert.equal(claims?.sub,config.username);assert.equal(claims?.role,'admin');assert.equal(claims?.aud,'hpi-worker');assert.equal(claims?.iss,config.publicBaseUrl);assert.equal((claims!.exp as number)-(claims!.iat as number),43200);assert.match(String(claims?.jti),/^[A-Za-z0-9_-]{43}$/);assert.ok(!JSON.stringify(claims).includes('jwtKey'));
});
test('R180 rechaza firma alterada, otro emisor/clave/rol/usuario y token opaco cliente',async()=>{
 const token=await issueWorkerJwt(config),[h,p,s]=token.split('.');assert.equal(await verifyWorkerJwt(h+'.'+p+'.'+(s[0]==='a'?'b':'a')+s.slice(1),config),null);
 for(const patch of [{jwtKey:'b'.repeat(64)},{publicBaseUrl:'https://other.example.test'},{role:'worker' as const},{username:'other'}])assert.equal(await verifyWorkerJwt(token,{...config,...patch}),null);
 assert.equal(await verifyWorkerJwt('a'.repeat(43),config),null);assert.equal(await verifyWorkerJwt('',config),null);
});
test('R180 rechaza caducidad, aud ajena, algoritmo no permitido y none',async()=>{
 const {SignJWT}=await import('jose'),key=Buffer.from(config.jwtKey,'hex'),now=Math.floor(Date.now()/1000);
 const base=()=>new SignJWT({role:'admin'}).setSubject(config.username).setIssuer(config.publicBaseUrl).setAudience('hpi-worker').setJti('a'.repeat(43)).setIssuedAt(now-60);
 for(const token of [await base().setProtectedHeader({alg:'HS256',typ:'JWT'}).setExpirationTime(now-1).sign(key),await base().setProtectedHeader({alg:'HS256',typ:'JWT'}).setAudience('client').setExpirationTime(now+60).sign(key)])assert.equal(await verifyWorkerJwt(token,config),null);
 const none=Buffer.from(JSON.stringify({alg:'none',typ:'JWT'})).toString('base64url')+'.'+Buffer.from(JSON.stringify({sub:config.username,role:'admin',exp:now+60})).toString('base64url')+'.';assert.equal(await verifyWorkerJwt(none,config),null);
});

import {mkdtemp,writeFile,rm} from 'node:fs/promises';import {tmpdir} from 'node:os';import {join} from 'node:path';import {loadWorkerAuth} from '../src/local/worker-auth.js';
test('R180 configuración JWT preparada admite admin@ y falla cerrada sin clave válida',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hpi-jwt-'));
 try{
  const legacy={username:'previous',salt:'a'.repeat(64),hash:'b'.repeat(128),jwtKey:'c'.repeat(64)},next={...config,schemaVersion:1,salt:'d'.repeat(64),hash:'e'.repeat(128)};
  await writeFile(join(root,'worker.json'),JSON.stringify(legacy));await writeFile(join(root,'worker-jwt.json'),JSON.stringify(next));assert.equal((await loadWorkerAuth(join(root,'worker.json'),config.publicBaseUrl)).username,config.username);
  await writeFile(join(root,'worker-jwt.json'),JSON.stringify({...next,jwtKey:''}));await assert.rejects(loadWorkerAuth(join(root,'worker.json'),config.publicBaseUrl));
  await writeFile(join(root,'worker-jwt.json'),JSON.stringify({...next,schemaVersion:2}));await assert.rejects(loadWorkerAuth(join(root,'worker.json'),config.publicBaseUrl));
 }finally{await rm(root,{recursive:true,force:true});}
});

test('R180 configuración malformada no refleja material privado en el error',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hpi-jwt-invalid-'));
 try{
  await writeFile(join(root,'worker-jwt.json'),'do-not-log-secret');
  await assert.rejects(loadWorkerAuth(join(root,'worker.json'),config.publicBaseUrl),(error:Error)=>!error.message.includes('do-not-log-secret'));
 }finally{await rm(root,{recursive:true,force:true});}
});
