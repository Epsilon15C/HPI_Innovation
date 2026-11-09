import type {FastifyInstance} from 'fastify';
import {transaction} from './store.js';
const reject=(message:string,statusCode=400):never=>{throw Object.assign(new Error(message),{statusCode});};
const optionalId={type:['string','null'],pattern:'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'};
export function registerQuotations(app:FastifyInstance){
 app.post('/api/local/quotation-numbers',{schema:{body:{type:'object',additionalProperties:false,required:['reportKey'],properties:{reportKey:{type:'string',minLength:1,maxLength:100},workOrderId:optionalId,customerId:optionalId,contactId:optionalId}}}},async req=>{
 const b=req.body as any,reportKey=b.reportKey.trim();if(!reportKey)reject('Falta identidad del borrador');
 return transaction(async c=>{
  await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['quotation:'+reportKey]);
  let contact=null;
  if(b.customerId){const customer=(await c.query('SELECT data FROM local_hpi.customers WHERE id=$1',[b.customerId])).rows[0];if(!customer)reject('Cliente no encontrado');if(b.contactId){contact=customer.data.contacts.find((x:any)=>x.id===b.contactId);if(!contact)reject('El contacto no pertenece al cliente');}}
  else if(b.contactId)reject('Selecciona el cliente del contacto');
  if(b.workOrderId){const ot=(await c.query('SELECT customer_id FROM local_hpi.work_orders WHERE id=$1',[b.workOrderId])).rows[0];if(!ot)reject('OT no encontrada');if(ot.customer_id&&b.customerId&&ot.customer_id!==b.customerId)reject('La OT está vinculada a otro cliente');}
  const linked=['workOrderId','customerId','contactId'].some(key=>key in b);
  const reportState=(await c.query('SELECT editing_status,deleted_at FROM local_hpi.saved_evaluations WHERE id=$1',[reportKey])).rows[0];
  if(reportState?.deleted_at)reject('El informe fue eliminado y ya no está disponible.',404);
  const closed=reportState?.editing_status==='finalizado';
  let row=(await c.query('SELECT number,work_order_id,customer_id,contact_snapshot FROM local_hpi.quotation_numbers WHERE report_key=$1',[reportKey])).rows[0];
  if(closed&&(!row||linked&&(row.work_order_id!==(b.workOrderId||null)||row.customer_id!==(b.customerId||null)||(row.contact_snapshot?.id||null)!==(b.contactId||null))))reject('El informe está finalizado. Usa Volver a editar.',423);
  if(!row)row=(await c.query('INSERT INTO local_hpi.quotation_numbers(report_key) VALUES($1) RETURNING number,work_order_id,customer_id,contact_snapshot',[reportKey])).rows[0];
  const changedLink=row.work_order_id!==(b.workOrderId||null)||row.customer_id!==(b.customerId||null)||(row.contact_snapshot?.id||null)!==(b.contactId||null);
  if(linked&&!closed&&changedLink)row=(await c.query('UPDATE local_hpi.quotation_numbers SET work_order_id=$2,customer_id=$3,contact_snapshot=$4 WHERE report_key=$1 RETURNING number,work_order_id,customer_id,contact_snapshot',[reportKey,b.workOrderId||null,b.customerId||null,contact])).rows[0];
  return {reportKey,number:String(row.number),label:'COT-'+String(row.number).padStart(6,'0'),status:'reservado_local',workOrderId:row.work_order_id,customerId:row.customer_id,contactSnapshot:row.contact_snapshot};
 });});
}
