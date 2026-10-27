import test from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import {mkdtemp,mkdir,writeFile,rm,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {registerInspectionCases} from '../src/local/inspection-cases.js';
const localApp=()=>{const app=Fastify();app.setErrorHandler((error:any,_req,reply)=>reply.code(error.statusCode||500).send({error:error.message}));return app;};

test('R112: galería y originales privados de lectura, sin depender de PostgreSQL',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hpi-pool-')),app=localApp();
 try{
  await mkdir(join(root,'CASO-001'));await writeFile(join(root,'manifest.json'),JSON.stringify({schemaVersion:1,cases:[{id:'CASO-001'}]}));
  await writeFile(join(root,'gallery.html'),'<title>Casos HPI</title>');await writeFile(join(root,'CASO-001','original.jpg'),Buffer.from([255,216,255,217]));
  await writeFile(join(root,'cases.csv'),'id,ot\nCASO-001,1\n');
  await writeFile(join(root,'suggestions.json'),JSON.stringify({version:1,cases:[],selectionSha256:'a'.repeat(64)}));
  registerInspectionCases(app,{root});
  assert.equal((await app.inject('/api/local/inspection-cases')).json().cases[0].id,'CASO-001');
  const gallery=await app.inject('/api/local/inspection-cases/gallery');assert.equal(gallery.statusCode,200);assert.match(gallery.headers['content-type']!,/text\/html/);
  const photo=await app.inject('/api/local/inspection-cases/assets/CASO-001/original.jpg');assert.equal(photo.statusCode,200);assert.deepEqual(photo.rawPayload,Buffer.from([255,216,255,217]));assert.equal(photo.headers['x-content-type-options'],'nosniff');assert.match(photo.headers['cache-control']!,/no-store/);
  const download=await app.inject('/api/local/inspection-cases/assets/CASO-001/original.jpg?download=1');assert.match(download.headers['content-disposition']!,/attachment; filename="CASO-001-original.jpg"/);
  assert.equal((await app.inject({method:'POST',url:'/api/local/inspection-cases'})).statusCode,404);
  const csv=await app.inject('/api/local/inspection-cases/exports/cases.csv');assert.equal(csv.statusCode,200);assert.match(csv.headers['content-disposition']!,/attachment/);assert.match(csv.body,/CASO-001/);
  assert.equal((await app.inject('/api/local/inspection-cases/exports/seed.json')).statusCode,404);
  const suggestions=await app.inject('/api/local/inspection-cases/suggestions');assert.equal(suggestions.statusCode,200);assert.deepEqual(suggestions.json().cases,[]);assert.match(suggestions.headers['cache-control']!,/no-store/);
 }finally{await app.close();await rm(root,{recursive:true,force:true});}
});
test('R112: ausencia legible y sólo archivos/casos permitidos, incluso ante enlace simbólico',async()=>{
 const root=await mkdtemp(join(tmpdir(),'hpi-pool-')),outside=await mkdtemp(join(tmpdir(),'hpi-other-')),app=localApp();
 try{
  registerInspectionCases(app,{root});let reply=await app.inject('/api/local/inspection-cases');assert.equal(reply.statusCode,404);assert.match(reply.json().error,/casos/i);
  await mkdir(join(root,'CASO-001'));await writeFile(join(root,'manifest.json'),JSON.stringify({schemaVersion:1,cases:[{id:'CASO-001'}]}));await writeFile(join(outside,'secret.txt'),'PRIVATE');
  await symlink(join(outside,'secret.txt'),join(root,'CASO-001','detail.png'));
  for(const path of ['CASO-999/original.jpg','CASO-001/secret.txt','CASO-001/detail.png','CASO-001/%2e%2e%2fmanifest.json','CASO-001/%2e%2e%5cmanifest.json']){
   reply=await app.inject('/api/local/inspection-cases/assets/'+path);assert.ok([400,404].includes(reply.statusCode),path);assert.ok(!reply.body.includes('PRIVATE'));
  }
 }finally{await app.close();await rm(root,{recursive:true,force:true});await rm(outside,{recursive:true,force:true});}
});
