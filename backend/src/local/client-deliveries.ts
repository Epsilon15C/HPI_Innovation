import type {FastifyInstance,FastifyRequest} from 'fastify';import {randomBytes} from 'node:crypto';import {readFile} from 'node:fs/promises';import {resolve} from 'node:path';
import {pool,transaction} from './store.js';import {snapshotHash} from './domain.js';import {clientProjection} from './client-projection.js';import {readToken,sessionCookie,tokenHash,rejectAccess} from './worker-auth.js';
const uuid='^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$',tokenPattern='^[A-Za-z0-9_-]{43}$';
const meta='id,revision,client_name AS "clientName",created_at AS "createdAt",expires_at AS "expiresAt",revoked_at AS "revokedAt"';
const unavailable=()=>rejectAccess('El enlace no está disponible o ha vencido',404);
export function clientReportPackage(d:any,base:string){return {preview:false,report:d.projection,delivery:{id:d.id,revision:d.revision,clientName:d.client_name,createdAt:d.created_at,expiresAt:d.expires_at},pdfUrl:base+'/pdf',assetBase:base+'/assets/'};}
export function clientPdf(d:any,reply:any){return reply.header('Cache-Control','no-store').header('X-Content-Type-Options','nosniff').header('Content-Disposition','attachment; filename="'+d.filename.replace(/["\r\n]/g,'_')+'"').type('application/pdf').send(d.bytes);}
export async function clientAsset(dataRoot:string,name:string,reply:any){
 if(! /^(header|footer|cover|dimensions|diagram-camisa|diagram-vastago|diagram-tapa|diagram-piston)\.png$/.test(name)&&name!=='diagram-intermedio.jpeg')unavailable();
 try{return reply.header('Cache-Control','no-store').header('X-Content-Type-Options','nosniff').type(name.endsWith('.jpeg')?'image/jpeg':'image/png').send(await readFile(resolve(dataRoot,'original-preview',name)));}catch(error:any){if(error.code==='ENOENT')unavailable();throw error;}
}
export function registerClientDeliveries(app:FastifyInstance,options:{publicBaseUrl:string;dataRoot:string}){
 const secure=new URL(options.publicBaseUrl).protocol==='https:';
 async function delivery(req:FastifyRequest){const deliveryId=(req.params as any).deliveryId;if(!new RegExp(uuid).test(deliveryId||''))unavailable();const token=readToken(req,'hpi_client');if(!token)rejectAccess('Abre el enlace de tu informe');const row=(await pool.query(`SELECT d.*,f.bytes,f.filename,f.sha256 AS pdf_sha256 FROM local_hpi.access_sessions s JOIN local_hpi.client_deliveries d ON d.id=s.delivery_id JOIN local_hpi.report_files f ON f.id=d.pdf_id WHERE s.token_hash=$1 AND s.delivery_id=$2 AND s.role='client' AND s.expires_at>now() AND d.expires_at>now() AND d.revoked_at IS NULL`,[tokenHash(token),deliveryId])).rows[0];if(!row)unavailable();return row;}
 app.get('/api/local/saved-evaluations/:key/client-preview',async req=>{const row=(await pool.query('SELECT content,revision,document_code FROM local_hpi.saved_evaluations WHERE id=$1',[(req.params as any).key])).rows[0];if(!row)unavailable();return {preview:true,assetBase:'/api/local/client-assets/',report:clientProjection(row.content,{revision:row.revision,documentCode:row.document_code}),delivery:{revision:row.revision,clientName:row.content.cliente},pdfUrl:null};});
 app.get('/api/local/saved-evaluations/:key/deliveries',async req=>(await pool.query(`SELECT ${meta} FROM local_hpi.client_deliveries WHERE report_id=$1 ORDER BY created_at DESC`,[(req.params as any).key])).rows);
 app.post('/api/local/saved-evaluations/:key/deliveries',{schema:{body:{type:'object',additionalProperties:false,required:['expectedRevision','pdfId','token','requestKey','expiresDays'],properties:{expectedRevision:{type:'integer',minimum:1},pdfId:{type:'string',pattern:uuid},token:{type:'string',pattern:tokenPattern},requestKey:{type:'string',pattern:uuid},expiresDays:{enum:[7,30,90]}}}}},async(req,reply)=>{
  const key=(req.params as any).key,b=req.body as {expectedRevision:number;pdfId:string;token:string;requestKey:string;expiresDays:number},hash=tokenHash(b.token);
  const result=await transaction(async c=>{
   await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['delivery:'+b.requestKey]);
   const previous=(await c.query(`SELECT *,extract(epoch FROM expires_at-created_at)/86400 AS days FROM local_hpi.client_deliveries WHERE request_key=$1`,[b.requestKey])).rows[0];
   if(previous){if(previous.report_id!==key||previous.revision!==b.expectedRevision||previous.pdf_id!==b.pdfId||previous.token_hash!==hash||Number(previous.days)!==b.expiresDays)rejectAccess('La petición ya identifica otra entrega',409);return {id:previous.id,created:false};}
   await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['saved-evaluation:'+key]);
   const report=(await c.query('SELECT content,revision,document_code,editing_status FROM local_hpi.saved_evaluations WHERE id=$1 FOR SHARE',[key])).rows[0];if(!report)unavailable();if(report.revision!==b.expectedRevision||report.editing_status!=='finalizado')rejectAccess('Finaliza y abre la versión guardada antes de compartir',409);
   const pdf=(await c.query("SELECT id FROM local_hpi.report_files WHERE id=$1 AND report_id=$2 AND revision=$3 AND format='pdf'",[b.pdfId,key,b.expectedRevision])).rows[0];if(!pdf)rejectAccess('El PDF debe pertenecer a esta versión del informe',409);
   const projection=clientProjection(report.content,{documentCode:report.document_code,revision:report.revision});if(!String(projection.cliente||'').trim())rejectAccess('Completa el cliente antes de compartir',400);
   const row=(await c.query(`INSERT INTO local_hpi.client_deliveries(request_key,report_id,revision,pdf_id,projection,sha256,token_hash,client_name,issued_by,expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,now()+$10*interval '1 day') RETURNING id`,[b.requestKey,key,b.expectedRevision,b.pdfId,projection,snapshotHash(projection),hash,projection.cliente,(req as any).workerName||'local',b.expiresDays])).rows[0];return {id:row.id,created:true};
  });
  const row=(await pool.query(`SELECT ${meta} FROM local_hpi.client_deliveries WHERE id=$1`,[result.id])).rows[0];return reply.code(result.created?201:200).send({...row,clientBaseUrl:options.publicBaseUrl+'/cliente/'});
 });
 app.post('/api/local/deliveries/:id/revoke',{schema:{params:{type:'object',required:['id'],properties:{id:{type:'string',pattern:uuid}}}}},async req=>{const row=(await pool.query(`UPDATE local_hpi.client_deliveries SET revoked_at=coalesce(revoked_at,now()) WHERE id=$1 RETURNING ${meta}`,[(req.params as any).id])).rows[0];if(!row)unavailable();return row;});
 app.post('/api/client/session',{schema:{body:{type:'object',additionalProperties:false,required:['token'],properties:{token:{type:'string',pattern:tokenPattern}}}}},async(req,reply)=>{
  const d=(await pool.query('SELECT id,expires_at FROM local_hpi.client_deliveries WHERE token_hash=$1 AND expires_at>now() AND revoked_at IS NULL',[tokenHash((req.body as any).token)])).rows[0];if(!d)unavailable();
  const token=randomBytes(32).toString('base64url'),seconds=Math.max(1,Math.min(86400,(new Date(d.expires_at).getTime()-Date.now())/1000));await pool.query("INSERT INTO local_hpi.access_sessions(token_hash,role,delivery_id,expires_at) VALUES($1,'client',$2,now()+$3*interval '1 second')",[tokenHash(token),d.id,Math.floor(seconds)]);sessionCookie(reply,'hpi_client',token,seconds,secure,'/api/client/'+d.id+'/');return {available:true,deliveryId:d.id};
 });
 app.get('/api/client/:deliveryId/report',async(req,reply)=>{const d=await delivery(req);return reply.header('Cache-Control','no-store').header('Referrer-Policy','no-referrer').send(clientReportPackage(d,'/api/client/'+d.id));});
 app.get('/api/client/:deliveryId/pdf',async(req,reply)=>clientPdf(await delivery(req),reply));
 const asset=(name:string,reply:any)=>clientAsset(options.dataRoot,name,reply);
 app.get('/api/client/:deliveryId/assets/:name',async(req,reply)=>{await delivery(req);return asset((req.params as any).name,reply);});
 app.get('/api/local/client-assets/:name',async(req,reply)=>asset((req.params as any).name,reply));
}
