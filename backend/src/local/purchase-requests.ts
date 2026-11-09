import type {FastifyInstance} from 'fastify';
import {randomUUID} from 'node:crypto';
import {pool,transaction} from './store.js';
import {snapshotHash} from './domain.js';

const uuid={type:'string',pattern:'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'},str=(maxLength=300)=>({type:'string',maxLength});
const params={type:'object',required:['id'],properties:{id:uuid}};
const item={type:'object',additionalProperties:false,required:['id','np','description','quantity','unit','preference'],properties:{id:uuid,np:str(150),description:str(1000),quantity:str(100),unit:str(40),preference:{enum:['sin_definir','original','alternativo']},origin:{type:'null'}}};
const dataSchema={type:'object',additionalProperties:false,required:['title','notes','items'],properties:{title:{type:'string',minLength:1,maxLength:300},notes:str(4000),items:{type:'array',maxItems:200,items:item}}};
const fields='id,code,revision,source,data,sha256,updated_at AS "updatedAt"';
const reject=(message:string,statusCode=400):never=>{throw Object.assign(new Error(message),{statusCode});};
export function registerPurchaseRequests(app:FastifyInstance){
 app.get('/api/local/purchase-requests',async()=> (await pool.query(`SELECT id,code,revision,source,data->'workOrder' AS "workOrder",data->>'title' title,jsonb_array_length(data->'items') AS "itemCount",updated_at AS "updatedAt" FROM local_hpi.purchase_requests ORDER BY updated_at DESC,id`)).rows);
 app.get('/api/local/purchase-requests/:id',{schema:{params}},async req=>{const row=(await pool.query('SELECT '+fields+' FROM local_hpi.purchase_requests WHERE id=$1',[(req.params as any).id])).rows[0];if(!row)reject('Requerimiento no encontrado',404);return row;});
 app.get('/api/local/purchase-requests/:id/versions',{schema:{params}},async req=>{const id=(req.params as any).id;if(!(await pool.query('SELECT id FROM local_hpi.purchase_requests WHERE id=$1',[id])).rowCount)reject('Requerimiento no encontrado',404);return (await pool.query('SELECT revision,data,sha256,saved_at AS "savedAt" FROM local_hpi.purchase_request_versions WHERE id=$1 ORDER BY revision DESC LIMIT 30',[id])).rows;});
 app.put('/api/local/purchase-requests/:id/work-order',{schema:{params,body:{type:'object',additionalProperties:false,required:['expectedRevision','workOrderId','workOrderRevision'],properties:{expectedRevision:{type:'integer',minimum:1},workOrderId:{anyOf:[uuid,{type:'null'}]},workOrderRevision:{anyOf:[{type:'integer',minimum:1},{type:'null'}]}}}}},async req=>{
  const id=(req.params as any).id,b=req.body as any;
  if((b.workOrderId===null)!==(b.workOrderRevision===null))reject('Selecciona OT y revisión, o Sin especificar');
  return transaction(async c=>{
   const current=(await c.query('SELECT '+fields+' FROM local_hpi.purchase_requests WHERE id=$1 FOR UPDATE',[id])).rows[0];
   if(!current)reject('Requerimiento no encontrado',404);
   if(current.revision!==b.expectedRevision)reject('El requerimiento cambió. Actualiza antes de enlazar la OT.',409);
   let link=null;
   if(b.workOrderId){
    const order=(await c.query('SELECT id,revision,code,name,header,customer_id FROM local_hpi.work_orders WHERE id=$1 FOR SHARE',[b.workOrderId])).rows[0];
    if(!order)reject('OT no encontrada',404);
    if(order.revision!==b.workOrderRevision)reject('La OT cambió. Actualiza la búsqueda.',409);
    if(current.source.kind==='informe'&&current.source.ot?.trim()&&current.source.ot.trim()!==order.code)reject('La OT no coincide con el informe de origen.',409);
    link={id:order.id,revision:order.revision,code:order.code,name:order.name,cliente:order.header.cliente||'',customerId:order.customer_id};
   }
   if(!link&&!current.data.workOrder)return current;
   const data={...current.data,workOrder:link},hash=snapshotHash(data);
   if(hash===current.sha256)return current;
   const row=(await c.query(`UPDATE local_hpi.purchase_requests SET data=$2,sha256=$3,revision=revision+1,updated_at=now() WHERE id=$1 RETURNING ${fields}`,[id,data,hash])).rows[0];
   await c.query('INSERT INTO local_hpi.purchase_request_versions(id,revision,data,sha256) VALUES($1,$2,$3,$4)',[id,row.revision,data,hash]);
   return row;
  });
 });
 app.post('/api/local/purchase-requests',{schema:{body:{type:'object',additionalProperties:false,required:['draftKey','reportId','reportRevision'],properties:{draftKey:uuid,reportId:{anyOf:[{type:'string',minLength:1,maxLength:100},{type:'null'}]},reportRevision:{anyOf:[{type:'integer',minimum:1},{type:'null'}]},manual:{type:'object',additionalProperties:false,required:['ot','cliente','title'],properties:{ot:str(100),cliente:str(),title:{type:'string',minLength:1,maxLength:300}}}}}}},async(req,reply)=>{
  const b=req.body as any;if(Boolean(b.reportId)!==Boolean(b.reportRevision)||b.reportId&&b.manual||!b.reportId&&!b.manual)reject('Selecciona informe y versión, o un origen manual');const creationHash=snapshotHash(b);
  const result=await transaction(async c=>{
   await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['purchase-draft:'+b.draftKey]);const previous=(await c.query('SELECT '+fields+',creation_sha256 FROM local_hpi.purchase_requests WHERE draft_key=$1',[b.draftKey])).rows[0];if(previous){if(previous.creation_sha256!==creationHash)reject('Este borrador ya se creó con otro origen',409);delete previous.creation_sha256;return {created:false,row:previous};}
   let source:any,items:any[]=[],title:string;
   if(b.reportId){await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['saved-evaluation:'+b.reportId]);const report=(await c.query('SELECT revision,content,sha256 FROM local_hpi.saved_evaluations WHERE id=$1 AND deleted_at IS NULL FOR SHARE',[b.reportId])).rows[0];if(!report)reject('Informe guardado no encontrado',404);if(report.revision!==b.reportRevision)reject('El informe tiene otra versión. Actualiza el listado.',409);const content=report.content;source={kind:'informe',reportId:b.reportId,revision:report.revision,sha256:report.sha256,ot:content.ot,cliente:content.cliente};if(content.repuestos.length>200)reject('El informe tiene más de 200 filas; prepara requerimientos separados');items=content.repuestos.map((spare:any,index:number)=>{for(const key of ['np','descripcion','cantidad'])if(typeof spare[key]!=='string')reject('Revisa los datos de repuestos del informe');const origin={rowIndex:index,np:spare.np,description:spare.descripcion,quantity:spare.cantidad};if(spare.np.length>150||spare.descripcion.length>1000||spare.cantidad.length>100)reject('Una fila del informe supera el tamaño permitido');return {id:randomUUID(),np:spare.np,description:spare.descripcion,quantity:spare.cantidad,unit:'',preference:'sin_definir',origin};});title=('Repuestos · '+(content.descripcion||'OT '+content.ot)).slice(0,300);
   }else{if(!b.manual.title.trim())reject('Escribe un título');source={kind:'manual',reportId:null,revision:null,sha256:null,ot:b.manual.ot,cliente:b.manual.cliente};title=b.manual.title;}
   const id=randomUUID(),data={title,notes:'',items},hash=snapshotHash(data);const row=(await c.query(`INSERT INTO local_hpi.purchase_requests(id,draft_key,creation_sha256,source_report_id,source_revision,source,data,sha256) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING ${fields}`,[id,b.draftKey,creationHash,b.reportId,b.reportRevision,source,data,hash])).rows[0];await c.query('INSERT INTO local_hpi.purchase_request_versions(id,revision,data,sha256) VALUES($1,1,$2,$3)',[id,data,hash]);return {created:true,row};
  });return reply.code(result.created?201:200).send(result.row);
 });
 app.put('/api/local/purchase-requests/:id',{schema:{params,body:{type:'object',additionalProperties:false,required:['expectedRevision','data'],properties:{expectedRevision:{type:'integer',minimum:1},data:dataSchema}}}},async req=>{
  const id=(req.params as any).id,b=req.body as any;if(!b.data.title.trim())reject('Escribe un título');if(new Set(b.data.items.map((line:any)=>line.id)).size!==b.data.items.length)reject('Cada fila debe tener una identidad distinta');
  return transaction(async c=>{const current=(await c.query('SELECT '+fields+' FROM local_hpi.purchase_requests WHERE id=$1 FOR UPDATE',[id])).rows[0];if(!current)reject('Requerimiento no encontrado',404);if(current.revision!==b.expectedRevision)reject('Otra edición cambió el requerimiento. Vuelve a abrirlo.',409);const data={...('workOrder' in current.data?{workOrder:current.data.workOrder}:{}),title:b.data.title,notes:b.data.notes,items:b.data.items.map((line:any)=>({id:line.id,np:line.np,description:line.description,quantity:line.quantity,unit:line.unit,preference:line.preference,origin:current.data.items.find((old:any)=>old.id===line.id)?.origin||null}))},hash=snapshotHash(data);if(hash===current.sha256)return current;const row=(await c.query(`UPDATE local_hpi.purchase_requests SET data=$2,sha256=$3,revision=revision+1,updated_at=now() WHERE id=$1 RETURNING ${fields}`,[id,data,hash])).rows[0];await c.query('INSERT INTO local_hpi.purchase_request_versions(id,revision,data,sha256) VALUES($1,$2,$3,$4)',[id,row.revision,data,hash]);return row;});
 });
}
