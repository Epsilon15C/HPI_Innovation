import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {buildApp} from '../src/local/app.js';
import {pool} from '../src/local/store.js';
import {passwordHash,tokenHash} from '../src/local/worker-auth.js';

export async function clientPortalChecks(t:any){await t.test('R117–R119: panel por cliente, OT, versiones, paginación y acceso aislado',async()=>{
 const config={username:'portal-qa',salt:'b'.repeat(64),hash:(await passwordHash('isolated-portal-password','b'.repeat(64))).toString('hex'),publicBaseUrl:'http://127.0.0.1:5183'},app=buildApp({auth:config});
 const token=()=>randomBytes(32).toString('base64url');
 const call=(method:string,url:string,payload?:any,cookie?:string)=>app.inject({method:method as any,url,payload,headers:cookie?{cookie}:{}});
 try{
  const login=await call('POST','/api/auth/login',{username:config.username,password:'isolated-portal-password'}),worker=String(login.headers['set-cookie']).split(';')[0];
  const local=(method:string,path:string,payload?:any)=>call(method,'/api/local'+path,payload,worker);
  const customerA=randomUUID(),customerB=randomUUID();
  for(const id of [customerA,customerB])await pool.query('INSERT INTO local_hpi.customers(id,data) VALUES($1,$2)',[id,{name:'Mismo nombre',ruc:'',address:'',contacts:[]}]);
  const pdf=Buffer.from('%PDF-1.4\nPDF fijo portal'),baseContent={ev:'EV portal',cliente:'Mismo nombre',componentesEvaluados:[],repuestos:[],trabajos:[],conclusiones:['Original'],sourceDocument:{filename:'PRIVATE'},contactSnapshot:{email:'PRIVATE'}};
  async function deliver(ot:string){const id='portal-'+randomUUID(),content={...baseContent,id,ot};await local('PUT','/saved-evaluations/'+id,{expectedRevision:0,content});await local('POST','/saved-evaluations/'+id+'/finalize',{expectedRevision:1});const file=(await local('POST','/saved-evaluations/'+id+'/files',{expectedRevision:2,format:'pdf',base64:pdf.toString('base64')})).json();const secret=token(),body={expectedRevision:2,pdfId:file.id,token:secret,requestKey:randomUUID(),expiresDays:7},created=await local('POST','/saved-evaluations/'+id+'/deliveries',body);assert.equal(created.statusCode,201,created.body);return {...created.json(),reportId:id,secret,body,content};}
  const a=await deliver('002321'),b=await deliver('002322'),foreign=await deliver('002321');
  const attached=await local('POST','/deliveries/'+a.id+'/portal',{customerId:customerA});assert.equal(attached.statusCode,200,attached.body);const portalId=attached.json().portalId;
  assert.equal((await local('POST','/deliveries/'+a.id+'/portal',{customerId:customerA})).json().portalId,portalId);
  assert.equal((await local('POST','/deliveries/'+a.id+'/portal',{customerId:customerB})).statusCode,409);
  assert.equal((await local('POST','/deliveries/'+b.id+'/portal',{customerId:customerA})).json().portalId,portalId);
  const foreignPortal=(await local('POST','/deliveries/'+foreign.id+'/portal',{customerId:customerB})).json().portalId;assert.notEqual(portalId,foreignPortal);
  assert.equal((await call('POST','/api/local/deliveries/'+a.id+'/portal',{customerId:customerA})).statusCode,401);
  const accessToken=token(),key=randomUUID(),access=await local('POST','/client-portals/'+portalId+'/links',{token:accessToken,requestKey:key,expiresDays:30});assert.equal(access.statusCode,201,access.body);
  assert.equal((await local('POST','/client-portals/'+portalId+'/links',{token:accessToken,requestKey:key,expiresDays:30})).json().id,access.json().id);
  assert.equal((await local('POST','/client-portals/'+portalId+'/links',{token:token(),requestKey:key,expiresDays:30})).statusCode,409);
  assert.ok(!access.body.includes(accessToken));const stored=(await pool.query('SELECT token_hash FROM local_hpi.client_portal_links WHERE id=$1',[access.json().id])).rows[0];assert.equal(stored.token_hash,tokenHash(accessToken));
  const exchange=await call('POST','/api/client-portal/session',{token:accessToken});assert.equal(exchange.statusCode,200,exchange.body);assert.equal(exchange.json().portalId,portalId);assert.ok(String(exchange.headers['set-cookie']).includes('Path=/api/client-portal/'+portalId+'/'));const cookie=String(exchange.headers['set-cookie']).split(';')[0],base='/api/client-portal/'+portalId;
  const get=(path:string)=>call('GET',base+path,undefined,cookie);
  const list=await get('/reports');assert.equal(list.statusCode,200,list.body);assert.equal(list.json().total,2);assert.equal(list.json().clientName,'Mismo nombre');assert.equal(list.json().items.length,2);assert.ok(!list.body.includes('PRIVATE'));assert.ok(!list.body.includes('data:image'));assert.ok(!list.body.includes(foreign.id));
  const search=await get('/reports?ot=OT%20002321');assert.equal(search.json().total,1);assert.equal(search.json().items[0].id,a.id);assert.equal((await get('/reports?ot=999')).json().total,0);assert.equal((await get('/reports?page=0')).statusCode,400);assert.equal((await get('/reports?ot='+('a'.repeat(101)))).statusCode,400);
  assert.equal((await get('/deliveries/'+a.id+'/report')).json().report.savedRevision,2);assert.deepEqual((await get('/deliveries/'+a.id+'/pdf')).rawPayload,pdf);
  assert.equal((await get('/deliveries/'+foreign.id+'/report')).statusCode,404);assert.equal((await get('/deliveries/'+foreign.id+'/pdf')).statusCode,404);assert.equal((await get('/deliveries/'+a.id+'/assets/source-1.png')).statusCode,404);
  assert.equal((await call('GET','/api/client-portal/'+foreignPortal+'/reports',undefined,cookie)).statusCode,404);assert.equal((await call('GET','/api/local/customers',undefined,cookie)).statusCode,401);
  const individual=await call('POST','/api/client/session',{token:a.secret}),individualCookie=String(individual.headers['set-cookie']).split(';')[0];assert.equal((await call('GET',base+'/reports',undefined,individualCookie)).statusCode,401);
  const duplicate=(await local('POST','/saved-evaluations/'+a.reportId+'/deliveries',{...a.body,token:token(),requestKey:randomUUID()})).json();await local('POST','/deliveries/'+duplicate.id+'/portal',{customerId:customerA});assert.equal((await get('/reports')).json().total,2);
  // Distintas versiones del mismo informe conservan sus entregas/PDF.
  await local('POST','/saved-evaluations/'+a.reportId+'/reopen',{expectedRevision:2});await local('PUT','/saved-evaluations/'+a.reportId,{expectedRevision:3,content:{...a.content,conclusiones:['Nuevo']}});await local('POST','/saved-evaluations/'+a.reportId+'/finalize',{expectedRevision:4});const file5=(await local('POST','/saved-evaluations/'+a.reportId+'/files',{expectedRevision:5,format:'pdf',base64:pdf.toString('base64')})).json(),v5=(await local('POST','/saved-evaluations/'+a.reportId+'/deliveries',{expectedRevision:5,pdfId:file5.id,token:token(),requestKey:randomUUID(),expiresDays:7})).json();await local('POST','/deliveries/'+v5.id+'/portal',{customerId:customerA});assert.equal((await get('/reports')).json().total,3);assert.deepEqual((await get('/deliveries/'+a.id+'/report')).json().report.conclusiones,['Original']);
  for(let i=0;i<11;i++){const d=await deliver('L-'+i);await local('POST','/deliveries/'+d.id+'/portal',{customerId:customerA});}
  const page1=(await get('/reports')).json(),page2=(await get('/reports?page=2')).json();assert.equal(page1.total,14);assert.equal(page1.items.length,12);assert.equal(page2.items.length,2);assert.ok(page1.items.every((x:any)=>!page2.items.some((y:any)=>x.id===y.id)));
  // La entrega archivada sigue en el panel aunque venza su enlace individual.
  const oldToken=token(),old=(await pool.query("INSERT INTO local_hpi.client_deliveries(request_key,report_id,revision,pdf_id,projection,sha256,token_hash,client_name,issued_by,expires_at) SELECT $1,report_id,revision,pdf_id,projection,sha256,$2,client_name,issued_by,now()-interval '1 day' FROM local_hpi.client_deliveries WHERE id=$3 RETURNING id",[randomUUID(),tokenHash(oldToken),a.id])).rows[0];await local('POST','/deliveries/'+old.id+'/portal',{customerId:customerA});assert.equal((await call('POST','/api/client/session',{token:oldToken})).statusCode,404);assert.equal((await get('/deliveries/'+old.id+'/report')).statusCode,200);assert.ok((await get('/reports?ot=002321')).json().items.some((x:any)=>x.id===old.id));
  await assert.rejects(pool.query('UPDATE local_hpi.client_portals SET customer_id=$1 WHERE id=$2',[customerB,portalId]),/inmutable/i);
  await assert.rejects(pool.query('UPDATE local_hpi.client_portal_deliveries SET portal_id=$1 WHERE delivery_id=$2',[foreignPortal,a.id]),/inmutable/i);
  const expired=token();await pool.query("INSERT INTO local_hpi.client_portal_links(portal_id,request_key,token_hash,issued_by,expires_at) VALUES($1,$2,$3,'QA',now()-interval '1 day')",[portalId,randomUUID(),tokenHash(expired)]);assert.equal((await call('POST','/api/client-portal/session',{token:expired})).statusCode,404);assert.equal((await call('POST','/api/client-portal/session',{token:token()})).statusCode,404);
  await local('POST','/deliveries/'+b.id+'/revoke');assert.equal((await get('/reports?ot=002322')).json().total,0);assert.equal((await get('/deliveries/'+b.id+'/pdf')).statusCode,404);
  await pool.query("UPDATE local_hpi.client_portal_sessions SET expires_at=now()-interval '1 second' WHERE token_hash=$1",[tokenHash(cookie.split('=')[1])]);assert.equal((await get('/reports')).statusCode,404);
  const again=await call('POST','/api/client-portal/session',{token:accessToken}),againCookie=String(again.headers['set-cookie']).split(';')[0];await local('POST','/client-portal-links/'+access.json().id+'/revoke');assert.equal((await call('GET',base+'/reports',undefined,againCookie)).statusCode,404);assert.equal((await call('GET',base+'/deliveries/'+a.id+'/pdf',undefined,againCookie)).statusCode,404);assert.equal((await call('GET',base+'/deliveries/'+a.id+'/assets/header.png',undefined,againCookie)).statusCode,404);assert.equal((await call('POST','/api/client-portal/session',{token:accessToken})).statusCode,404);
 }finally{await app.close();}
});}
