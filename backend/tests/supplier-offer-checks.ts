import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import type {TestContext} from 'node:test';
import {pool} from '../src/local/store.js';

export async function supplierOfferChecks(t:TestContext,call:(method:string,url:string,payload?:any)=>Promise<any>,fixture:()=>Promise<any>){
 const supplierData=(name='Proveedor QA '+randomUUID())=>({name,kind:'proveedor',ruc:'',website:'',contacts:[],families:'Sellos',notes:'',sourceReference:'Declaración manual de QA',active:true});
 const addSupplier=async()=>{const id=randomUUID(),data=supplierData(),response=await call('PUT','/suppliers/'+id,{expectedRevision:0,data});assert.equal(response.statusCode,200,response.body);return response.json();};
 const setup=async()=>{const f=await fixture(),req=await call('POST','/purchase-requests',f.body);assert.equal(req.statusCode,201);return {request:req.json(),supplier:await addSupplier()};};
 const draft=(request:any,supplier:any,item=0)=>({draftKey:randomUUID(),requestRevision:request.revision,itemId:request.data.items[item].id,supplierId:supplier.id,data:{status:'por_consultar',offeredNp:'',description:'',quantity:null,unit:'',unitPrice:null,currency:null,offerDate:null,validUntil:null,leadTime:'',paymentTerms:'',reference:'',notes:'',condition:'sin_definir'}});
 const quoted=(data:any)=>({...data,status:'cotizado',quantity:'1',unit:'juego',unitPrice:'0',currency:'USD',offerDate:'2026-10-22',reference:'Documento de QA aislado · página 1'});
 await t.test('R69: proveedor editable con CAS, identidad/reintento, duplicado y versiones inmutables',async()=>{
  const a=await addSupplier(),same=await call('PUT','/suppliers/'+a.id,{expectedRevision:0,data:a.data});assert.equal(same.statusCode,200);assert.equal(same.json().revision,1);
  assert.equal((await call('PUT','/suppliers/'+randomUUID(),{expectedRevision:0,data:{...a.data,name:'  '+a.data.name.toUpperCase()+'  '}})).statusCode,409);
  const edit=await call('PUT','/suppliers/'+a.id,{expectedRevision:1,data:{...a.data,notes:'Dato corregido',active:false}});assert.equal(edit.json().revision,2);assert.equal((await call('PUT','/suppliers/'+a.id,{expectedRevision:1,data:a.data})).statusCode,409);assert.equal((await call('GET','/suppliers')).json().find((row:any)=>row.id===a.id).data.active,false);
  assert.equal((await call('PUT','/suppliers/'+randomUUID(),{expectedRevision:0,data:{...a.data,ruc:'123'}})).statusCode,400);assert.equal((await call('PUT','/suppliers/'+randomUUID(),{expectedRevision:0,data:{...a.data,website:'javascript:alert(1)'}})).statusCode,400);await assert.rejects(pool.query('UPDATE local_hpi.supplier_versions SET data=$1 WHERE id=$2',['{}',a.id]),/inmutables/i);
 });
 await t.test('R70: ofertas por ID de fila, varios proveedores, null/cero exacto y snapshot de proveedor',async()=>{
  const {request,supplier}=await setup(),other=await addSupplier(),body=draft(request,supplier),url='/purchase-requests/'+request.id+'/offers';
  const a=await call('POST',url,body);assert.equal(a.statusCode,201,a.body);assert.equal(a.json().data.unitPrice,null);assert.equal(a.json().numericPrice,null);assert.equal(a.json().stale,false);assert.equal((await call('POST',url,body)).json().id,a.json().id);assert.equal((await call('POST',url,{...body,data:{...body.data,notes:'Otro contenido'}})).statusCode,409);
  assert.equal((await call('POST',url,draft(request,other))).statusCode,201);assert.equal((await call('POST',url,draft(request,supplier,1))).statusCode,201);
  const edit=await call('PUT','/item-offers/'+a.json().id,{expectedRevision:1,requestRevision:1,supplierId:supplier.id,data:quoted(body.data)});assert.equal(edit.statusCode,200,edit.body);assert.equal(edit.json().numericPrice,'0.0000');assert.equal(edit.json().data.unitPrice,'0');assert.equal(edit.json().itemSnapshot.quantity,'0');
  const offers=(await call('GET',url)).json();assert.equal(offers.filter((row:any)=>row.itemId===body.itemId).length,2);assert.equal(offers.filter((row:any)=>row.itemId===request.data.items[1].id).length,1);
  await call('PUT','/suppliers/'+supplier.id,{expectedRevision:1,data:{...supplier.data,name:supplier.data.name+' corregido'}});assert.equal((await call('GET',url)).json().find((row:any)=>row.id===a.json().id).supplierSnapshot.name,supplier.data.name);
  assert.equal((await call('PUT','/item-offers/'+a.json().id,{expectedRevision:1,requestRevision:1,supplierId:supplier.id,data:quoted(body.data)})).statusCode,409);assert.equal((await call('GET','/item-offers/'+a.json().id+'/versions')).json().length,2);await assert.rejects(pool.query('DELETE FROM local_hpi.item_offer_versions WHERE id=$1',[a.json().id]),/inmutables/i);
 });
 await t.test('R70/R71: oferta con fuente/precio inválidos o fila ajena no pasa; ofertas obsoletas conservadas',async()=>{
  const {request,supplier}=await setup(),body=draft(request,supplier),url='/purchase-requests/'+request.id+'/offers';
  for(const data of [{...quoted(body.data),reference:''},{...quoted(body.data),unitPrice:null},{...quoted(body.data),unitPrice:'1e3'},{...quoted(body.data),quantity:'0'},{...quoted(body.data),unitPrice:'1.234,56'},{...quoted(body.data),offerDate:'2026-02-30'}])assert.equal((await call('POST',url,{...body,draftKey:randomUUID(),data})).statusCode,400);
  assert.equal((await call('POST',url,{...body,itemId:randomUUID()})).statusCode,400);assert.equal((await call('POST',url,{...body,requestRevision:99})).statusCode,409);assert.equal((await call('POST',url,{...body,supplierId:null,data:quoted(body.data)})).statusCode,400);
  const created=await call('POST',url,{...body,data:{...quoted(body.data),unitPrice:'12,3456'}});assert.equal(created.statusCode,201,created.body);assert.equal(created.json().numericPrice,'12.3456');
  const edited={...request.data,items:request.data.items.slice(1).map(({origin,...item}:any)=>item)};assert.equal((await call('PUT','/purchase-requests/'+request.id,{expectedRevision:1,data:edited})).statusCode,200);const old=(await call('GET',url)).json().find((row:any)=>row.id===created.json().id);assert.equal(old.stale,true);assert.equal(old.itemSnapshot.id,body.itemId);assert.equal((await call('PUT','/item-offers/'+old.id,{expectedRevision:1,requestRevision:2,supplierId:supplier.id,data:old.data})).statusCode,400);
 });
 await t.test('R70: fallo al archivar revierte oferta y se puede reintentar; proveedor inactivo no se asigna',async()=>{
  const {request,supplier}=await setup(),body=draft(request,supplier),url='/purchase-requests/'+request.id+'/offers';await pool.query("CREATE FUNCTION local_hpi.offer_qa_fail() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.data->>'reference'='QA fallo' THEN RAISE EXCEPTION 'QA archivo de oferta rechazado'; END IF; RETURN NEW; END $$; CREATE TRIGGER offer_qa_fail BEFORE INSERT ON local_hpi.item_offer_versions FOR EACH ROW EXECUTE FUNCTION local_hpi.offer_qa_fail()");
  try{assert.equal((await call('POST',url,{...body,data:{...body.data,reference:'QA fallo'}})).statusCode,500);assert.equal((await call('GET',url)).json().length,0);const created=await call('POST',url,body);assert.equal(created.statusCode,201);assert.equal((await call('PUT','/item-offers/'+created.json().id,{expectedRevision:1,requestRevision:1,supplierId:supplier.id,data:{...body.data,reference:'QA fallo'}})).statusCode,500);assert.equal((await call('GET',url)).json()[0].revision,1);}finally{await pool.query('DROP TRIGGER offer_qa_fail ON local_hpi.item_offer_versions; DROP FUNCTION local_hpi.offer_qa_fail()');}
  await call('PUT','/suppliers/'+supplier.id,{expectedRevision:1,data:{...supplier.data,active:false}});assert.equal((await call('POST',url,{...body,draftKey:randomUUID()})).statusCode,400);
 });
}
