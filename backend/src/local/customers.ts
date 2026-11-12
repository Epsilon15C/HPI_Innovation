import type {FastifyInstance} from 'fastify';
import {pool,transaction} from './store.js';
import {cleanCatalog,normalizeCatalog,usableCatalog} from './catalog.js';
import {customFieldsSchema,validateCustomFields} from './management.js';
const reject=(message:string,statusCode=400):never=>{throw Object.assign(new Error(message),{statusCode});};
const uuid='^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
const params={type:'object',required:['id'],additionalProperties:false,properties:{id:{type:'string',pattern:uuid}}};
const str=(maxLength=300)=>({type:'string',maxLength});
const fields='id,code,revision,data,updated_at AS "updatedAt"';
const contact={type:'object',additionalProperties:false,required:['id','name','email','phone'],properties:{id:{type:'string',pattern:uuid},name:str(),email:str(),phone:str(60)}};
const customer={type:'object',additionalProperties:false,required:['name','atencion','ruc','address','contacts'],properties:{name:{type:'string',minLength:1,maxLength:300},ruc:str(11),address:str(500),atencion:{type:'string',minLength:1,maxLength:300},contacts:{type:'array',maxItems:30,items:contact},notes:str(4000),customFields:customFieldsSchema}};
const bulletin={type:'object',additionalProperties:false,required:['number','date','component','planner','plannerDni','workGroup','mainWork','description','rework'],properties:{number:str(60),date:str(10),component:str(),planner:str(),plannerDni:str(8),workGroup:str(500),mainWork:str(500),description:str(4000),rework:str(500)}};
function validateBulletins(bulletins:any[]){
 for(const bulletin of bulletins){if(!bulletin.number.trim())reject('Falta número de boletín');if(bulletin.date&&(!/^\d{4}-\d{2}-\d{2}$/.test(bulletin.date)||Number.isNaN(Date.parse(bulletin.date+'T12:00:00Z'))||new Date(bulletin.date+'T12:00:00Z').toISOString().slice(0,10)!==bulletin.date))reject('Fecha del boletín inválida');if(bulletin.plannerDni&&!/^\d{8}$/.test(bulletin.plannerDni))reject('DNI planner: usa ocho dígitos o déjalo vacío');}
 if(new Set(bulletins.map((x:any)=>x.number.trim())).size!==bulletins.length)reject('Número de boletín repetido');
}
export function registerCustomers(app:FastifyInstance){
 app.get('/api/local/customers',async()=> (await pool.query(`SELECT ${fields} FROM local_hpi.customers ORDER BY data->>'name',id`)).rows);
 app.put('/api/local/customers/:id',{schema:{params,body:{type:'object',additionalProperties:false,required:['expectedRevision','data'],properties:{expectedRevision:{type:'integer',minimum:0},data:customer}}}},async req=>{
  const {id}=req.params as {id:string},b=req.body as any,d=b.data;
  d.name=cleanCatalog(d.name);if(!usableCatalog(d.name))reject('Introduce una razón social válida');d.ruc=(d.ruc||'').trim();if(d.ruc&&!/^\d{11}$/.test(d.ruc))reject('El RUC debe tener 11 dígitos');d.address=(d.address||'').trim();d.atencion=cleanCatalog(d.atencion||'');if(!usableCatalog(d.atencion))reject('Introduce un nombre válido para Atención Sr.');
  validateCustomFields(d);
  if(new Set(d.contacts.map((c:any)=>c.id)).size!==d.contacts.length)reject('Contacto duplicado');
  for(const c of d.contacts){c.name=c.name.trim();c.email=c.email.trim();c.phone=c.phone.trim();if(!c.name)reject('Falta nombre del contacto');if(c.email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email))reject('Revisa el correo del contacto');}
  const signature=[normalizeCatalog(d.name),normalizeCatalog(d.atencion)].join('|');
  try{return await transaction(async c=>{await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['customers-write']);const old=(await c.query('SELECT revision FROM local_hpi.customers WHERE id=$1 FOR UPDATE',[id])).rows[0];if((old?.revision||0)!==b.expectedRevision)reject('El cliente cambió. Actualiza antes de guardar.',409);const existing=(await c.query('SELECT id,data FROM local_hpi.customers WHERE id<>$1',[id])).rows;if(existing.some((row:any)=>[normalizeCatalog(row.data?.name||''),normalizeCatalog(row.data?.atencion||'')].join('|')===signature))reject('Ya existe un cliente con la misma razón social y Atención Sr.',409);return (await c.query(`INSERT INTO local_hpi.customers(id,revision,data) VALUES($1,1,$2) ON CONFLICT(id) DO UPDATE SET revision=customers.revision+1,data=EXCLUDED.data,updated_at=now() RETURNING ${fields}`,[id,d])).rows[0];});}catch(e:any){if(e.code==='23505')reject('Ese RUC ya está registrado. Selecciona el cliente existente.',409);throw e;}
 });
 app.post('/api/local/work-orders',{schema:{body:{type:'object',additionalProperties:false,required:['code','name','header'],properties:{code:{type:'string',minLength:1,maxLength:100},name:{type:'string',minLength:1,maxLength:300},customerId:{type:['string','null'],pattern:uuid},header:{type:'object',additionalProperties:str(500)},bulletins:{type:'array',maxItems:100,items:bulletin}}}}},async(req,reply)=>{
  const b=req.body as any;if(!b.code.trim()||!b.name.trim())reject('Falta código o nombre de OT');if(b.customerId&&!(await pool.query('SELECT 1 FROM local_hpi.customers WHERE id=$1',[b.customerId])).rowCount)reject('Cliente no encontrado');
  validateBulletins(b.bulletins||[]);
  try{const row=(await pool.query(`INSERT INTO local_hpi.work_orders(code,name,name_generated,origin,header,customer_id,bulletins) VALUES($1,$2,false,'manual_local',$3,$4,$5) RETURNING id,revision`,[b.code.trim(),b.name.trim(),b.header,b.customerId||null,JSON.stringify(b.bulletins||[])])).rows[0];return reply.code(201).send(row);}catch(e:any){if(e.code==='23505')reject('La OT ya existe. Selecciónala para editar sus detalles.',409);throw e;}
 });
 app.put('/api/local/work-orders/:id',{schema:{params,body:{type:'object',additionalProperties:false,required:['expectedRevision','name','customerId','bulletins'],properties:{expectedRevision:{type:'integer',minimum:1},name:{type:'string',minLength:1,maxLength:300},customerId:{type:['string','null'],pattern:uuid},bulletins:{type:'array',maxItems:100,items:bulletin},header:{type:'object',additionalProperties:str(500)}}}}},async req=>{
  const {id}=req.params as {id:string},b=req.body as any;if(!b.name.trim())reject('Falta nombre de OT');
  validateBulletins(b.bulletins);
  if(b.customerId&&!(await pool.query('SELECT 1 FROM local_hpi.customers WHERE id=$1',[b.customerId])).rowCount)reject('Cliente no encontrado');
  return transaction(async c=>{
   const old=(await c.query('SELECT revision,header,header_sources FROM local_hpi.work_orders WHERE id=$1 FOR UPDATE',[id])).rows[0];if(!old||old.revision!==b.expectedRevision)reject('La OT cambió o ya no existe. Actualiza antes de guardar.',409);
   const header={...old.header,...b.header},sources={...old.header_sources};for(const key of Object.keys(b.header||{}))if(old.header[key]!==b.header[key])sources[key]={origin:'manual_local',text:b.header[key]};
   return (await c.query(`UPDATE local_hpi.work_orders SET name=$3,name_generated=false,customer_id=$4,bulletins=$5,header=$6,header_sources=$7,revision=revision+1,updated_at=now() WHERE id=$1 AND revision=$2 RETURNING id,revision`,[id,b.expectedRevision,b.name.trim(),b.customerId,JSON.stringify(b.bulletins),header,sources])).rows[0];
  });
 });
}
