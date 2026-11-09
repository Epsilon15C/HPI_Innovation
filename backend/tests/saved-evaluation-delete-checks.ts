import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {buildApp} from '../src/local/app.js';
import {pool} from '../src/local/store.js';
import {passwordHash} from '../src/local/worker-auth.js';

export async function savedEvaluationDeleteChecks(t:any,main:any){
 await t.test('R181: borrado lógico de borradores y finalizados, CAS 409, revocación de entregas y exclusión en vistas',async()=>{
  const adminKey='isolated-delete-admin-key-123456789012345';
  const auth={
   username:'delete-qa',
   salt:'c'.repeat(64),
   hash:(await passwordHash('isolated-delete-password','c'.repeat(64))).toString('hex'),
   publicBaseUrl:'http://127.0.0.1:5183'
  };
  const app=buildApp({auth,rag:{adminKey}});
  const req=(method:string,url:string,payload?:any,headers?:Record<string,string>)=>
   app.inject({method:method as any,url,payload,headers});
  try{
   assert.equal((await req('DELETE','/api/local/saved-evaluations/any',{expectedRevision:1})).statusCode,401);
   const login=await req('POST','/api/auth/login',{username:auth.username,password:'isolated-delete-password'});
   assert.equal(login.statusCode,200);
   const workerCookie=String(login.headers['set-cookie']).split(';')[0];
   const local=(method:string,path:string,payload?:any)=>req(method,'/api/local'+path,payload,{cookie:workerCookie});
   const ragAdmin=(method:string,path:string,payload?:any)=>req(method,'/api/local/rag/admin'+path,payload,{cookie:workerCookie,authorization:'Bearer '+adminKey});

   // 1. Crear un borrador y un informe finalizado con PDF, entrega individual, portal y cotización.
   const draftId='delete-draft-'+randomUUID();
   const finalId='delete-final-'+randomUUID();
   const keeperId='delete-keeper-'+randomUUID();
   const customerId=randomUUID();
   await pool.query('INSERT INTO local_hpi.customers(id,data) VALUES($1,$2)',[customerId,{name:'Cliente Borrado QA',ruc:'',address:'',contacts:[]}]);

   const baseContent=(id:string,ot:string)=>({
    id,
    ev:'EV '+ot,
    ot,
    cliente:'Cliente Borrado QA',
    customerId,
    descripcion:'Cilindro '+ot,
    componentesEvaluados:[{id:'comp-'+ot,tipo:'Camisa',fotos:[],comentario:'Observación '+ot,recomendacion:'Recomendación '+ot}],
    repuestos:[{item:1,np:'NP-1',descripcion:'Sello',cantidad:'1'}],
    trabajos:[],
    conclusiones:['Conclusión '+ot],
    estado:'Borrador'
   });

   const draftSaved=(await local('PUT','/saved-evaluations/'+draftId,{expectedRevision:0,content:baseContent(draftId,'OT-DEL-DRAFT')})).json();
   assert.equal(draftSaved.revision,1);
   await local('PUT','/saved-evaluations/'+draftId,{expectedRevision:1,content:{...baseContent(draftId,'OT-DEL-DRAFT'),cliente:'Cliente Borrado Editado'}});

   const finalContent=baseContent(finalId,'OT-DEL-FINAL');
   const finalSaved=(await local('PUT','/saved-evaluations/'+finalId,{expectedRevision:0,content:finalContent})).json();
   const finalized=(await local('POST','/saved-evaluations/'+finalId+'/finalize',{expectedRevision:1})).json();
   assert.equal(finalized.revision,2);

   const keeperSaved=(await local('PUT','/saved-evaluations/'+keeperId,{expectedRevision:0,content:baseContent(keeperId,'OT-DEL-KEEP')})).json();
   assert.ok(finalSaved.documentCode!==draftSaved.documentCode);
   assert.ok(keeperSaved.documentCode>finalSaved.documentCode);

   // Archivar PDF, crear entrega individual y adjuntarla al portal del cliente
   const pdfBytes=Buffer.from('%PDF-1.4\nEntrega a revocar al eliminar\n%%EOF');
   const pdfFile=(await local('POST','/saved-evaluations/'+finalId+'/files',{expectedRevision:2,format:'pdf',base64:pdfBytes.toString('base64')})).json();
   const clientToken=randomBytes(32).toString('base64url');
   const deliveryRes=await local('POST','/saved-evaluations/'+finalId+'/deliveries',{
    expectedRevision:2,
    pdfId:pdfFile.id,
    token:clientToken,
    requestKey:randomUUID(),
    expiresDays:30
   });
   assert.equal(deliveryRes.statusCode,201,deliveryRes.body);
   const delivery=deliveryRes.json();

   const attached=await local('POST','/deliveries/'+delivery.id+'/portal',{customerId});
   assert.equal(attached.statusCode,200);
   const portalId=attached.json().portalId;
   const portalToken=randomBytes(32).toString('base64url');
   await local('POST','/client-portals/'+portalId+'/links',{token:portalToken,requestKey:randomUUID(),expiresDays:30});

   const cSession=await req('POST','/api/client/session',{token:clientToken});
   assert.equal(cSession.statusCode,200);
   const clientCookie=String(cSession.headers['set-cookie']).split(';')[0];

   const pSession=await req('POST','/api/client-portal/session',{token:portalToken});
   assert.equal(pSession.statusCode,200);
   const portalCookie=String(pSession.headers['set-cookie']).split(';')[0];

   // Confirmar visibilidad previa a eliminar
   assert.equal((await req('GET','/api/client/'+delivery.id+'/report',undefined,{cookie:clientCookie})).statusCode,200);
   assert.equal((await req('GET','/api/client-portal/'+portalId+'/reports',undefined,{cookie:portalCookie})).json().total,1);

   // 2. CAS 409 y validación de expectedRevision antes de borrar
   assert.equal((await local('DELETE','/saved-evaluations/'+draftId,{expectedRevision:0})).statusCode,400);
   assert.equal((await local('DELETE','/saved-evaluations/'+draftId,{expectedRevision:1})).statusCode,409);
   assert.equal((await local('DELETE','/saved-evaluations/'+finalId,{expectedRevision:1})).statusCode,409);
   assert.equal((await local('GET','/saved-evaluations/'+draftId)).statusCode,200);
   assert.equal((await local('GET','/saved-evaluations/'+finalId)).statusCode,200);

   // 3. Eliminar borrador (rev 2) y finalizado (rev 2)
   const delDraft=await local('DELETE','/saved-evaluations/'+draftId,{expectedRevision:2});
   assert.equal(delDraft.statusCode,200,delDraft.body);
   assert.equal(delDraft.json().id,draftId);
   assert.equal(delDraft.json().documentCode,draftSaved.documentCode);
   assert.ok(delDraft.json().deletedAt);

   const delFinal=await local('DELETE','/saved-evaluations/'+finalId,{expectedRevision:2});
   assert.equal(delFinal.statusCode,200,delFinal.body);
   assert.equal(delFinal.json().id,finalId);
   assert.equal(delFinal.json().documentCode,finalSaved.documentCode);
   assert.ok(delFinal.json().deletedAt);

   // Segunda eliminación o inexistente -> 404
   assert.equal((await local('DELETE','/saved-evaluations/'+draftId,{expectedRevision:2})).statusCode,404);
   assert.equal((await local('DELETE','/saved-evaluations/no-existe-uuid',{expectedRevision:1})).statusCode,404);

   // 4. Listados y endpoints operativos excluyen o devuelven 404
   const list=(await local('GET','/saved-evaluations')).json();
   assert.ok(!list.some((r:any)=>r.id===draftId||r.id===finalId));
   assert.ok(list.some((r:any)=>r.id===keeperId));

   const overview=(await local('GET','/overview')).json();
   assert.ok(!JSON.stringify(overview).includes(draftId));
   assert.ok(!JSON.stringify(overview).includes(finalId));
   assert.ok(!overview.recent.some((r:any)=>r.id===draftId||r.id===finalId));
   const assessments=(await local('GET','/overview/assessments')).json();
   assert.ok(!JSON.stringify(assessments).includes(draftId));
   assert.ok(!JSON.stringify(assessments).includes(finalId));

   for(const targetId of [draftId,finalId]){
    assert.equal((await local('GET','/saved-evaluations/'+targetId)).statusCode,404);
    assert.equal((await local('GET','/saved-evaluations/'+targetId+'/versions')).statusCode,404);
    assert.equal((await local('POST','/saved-evaluations/'+targetId+'/finalize',{expectedRevision:2})).statusCode,404);
    assert.equal((await local('POST','/saved-evaluations/'+targetId+'/reopen',{expectedRevision:2})).statusCode,404);
    assert.equal((await local('GET','/saved-evaluations/'+targetId+'/files')).statusCode,404);
    assert.equal((await local('POST','/saved-evaluations/'+targetId+'/files',{expectedRevision:2,format:'pdf',base64:pdfBytes.toString('base64')})).statusCode,404);
    assert.equal((await local('GET','/saved-evaluations/'+targetId+'/client-preview')).statusCode,404);
    assert.equal((await local('GET','/saved-evaluations/'+targetId+'/deliveries')).statusCode,404);
    assert.equal((await local('POST','/saved-evaluations/'+targetId+'/deliveries',{expectedRevision:2,pdfId:pdfFile.id,token:randomBytes(32).toString('base64url'),requestKey:randomUUID(),expiresDays:7})).statusCode,404);
    assert.equal((await local('POST','/purchase-requests',{draftKey:randomUUID(),reportId:targetId,reportRevision:2})).statusCode,404);
    assert.equal((await local('POST','/quotation-numbers',{reportKey:targetId})).statusCode,404);
    assert.equal((await ragAdmin('GET','/retrieval-reports/'+targetId)).statusCode,404);
    assert.equal((await ragAdmin('GET','/retrieval-reports/'+targetId+'/origin-preview')).statusCode,404);
    assert.equal((await ragAdmin('POST','/retrieval-reports/'+targetId+'/origin-link',{expectedRevision:2,sourceId:randomUUID(),previewSha256:'0'.repeat(64)})).statusCode,404);
    assert.equal((await ragAdmin('GET','/decision-evaluations/reports/'+targetId+'/targets')).statusCode,404);
    // PUT con revision=0 o previa no debe intentar INSERT y provocar 500 PK duplicado
    assert.equal((await local('PUT','/saved-evaluations/'+targetId,{expectedRevision:0,content:baseContent(targetId,'OT-REWRITE')})).statusCode,404);
    assert.equal((await local('PUT','/saved-evaluations/'+targetId,{expectedRevision:2,content:baseContent(targetId,'OT-REWRITE')})).statusCode,404);
   }

   const retrievalList=(await ragAdmin('GET','/retrieval-reports?query=OT-DEL-')).json();
   assert.ok(retrievalList.items.some((r:any)=>r.id===keeperId));
   assert.ok(!retrievalList.items.some((r:any)=>r.id===draftId||r.id===finalId));

   const datasetRes=await ragAdmin('POST','/decision-evaluations/datasets',{});
   assert.equal(datasetRes.statusCode,200,datasetRes.body);
   assert.ok(!datasetRes.json().cases.some((c:any)=>c.reportId===draftId||c.reportId===finalId));
   assert.ok(datasetRes.json().cases.some((c:any)=>c.reportId===keeperId));

   // 5. Enlaces de cliente y portal revocados automáticamente
   assert.equal((await req('GET','/api/client/'+delivery.id+'/report',undefined,{cookie:clientCookie})).statusCode,404);
   assert.equal((await req('GET','/api/client/'+delivery.id+'/pdf',undefined,{cookie:clientCookie})).statusCode,404);
   assert.equal((await req('POST','/api/client/session',{token:clientToken})).statusCode,404);
   assert.equal((await req('GET','/api/client-portal/'+portalId+'/reports',undefined,{cookie:portalCookie})).json().total,0);
   assert.equal((await req('GET','/api/client-portal/'+portalId+'/deliveries/'+delivery.id+'/report',undefined,{cookie:portalCookie})).statusCode,404);

   // 6. Integridad de auditoría e historial inmutable + correlativo INF no reutilizado
   assert.equal(Number((await pool.query('SELECT count(*) n FROM local_hpi.saved_evaluation_versions WHERE id=$1',[draftId])).rows[0].n),2);
   assert.equal(Number((await pool.query('SELECT count(*) n FROM local_hpi.saved_evaluation_versions WHERE id=$1',[finalId])).rows[0].n),2);
   assert.equal(Number((await pool.query('SELECT count(*) n FROM local_hpi.report_files WHERE id=$1',[pdfFile.id])).rows[0].n),1);
   const deliveryRow=(await pool.query('SELECT revoked_at FROM local_hpi.client_deliveries WHERE id=$1',[delivery.id])).rows[0];
   assert.ok(deliveryRow.revoked_at);
   assert.equal(Number((await pool.query('SELECT count(*) n FROM local_hpi.report_learning_samples WHERE report_id=$1',[finalId])).rows[0].n),2);

   const afterId='delete-after-'+randomUUID();
   const afterSaved=(await local('PUT','/saved-evaluations/'+afterId,{expectedRevision:0,content:baseContent(afterId,'OT-AFTER')})).json();
   assert.ok(afterSaved.documentCode>keeperSaved.documentCode);
   assert.ok(![draftSaved.documentCode,finalSaved.documentCode,keeperSaved.documentCode].includes(afterSaved.documentCode));
  }finally{
   await app.close();
  }
 });
}
