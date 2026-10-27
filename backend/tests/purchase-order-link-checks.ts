import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import type {TestContext} from 'node:test';
import {pool} from '../src/local/store.js';

export async function purchaseOrderLinkChecks(t:TestContext,call:(method:string,url:string,payload?:any)=>Promise<any>,fixture:()=>Promise<any>){
 const newOrder=async(code='00'+randomUUID())=>{const body={code,name:'OT aislada QA',header:{cliente:'Cliente QA',descripcion:'Componente QA'}},response=await call('POST','/work-orders',body);assert.equal(response.statusCode,201,response.body);return {...body,...response.json()};};
 const newRequest=async()=>{const f=await fixture();return {fixture:f,request:(await call('POST','/purchase-requests',f.body)).json()};};
 await t.test('R73: vínculo OT versionado, origen intacto, CAS/idempotencia y edición regular preserva snapshot',async()=>{
  const {fixture:f,request:r}=await newRequest(),order=await newOrder('OT QA'),url='/purchase-requests/'+r.id+'/work-order',body={expectedRevision:1,workOrderId:order.id,workOrderRevision:1};
  const linked=await call('PUT',url,body);assert.equal(linked.statusCode,200,linked.body);const row=linked.json();assert.equal(row.revision,2);assert.equal(row.data.workOrder.id,order.id);assert.equal(row.data.workOrder.code,'OT QA');assert.deepEqual(row.source,r.source);assert.deepEqual(row.data.items,r.data.items);assert.deepEqual((await call('GET','/saved-evaluations/'+f.id)).json().content,f.content);
  assert.equal((await call('PUT',url,body)).statusCode,409);assert.equal((await call('PUT',url,{...body,expectedRevision:2})).json().revision,2);
  const edit=await call('PUT','/purchase-requests/'+r.id,{expectedRevision:2,data:{title:r.data.title,notes:'Editado aparte',items:r.data.items.map(({origin,...item}:any)=>item),workOrder:{id:randomUUID()}}});assert.equal(edit.statusCode,200,edit.body);assert.deepEqual(edit.json().data.workOrder,row.data.workOrder);assert.equal((await call('GET','/purchase-requests')).json().find((v:any)=>v.id===r.id).workOrder.id,order.id);
  const versions=(await call('GET','/purchase-requests/'+r.id+'/versions')).json();assert.equal(versions.find((v:any)=>v.revision===1).data.workOrder,undefined);assert.equal(versions.find((v:any)=>v.revision===2).data.workOrder.id,order.id);
  const removed=await call('PUT',url,{expectedRevision:3,workOrderId:null,workOrderRevision:null});assert.equal(removed.json().revision,4);assert.equal(removed.json().data.workOrder,null);assert.deepEqual(removed.json().source,r.source);
 });
 await t.test('R73: OT ajena/ausente/obsoleta rechazada; crear OT con ceros y conservar snapshot del maestro',async()=>{
  const {request:r}=await newRequest(),order=await newOrder(),url='/purchase-requests/'+r.id+'/work-order';
  assert.equal((await call('PUT',url,{expectedRevision:1,workOrderId:order.id,workOrderRevision:1})).statusCode,409);assert.equal((await call('PUT',url,{expectedRevision:1,workOrderId:randomUUID(),workOrderRevision:1})).statusCode,404);assert.equal((await call('PUT',url,{expectedRevision:1,workOrderId:null,workOrderRevision:1})).statusCode,400);
  const manual=(await call('POST','/purchase-requests',{draftKey:randomUUID(),reportId:null,reportRevision:null,manual:{title:'QA sin informe',ot:'',cliente:''}})).json(),manualUrl='/purchase-requests/'+manual.id+'/work-order';
  assert.equal((await call('PUT',manualUrl,{expectedRevision:1,workOrderId:order.id,workOrderRevision:2})).statusCode,409);const linked=await call('PUT',manualUrl,{expectedRevision:1,workOrderId:order.id,workOrderRevision:1});assert.equal(linked.statusCode,200,linked.body);assert.equal(linked.json().data.workOrder.code,order.code);
  await call('PUT','/work-orders/'+order.id,{expectedRevision:1,name:'Nombre cambiado QA',customerId:null,bulletins:[]});assert.equal((await call('GET','/purchase-requests/'+manual.id)).json().data.workOrder.name,order.name);
 });
 await t.test('R73: fallo de historial revierte el vínculo y la revisión',async()=>{
  const r=(await call('POST','/purchase-requests',{draftKey:randomUUID(),reportId:null,reportRevision:null,manual:{title:'QA vínculo rollback',ot:'',cliente:''}})).json(),order=await newOrder();
  await pool.query("CREATE FUNCTION local_hpi.link_qa_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.data->>'title'='QA vínculo rollback' AND NEW.revision>1 THEN RAISE EXCEPTION 'QA vínculo rechazado'; END IF; RETURN NEW; END $$; CREATE TRIGGER link_qa_fail BEFORE INSERT ON local_hpi.purchase_request_versions FOR EACH ROW EXECUTE FUNCTION local_hpi.link_qa_fail()");
  try{assert.equal((await call('PUT','/purchase-requests/'+r.id+'/work-order',{expectedRevision:1,workOrderId:order.id,workOrderRevision:1})).statusCode,500);const current=(await call('GET','/purchase-requests/'+r.id)).json();assert.equal(current.revision,1);assert.equal(current.data.workOrder,undefined);}finally{await pool.query('DROP TRIGGER link_qa_fail ON local_hpi.purchase_request_versions; DROP FUNCTION local_hpi.link_qa_fail()');}
 });
}
