import assert from 'node:assert/strict';import {randomBytes,randomUUID} from 'node:crypto';
import {buildApp} from '../src/local/app.js';import {pool} from '../src/local/store.js';import {passwordHash,tokenHash} from '../src/local/worker-auth.js';
export async function clientDeliveryChecks(t:any,main:any){await t.test('R114–R116: trabajador autenticado, entrega fija, cliente aislado, expiración y revocación',async()=>{
 const config={username:'worker-qa',salt:'a'.repeat(64),hash:(await passwordHash('secret-for-isolated-test','a'.repeat(64))).toString('hex'),publicBaseUrl:'http://127.0.0.1:5183'},app=buildApp({auth:config} as any);
 try{
  const req=(method:string,url:string,payload?:any,cookie?:string)=>app.inject({method:method as any,url,payload,headers:cookie?{cookie}:{}});
  assert.equal((await req('GET','/api/local/saved-evaluations')).statusCode,401);
  assert.equal((await req('POST','/api/auth/login',{username:config.username,password:'wrong'})).statusCode,401);
  const login=await req('POST','/api/auth/login',{username:config.username,password:'secret-for-isolated-test'});assert.equal(login.statusCode,200);const worker=String(login.headers['set-cookie']).split(';')[0];assert.match(String(login.headers['set-cookie']),/HttpOnly; SameSite=Strict/);
  assert.equal((await req('GET','/api/auth/check',undefined,worker)).statusCode,200);
  assert.equal((await app.inject({method:'POST',url:'/api/auth/logout',headers:{cookie:worker,origin:'https://elsewhere.test'}})).statusCode,403);
  const id='delivery-'+randomUUID(),photo='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l+0AAAAASUVORK5CYII=',content={id,ev:'EV aislada',ot:'OT QA',cliente:'Cliente QA',contactSnapshot:{email:'PRIVATE'},sourceDocument:{filename:'PRIVATE'},motivo:'PRIVATE',componentesEvaluados:[],recepcionFoto:{id:'p',nombre:'p.png',dataUrl:photo},repuestos:[],trabajos:[],conclusiones:['Texto original']};
  const local=(method:string,path:string,payload?:any)=>req(method,'/api/local'+path,payload,worker);
  assert.equal((await local('PUT','/saved-evaluations/'+id,{expectedRevision:0,content})).statusCode,200);
  const pdf=Buffer.from('%PDF-1.4\nQA entrega fija'),file1=(await local('POST','/saved-evaluations/'+id+'/files',{expectedRevision:1,format:'pdf',base64:pdf.toString('base64')})).json();
  const token=randomBytes(32).toString('base64url'),requestKey=randomUUID(),body={expectedRevision:1,pdfId:file1.id,token,requestKey,expiresDays:7};
  assert.equal((await local('POST','/saved-evaluations/'+id+'/deliveries',body)).statusCode,409);
  assert.equal((await local('POST','/saved-evaluations/'+id+'/finalize',{expectedRevision:1})).json().revision,2);
  assert.equal((await local('POST','/saved-evaluations/'+id+'/deliveries',{...body,expectedRevision:2})).statusCode,409);
  const file2=(await local('POST','/saved-evaluations/'+id+'/files',{expectedRevision:2,format:'pdf',base64:pdf.toString('base64')})).json(),ready={...body,expectedRevision:2,pdfId:file2.id};
  const created=await local('POST','/saved-evaluations/'+id+'/deliveries',ready);assert.equal(created.statusCode,201,created.body);const delivery=created.json(),clientBase='/api/client/'+created.json().id;assert.ok(!created.body.includes(token));assert.equal((await local('POST','/saved-evaluations/'+id+'/deliveries',ready)).json().id,delivery.id);
  assert.equal((await local('POST','/saved-evaluations/'+id+'/deliveries',{...ready,token:randomBytes(32).toString('base64url')})).statusCode,409);
  const stored=(await pool.query('SELECT * FROM local_hpi.client_deliveries WHERE id=$1',[delivery.id])).rows[0];assert.equal(stored.token_hash,tokenHash(token));assert.ok(!JSON.stringify(stored).includes(token));assert.ok(!JSON.stringify(stored.projection).includes('PRIVATE'));
  const exchange=await req('POST','/api/client/session',{token});assert.equal(exchange.statusCode,200);assert.equal(exchange.json().deliveryId,delivery.id);assert.ok(String(exchange.headers['set-cookie']).includes('Path='+clientBase+'/'));const client=String(exchange.headers['set-cookie']).split(';')[0];assert.match(String(exchange.headers['set-cookie']),/HttpOnly; SameSite=Strict/);
  assert.equal((await req('GET','/api/local/saved-evaluations',undefined,client)).statusCode,401);
  assert.equal((await req('GET','/api/local/inspection-cases/suggestions',undefined,client)).statusCode,401);
  assert.equal((await local('GET','/inspection-cases/suggestions')).statusCode,404);
  const view=await req('GET',clientBase+'/report',undefined,client);assert.equal(view.statusCode,200);assert.deepEqual(view.json().report.conclusiones,['Texto original']);assert.ok(!view.body.includes('PRIVATE'));assert.equal(view.json().report.savedRevision,2);
  assert.deepEqual((await req('GET',clientBase+'/pdf',undefined,client)).rawPayload,pdf);assert.equal((await req('GET',clientBase+'/assets/source-1.png',undefined,client)).statusCode,404);
  const otherToken=randomBytes(32).toString('base64url'),other=(await local('POST','/saved-evaluations/'+id+'/deliveries',{...ready,token:otherToken,requestKey:randomUUID()})).json(),otherSession=await req('POST','/api/client/session',{token:otherToken}),otherCookie=String(otherSession.headers['set-cookie']).split(';')[0];
  assert.equal((await req('GET',clientBase+'/report',undefined,otherCookie)).statusCode,404);assert.equal((await req('GET','/api/client/'+other.id+'/pdf',undefined,client)).statusCode,404);assert.equal((await req('GET',clientBase+'/report',undefined,client)).statusCode,200);
  await assert.rejects(pool.query("UPDATE local_hpi.client_deliveries SET projection='{}' WHERE id=$1",[delivery.id]),/inmutables/i);
  await local('POST','/saved-evaluations/'+id+'/reopen',{expectedRevision:2});await local('PUT','/saved-evaluations/'+id,{expectedRevision:3,content:{...content,conclusiones:['Texto nuevo']}});
  assert.deepEqual((await req('GET',clientBase+'/report',undefined,client)).json().report.conclusiones,['Texto original']);assert.deepEqual((await req('GET',clientBase+'/pdf',undefined,client)).rawPayload,pdf);
  const newPdf = Buffer.from('%PDF-1.4\nQA entrega posterior');
  const newFile = await local('POST', '/saved-evaluations/' + id + '/files', {
   expectedRevision: 4, format: 'pdf', base64: newPdf.toString('base64')
  });
  assert.equal(newFile.statusCode, 200, newFile.body);
  assert.notEqual(newFile.json().id, file2.id);
  const metadata = { ...content, conclusiones: ['Texto nuevo'], pdf: 'oficial.pdf' };
  assert.equal((await local('PUT', '/saved-evaluations/' + id, {
   expectedRevision: 4, content: metadata
  })).json().revision, 5);
  assert.equal((await local('POST', '/saved-evaluations/' + id + '/finalize', {
   expectedRevision: 5
  })).json().revision, 6);
  const newDeliveryPdf = await local('GET', '/saved-evaluations/' + id + '/delivery-pdf?revision=6');
  assert.equal(newDeliveryPdf.statusCode, 200, newDeliveryPdf.body);
  assert.equal(newDeliveryPdf.json().id, newFile.json().id);
  const newDelivery = await local('POST', '/saved-evaluations/' + id + '/deliveries', {
   ...ready, expectedRevision: 6, pdfId: newDeliveryPdf.json().id,
   token: randomBytes(32).toString('base64url'), requestKey: randomUUID()
  });
  assert.equal(newDelivery.statusCode, 201, newDelivery.body);
  assert.deepEqual((await req('GET', clientBase + '/pdf', undefined, client)).rawPayload, pdf);
  assert.equal((await local('GET', '/saved-evaluations/' + id + '/delivery-pdf?revision=4')).statusCode, 409);
  assert.equal((await local('POST', '/saved-evaluations/' + id + '/reopen', {
   expectedRevision: 6
  })).json().revision, 7);
  assert.equal((await local('PUT', '/saved-evaluations/' + id, {
   expectedRevision: 7, content: { ...metadata, conclusiones: ['Se cambió el contenido técnico'] }
  })).json().revision, 8);
  assert.equal((await local('GET', '/saved-evaluations/' + id + '/delivery-pdf?revision=8')).statusCode, 404);
  assert.equal((await req('POST','/api/client/session',{token:randomBytes(32).toString('base64url')})).statusCode,404);
  const expiredToken=randomBytes(32).toString('base64url');await pool.query("INSERT INTO local_hpi.client_deliveries(request_key,report_id,revision,pdf_id,projection,sha256,token_hash,client_name,issued_by,expires_at) SELECT $1,report_id,revision,pdf_id,projection,sha256,$2,client_name,issued_by,now()-interval '1 day' FROM local_hpi.client_deliveries WHERE id=$3",[randomUUID(),tokenHash(expiredToken),delivery.id]);assert.equal((await req('POST','/api/client/session',{token:expiredToken})).statusCode,404);
  assert.equal((await local('POST','/deliveries/'+delivery.id+'/revoke')).statusCode,200);assert.equal((await local('POST','/deliveries/'+delivery.id+'/revoke')).statusCode,200);assert.equal((await req('GET',clientBase+'/report',undefined,client)).statusCode,404);assert.equal((await req('GET',clientBase+'/pdf',undefined,client)).statusCode,404);assert.equal((await req('POST','/api/client/session',{token})).statusCode,404);
  assert.equal((await req('GET',clientBase+'/report')).statusCode,401);await req('POST','/api/auth/logout',undefined,worker);assert.equal((await req('GET','/api/auth/check',undefined,worker)).statusCode,401);
 }finally{await app.close();}
});}
