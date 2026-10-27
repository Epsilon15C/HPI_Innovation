import type {FastifyInstance} from 'fastify';
import {pool,transaction} from './store.js';
import {cleanCatalog,normalizeCatalog,usableCatalog} from './catalog.js';

export const customFieldsSchema={type:'array',maxItems:20,items:{type:'object',additionalProperties:false,required:['label','value'],properties:{label:{type:'string',minLength:1,maxLength:80},value:{type:'string',maxLength:1000}}}};
const reject=(message:string,statusCode=400):never=>{throw Object.assign(new Error(message),{statusCode});};
export function validateCustomFields(data:any){
 if(!data.customFields)return;
 const labels=new Set<string>();
 for(const field of data.customFields){field.label=field.label.trim();const key=normalizeCatalog(field.label);if(!key||labels.has(key))reject('Cada campo adicional necesita una etiqueta diferente');labels.add(key);}
}
const uuid='^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
const params={type:'object',required:['id'],additionalProperties:false,properties:{id:{type:'string',pattern:uuid}}};
const str=(maxLength=300)=>({type:'string',maxLength});
const equipment={type:'object',additionalProperties:false,required:['kind','name'],properties:{kind:{enum:['maquina','componente']},name:{type:'string',minLength:1,maxLength:300},customerId:{type:['string','null'],pattern:uuid},brand:str(),model:str(),serial:str(),partNumber:str(),application:str(500),customerTag:str(),notes:str(4000),sourceOt:str(100),customFields:customFieldsSchema}};
const columns='id,code,revision,data,updated_at AS "updatedAt"';
export function registerManagement(app:FastifyInstance){
 app.get('/api/local/equipment',async()=> (await pool.query(`SELECT ${columns} FROM local_hpi.equipment ORDER BY data->>'name',id`)).rows);
 app.put('/api/local/equipment/:id',{schema:{params,body:{type:'object',additionalProperties:false,required:['expectedRevision','data'],properties:{expectedRevision:{type:'integer',minimum:0},data:equipment}}}},async req=>{
  const {id}=req.params as {id:string},b=req.body as any,d=b.data;d.name=d.name.trim();if(!d.name)reject('Falta nombre del equipo');validateCustomFields(d);
  return transaction(async c=>{
   await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['equipment:'+id]);
   if(d.customerId&&!(await c.query('SELECT 1 FROM local_hpi.customers WHERE id=$1',[d.customerId])).rowCount)reject('Cliente no encontrado');
   if(d.sourceOt&&!(await c.query('SELECT 1 FROM local_hpi.work_orders WHERE code=$1',[d.sourceOt])).rowCount)reject('OT de procedencia no encontrada');
   const old=(await c.query('SELECT revision FROM local_hpi.equipment WHERE id=$1 FOR UPDATE',[id])).rows[0];if((old?.revision||0)!==b.expectedRevision)reject('El equipo cambió. Actualiza el listado antes de guardar.',409);
   return (await c.query(`INSERT INTO local_hpi.equipment(id,data,customer_id) VALUES($1,$2,$3) ON CONFLICT(id) DO UPDATE SET data=EXCLUDED.data,customer_id=EXCLUDED.customer_id,revision=equipment.revision+1,updated_at=now() RETURNING ${columns}`,[id,d,d.customerId||null])).rows[0];
  });
 });
 app.put('/api/local/catalog/:id',{schema:{params,body:{type:'object',additionalProperties:false,required:['expectedRevision','value','brand'],properties:{expectedRevision:{type:'integer',minimum:1},value:{type:'string',minLength:1,maxLength:250},brand:str(250)}}}},async req=>{
  const {id}=req.params as {id:string},b=req.body as any,value=cleanCatalog(b.value);if(!usableCatalog(value))reject('Introduce un valor válido');
  try{return await transaction(async c=>{const old=(await c.query('SELECT kind,revision FROM local_hpi.field_dictionary WHERE id=$1 FOR UPDATE',[id])).rows[0];if(!old)reject('Valor no encontrado',404);if(old.revision!==b.expectedRevision)reject('El valor cambió. Actualiza el diccionario.',409);const brand=old.kind.startsWith('modelo_')?cleanCatalog(b.brand):'';
   return (await c.query(`UPDATE local_hpi.field_dictionary SET value=$2,normalized=$3,brand=$4,brand_key=$5,revision=revision+1 WHERE id=$1 RETURNING id,kind,value,normalized,brand,brand_key AS "brandKey",revision,occurrences,source_ots AS "sourceOts",origin`,[id,value,normalizeCatalog(value),brand,normalizeCatalog(brand)])).rows[0];
  });}catch(e:any){if(e.code==='23505')reject('Ese valor ya existe en el diccionario',409);throw e;}
 });
}
