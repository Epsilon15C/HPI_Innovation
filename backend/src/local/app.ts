import {registerWorkClassification} from './work-classification.js';
import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { pool, transaction } from './store.js';
import { validateContent, renderReport, snapshotHash } from './domain.js';
import {catalogKinds,cleanCatalog,normalizeCatalog,usableCatalog} from './catalog.js';
import {registerSavedEvaluations} from './saved-evaluations.js';
import {registerOverview} from './overview.js';
import {buildTextLibrary} from './text-library.js';
import {registerCustomers} from './customers.js';
import {registerQuotations} from './quotations.js';
import {registerManagement} from './management.js';
import {registerReportFiles} from './report-files.js';
import {registerLearning} from './learning.js';
import {registerPurchaseRequests} from './purchase-requests.js';
import {registerSupplierOffers} from './supplier-offers.js';
import {registerRag,type RagOptions} from './rag.js';
import {registerInspectionCases} from './inspection-cases.js';
import {registerWorkerAuth,type WorkerAuth} from './worker-auth.js';
import {registerClientDeliveries} from './client-deliveries.js';
import {registerClientPortals} from './client-portals.js';
const catalogColumns='id,kind,value,normalized,brand,brand_key AS "brandKey",occurrences,source_ots AS "sourceOts",origin,revision';
const uuid='^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
const params={type:'object',required:['id'],properties:{id:{type:'string',pattern:uuid}}} as const;
const validRevision={type:'integer',minimum:1} as const;
function fail(message:string,statusCode=400):never{throw Object.assign(new Error(message),{statusCode});}
const dataRoot=resolve(process.env.DATA_DIR||'.local/data');
async function bytes(path:string){const full=resolve(dataRoot,path);if(!full.startsWith(dataRoot+sep))fail('Ruta inválida');return readFile(full);}
export function buildApp(options:{rag?:RagOptions;auth?:WorkerAuth}={}){
 const app=Fastify({logger:false,bodyLimit:5*1024*1024,trustProxy:true});
 if(options.auth)registerWorkerAuth(app,options.auth);
 registerClientDeliveries(app,{publicBaseUrl:options.auth?.publicBaseUrl||'http://127.0.0.1:5183',dataRoot});
 registerClientPortals(app,{publicBaseUrl:options.auth?.publicBaseUrl||'http://127.0.0.1:5183',dataRoot});
 registerSavedEvaluations(app);
 registerOverview(app);
 registerWorkClassification(app,options.rag?.embeddingClient);
 registerCustomers(app);
 registerQuotations(app);
 registerManagement(app);
 registerReportFiles(app);
 registerLearning(app);
 registerPurchaseRequests(app);
 registerSupplierOffers(app);
 registerRag(app,options.rag);
 registerInspectionCases(app,{root:resolve(dataRoot,'inspection-cases/v1')});
 app.get('/api/local/text-library',async()=>buildTextLibrary((await pool.query('SELECT id,source_id,page,payload FROM local_hpi.corpus_chunks ORDER BY source_id,page,id')).rows));
 app.register(multipart,{limits:{files:1,fileSize:15*1024*1024}});
 app.setErrorHandler((err:any,_req,reply)=>{const code=err.statusCode||500;reply.code(code).send({error:code>=500?'Fallo interno; no se confirmó la operación':err.message});if(code>=500)console.error(err);});
 app.get('/api/local/health',async()=>{await pool.query('SELECT 1');return {status:'ok',database:'connected',mode:'local',ai:'disabled'};});
 app.get('/api/local/catalog',async()=> (await pool.query('SELECT '+catalogColumns+' FROM local_hpi.field_dictionary ORDER BY occurrences DESC,value,brand,id')).rows);
 app.post('/api/local/catalog',{schema:{body:{type:'object',additionalProperties:false,required:['kind','value'],properties:{kind:{enum:catalogKinds},value:{type:'string',minLength:1,maxLength:250},brand:{type:'string',maxLength:250}}}}},async req=>{
   const b=req.body as {kind:string;value:string;brand?:string},value=cleanCatalog(b.value);if(!usableCatalog(value))fail('Introduce un valor válido');const rawBrand=b.kind.startsWith('modelo_')?cleanCatalog(b.brand||''):'',brand=usableCatalog(rawBrand)?rawBrand:'';
   return (await pool.query(`INSERT INTO local_hpi.field_dictionary AS d(kind,value,normalized,brand,brand_key,origin) VALUES($1,$2,$3,$4,$5,'manual') ON CONFLICT(kind,normalized,brand_key) DO UPDATE SET value=d.value RETURNING `+catalogColumns,[b.kind,value,normalizeCatalog(value),brand,normalizeCatalog(brand)])).rows[0];
 });
 app.get('/api/local/work-orders',async()=> (await pool.query('SELECT id,code,name,revision,bulletins,customer_id AS "customerId",name_generated AS "nameGenerated",origin,review_status AS "reviewStatus",header,source_ids AS "sourceIds",header_sources AS "headerSources" FROM local_hpi.work_orders ORDER BY code,name,id')).rows);
 app.get('/api/local/report-template/ot2321',async(_req,reply)=>{
   try{return reply.type('application/json').send(await bytes('original-preview/manifest.json'));}
   catch(error:any){if(error.code==='ENOENT')fail('Preparar primero los recursos privados del formato original',503);throw error;}
 });
 app.get('/api/local/report-template/ot2321/assets/:name',{schema:{params:{type:'object',required:['name'],properties:{name:{type:'string',pattern:'^((header|footer|cover|dimensions|signature-left|signature-right|arrival|diagram-camisa|diagram-vastago|diagram-tapa|diagram-piston|source-[1-6]|component-[0-3]-photo-[0-3])\\.png|diagram-intermedio\\.jpeg)$'}}}}},async(req,reply)=>{
   try{return reply.header('X-Content-Type-Options','nosniff').type((req.params as any).name.endsWith('.jpeg')?'image/jpeg':'image/png').send(await bytes('original-preview/'+(req.params as any).name));}
   catch(error:any){if(error.code==='ENOENT')fail('Recurso del formato no encontrado',404);throw error;}
 });
 app.get('/api/local/reports',async()=> (await pool.query(`SELECT r.id,r.ot,r.revision,r.status,r.content->>'title' title,r.content->'header'->>'cliente' client,s.filename FROM local_hpi.reports r LEFT JOIN local_hpi.sources s ON s.id=r.source_id ORDER BY r.ot,r.id`)).rows);
 app.post('/api/local/imports',{schema:{body:{type:'object',additionalProperties:false,required:['schemaVersion','sourceSystem','externalId','ot','content'],properties:{schemaVersion:{const:1},sourceSystem:{type:'string',minLength:1,maxLength:100},externalId:{type:'string',minLength:1,maxLength:250},ot:{type:'string',minLength:1,maxLength:100},content:{type:'object'}}}}},async(req,reply)=>{
   const b=req.body as any;let content;try{content=validateContent(b.content);}catch(e:any){fail(e.message);}
   if(!b.ot.trim()||!b.sourceSystem.trim()||!b.externalId.trim())fail('Identificadores vacíos');
   if(content!.header.ot&&content!.header.ot!==b.ot)fail('La OT del encabezado difiere de la entrada');
   if(content!.components.some(c=>c.photos.length))fail('Importa los datos primero y carga las imágenes desde el informe');
   const hash=snapshotHash(b);
   const result=await transaction(async c=>{
     await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',[b.sourceSystem+'|'+b.externalId]);
     const previous=(await c.query('SELECT report_id,payload_sha256 FROM local_hpi.imports WHERE source_system=$1 AND external_id=$2',[b.sourceSystem,b.externalId])).rows[0];
     if(previous){if(previous.payload_sha256!==hash)fail('La referencia externa ya existe con otros datos. Abrir y editar su revisión.',409);return {id:previous.report_id,created:false};}
     const id=randomUUID();content!.header={...content!.header,ot:b.ot,origen_datos:b.sourceSystem,referencia_externa:b.externalId,modo_entrada:'archivo local; ERP sin conexión verificada'};
     await c.query('INSERT INTO local_hpi.reports(id,ot,content) VALUES($1,$2,$3)',[id,b.ot,content]);
     await c.query('INSERT INTO local_hpi.imports(source_system,external_id,payload_sha256,report_id) VALUES($1,$2,$3,$4)',[b.sourceSystem,b.externalId,hash,id]);return {id,created:true};
   });return reply.code(result.created?201:200).send(result);
 });
 app.post('/api/local/reports',{schema:{body:{type:'object',required:['ot','content'],additionalProperties:false,properties:{ot:{type:'string',minLength:1,maxLength:100},content:{type:'object'}}}}},async(req,reply)=>{
   const b=req.body as any;let content;try{content=validateContent(b.content);}catch(e:any){fail(e.message);}
   const id=randomUUID();await pool.query('INSERT INTO local_hpi.reports(id,ot,content) VALUES($1,$2,$3)',[id,b.ot.trim()||fail('OT vacía'),content]);return reply.code(201).send({id,revision:1});
 });
 app.get('/api/local/reports/:id',{schema:{params}},async req=>{
   const {id}=req.params as any;const report=(await pool.query('SELECT * FROM local_hpi.reports WHERE id=$1',[id])).rows[0];if(!report)fail('Informe no encontrado',404);
   const source=report.source_id?(await pool.query('SELECT * FROM local_hpi.sources WHERE id=$1',[report.source_id])).rows[0]:null;
   const pages=(await pool.query('SELECT page,text FROM local_hpi.source_pages WHERE source_id=$1 ORDER BY page',[report.source_id])).rows;
   const evidence=(await pool.query('SELECT e.* FROM local_hpi.evidence e JOIN local_hpi.report_evidence re ON re.evidence_id=e.id WHERE re.report_id=$1 ORDER BY e.page,e.path',[id])).rows;
   const exports=(await pool.query('SELECT id,revision,status,sha256,created_at FROM local_hpi.exports WHERE report_id=$1 ORDER BY created_at DESC',[id])).rows;
   return {...report,source,pages,evidence,exports};
 });
 app.put('/api/local/reports/:id',{schema:{params,body:{type:'object',additionalProperties:false,required:['expectedRevision','content'],properties:{expectedRevision:validRevision,content:{type:'object'}}}}},async req=>{
   const {id}=req.params as any,b=req.body as any;let content;try{content=validateContent(b.content);}catch(e:any){fail(e.message);}
   return transaction(async c=>{
     const found=(await c.query('SELECT revision FROM local_hpi.reports WHERE id=$1 FOR UPDATE',[id])).rows[0];if(!found)fail('Informe no encontrado',404);if(found.revision!==b.expectedRevision)fail('Otra edición cambió el informe. Recarga antes de guardar.',409);
     const allowed=new Set((await c.query('SELECT evidence_id FROM local_hpi.report_evidence WHERE report_id=$1',[id])).rows.map(x=>x.evidence_id));
     if(content!.components.some(x=>x.photos.some(p=>!allowed.has(p.evidenceId))))fail('La imagen no pertenece a este informe');
     return (await c.query(`UPDATE local_hpi.reports SET content=$1,revision=revision+1,status='borrador',updated_at=now() WHERE id=$2 RETURNING id,revision,status`,[content,id])).rows[0];
   });
 });
 app.get('/api/local/evidence/:id',{schema:{params}},async(req,reply)=>{
   const e=(await pool.query('SELECT * FROM local_hpi.evidence WHERE id=$1',[(req.params as any).id])).rows[0];if(!e)fail('Imagen no encontrada',404);return reply.header('X-Content-Type-Options','nosniff').type(e.mime).send(await bytes(e.path));
 });
 app.get('/api/local/sources/:id/pdf',{schema:{params}},async(req,reply)=>{
   const s=(await pool.query('SELECT sha256 FROM local_hpi.sources WHERE id=$1',[(req.params as any).id])).rows[0];if(!s)fail('Documento no encontrado',404);return reply.header('X-Content-Type-Options','nosniff').type('application/pdf').send(await bytes(`originals/${s.sha256}.pdf`));
 });
 app.post('/api/local/reports/:id/images',{schema:{params}},async(req,reply)=>{
   const {id}=req.params as any;if(!(await pool.query('SELECT id FROM local_hpi.reports WHERE id=$1',[id])).rowCount)fail('Informe no encontrado',404);
   const part=await req.file();if(!part)fail('Falta imagen');const buffer=await part.toBuffer();
   const png=buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));const jpg=buffer.length>3&&buffer[0]===255&&buffer[1]===216&&buffer[2]===255;
   if(!png&&!jpg)fail('Sólo PNG o JPEG');
   const hash=createHash('sha256').update(buffer).digest('hex'),eid=randomUUID(),path=`uploads/${eid}.${png?'png':'jpg'}`,mime=png?'image/png':'image/jpeg';await mkdir(resolve(dataRoot,'uploads'),{recursive:true});await writeFile(resolve(dataRoot,path),buffer);
   await transaction(async c=>{await c.query('INSERT INTO local_hpi.evidence(id,sha256,path,mime) VALUES($1,$2,$3,$4)',[eid,hash,path,mime]);await c.query('INSERT INTO local_hpi.report_evidence VALUES($1,$2)',[id,eid]);});return reply.code(201).send({id:eid,sha256:hash,mime});
 });
 app.post('/api/local/reports/:id/exports',{schema:{params,body:{type:'object',required:['expectedRevision'],additionalProperties:false,properties:{expectedRevision:validRevision}}}},async(req,reply)=>{
   const {id}=req.params as any,b=req.body as any;
   const result=await transaction(async c=>{
     const r=(await c.query('SELECT * FROM local_hpi.reports WHERE id=$1 FOR UPDATE',[id])).rows[0];if(!r)fail('Informe no encontrado',404);if(r.revision!==b.expectedRevision)fail('Revisión obsoleta',409);
     const pages=(await c.query('SELECT page,text FROM local_hpi.source_pages WHERE source_id=$1 ORDER BY page',[r.source_id])).rows;
     const refs=new Set(r.content.components.flatMap((x:any)=>x.photos.map((p:any)=>p.evidenceId)));
     const evidence=(await c.query('SELECT e.* FROM local_hpi.evidence e JOIN local_hpi.report_evidence re ON re.evidence_id=e.id WHERE re.report_id=$1',[id])).rows;
     const images=[];for(const e of evidence)if(refs.has(e.id))images.push({id:e.id,dataUrl:`data:${e.mime};base64,${(await bytes(e.path)).toString('base64')}`});
     const snapshot={schemaVersion:1,reportId:id,ot:r.ot,revision:r.revision,status:'pendiente_aprobacion',content:r.content,sourceId:r.source_id,pages,evidence:evidence.filter(e=>refs.has(e.id)).map(e=>({id:e.id,sha256:e.sha256,sourcePage:e.page})),images};
     const logo='data:image/png;base64,'+(await readFile(resolve('brand/hpi-logo.png'))).toString('base64');
     const html=renderReport(r.content,images,r.revision,pages,logo),hash=snapshotHash(snapshot),exportId=randomUUID();
     await c.query(`INSERT INTO local_hpi.exports(id,report_id,revision,status,snapshot,sha256,html) VALUES($1,$2,$3,'pendiente_aprobacion',$4,$5,$6)`,[exportId,id,r.revision,snapshot,hash,html]);
     await c.query(`UPDATE local_hpi.reports SET status='pendiente_aprobacion' WHERE id=$1`,[id]);return {id:exportId,revision:r.revision,status:'pendiente_aprobacion',sha256:hash};
   });return reply.code(201).send(result);
 });
 app.get('/api/local/exports/:id/:format',{schema:{params:{type:'object',required:['id','format'],properties:{id:{type:'string',pattern:uuid},format:{enum:['json','html']}}}}},async(req,reply)=>{
   const {id,format}=req.params as any,e=(await pool.query('SELECT * FROM local_hpi.exports WHERE id=$1',[id])).rows[0];if(!e)fail('Exportación no encontrada',404);
   return reply.header('Content-Disposition',`attachment; filename="HPI-${id}.${format}"`).header('X-Content-Type-Options','nosniff').type(format==='html'?'text/html; charset=utf-8':'application/json').send(format==='html'?e.html:JSON.stringify({sha256:e.sha256,snapshot:e.snapshot},null,2));
 });
 app.get('/api/local/corpus',async()=>({schemaVersion:1,status:'pendiente_revision',chunks:(await pool.query('SELECT * FROM local_hpi.corpus_chunks ORDER BY source_id,page,id')).rows}));
 return app;
}
