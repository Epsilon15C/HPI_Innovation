import type {FastifyInstance} from 'fastify';
import {createHash} from 'node:crypto';
import {pool,transaction} from './store.js';

const reject=(message:string,statusCode=400):never=>{throw Object.assign(new Error(message),{statusCode});};
const keySchema={type:'object',required:['key'],additionalProperties:false,properties:{key:{type:'string',minLength:1,maxLength:100}}};
const fileParams={type:'object',required:['id'],additionalProperties:false,properties:{id:{type:'string',pattern:'^[0-9a-f-]{36}$'}}};
const metadata='id,code,report_id AS "reportId",revision,format,filename,sha256,size,created_at AS "createdAt"';
const slug=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,50)||'pendiente';
export function registerReportFiles(app:FastifyInstance){
 app.get('/api/local/saved-evaluations/:key/files',{schema:{params:keySchema}},async req=>{
  const key=(req.params as any).key;if(!(await pool.query('SELECT 1 FROM local_hpi.saved_evaluations WHERE id=$1',[key])).rowCount)reject('Informe guardado no encontrado',404);
  return (await pool.query(`SELECT ${metadata} FROM local_hpi.report_files WHERE report_id=$1 ORDER BY created_at DESC,id`,[key])).rows;
 });
 app.post('/api/local/saved-evaluations/:key/files',{bodyLimit:43*1024*1024,schema:{params:keySchema,body:{type:'object',additionalProperties:false,required:['expectedRevision','format','base64'],properties:{expectedRevision:{type:'integer',minimum:1},format:{enum:['docx','pdf']},base64:{type:'string',minLength:4,maxLength:41943040}}}}},async req=>{
  const key=(req.params as any).key,b=req.body as {expectedRevision:number;format:'docx'|'pdf';base64:string};
  if(!/^[a-zA-Z0-9+/]+={0,2}$/.test(b.base64))reject('Archivo inválido');const bytes=Buffer.from(b.base64,'base64');
  if(!bytes.length||bytes.length>30*1024*1024||bytes.toString('base64')!==b.base64)reject('Archivo inválido o mayor de 30 MiB');
  if(b.format==='pdf'&&bytes.subarray(0,5).toString()!=='%PDF-'||b.format==='docx'&&!bytes.subarray(0,4).equals(Buffer.from([80,75,3,4])))reject('El archivo no coincide con el formato indicado');
  const sha256=createHash('sha256').update(bytes).digest('hex');
  return transaction(async c=>{
   await c.query('SELECT pg_advisory_xact_lock(hashtextextended($1,0))',['saved-evaluation:'+key]);
   const report=(await c.query('SELECT revision,document_code,content FROM local_hpi.saved_evaluations WHERE id=$1 FOR SHARE',[key])).rows[0];if(!report)reject('Informe no encontrado',404);if(report.revision!==b.expectedRevision)reject('El informe cambió. Abre la versión guardada antes de archivar.',409);
   const previous=(await c.query(`SELECT ${metadata} FROM local_hpi.report_files WHERE report_id=$1 AND revision=$2 AND format=$3 AND sha256=$4`,[key,b.expectedRevision,b.format,sha256])).rows[0];if(previous)return previous;
   const number=String((await c.query("SELECT nextval(pg_get_serial_sequence('local_hpi.report_files','number')) AS number")).rows[0].number),code='ARC-'+number.padStart(6,'0');
   const filename=`HPI_${report.document_code}_OT-${slug(report.content.ot)}_${slug(report.content.ev)}_V${String(b.expectedRevision).padStart(4,'0')}_${code}.${b.format}`;
   return (await c.query(`INSERT INTO local_hpi.report_files(number,report_id,revision,format,filename,sha256,size,bytes) OVERRIDING SYSTEM VALUE VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING ${metadata}`,[number,key,b.expectedRevision,b.format,filename,sha256,bytes.length,bytes])).rows[0];
  });
 });
 app.get('/api/local/files/:id',{schema:{params:fileParams}},async(req,reply)=>{
  const file=(await pool.query('SELECT filename,format,sha256,bytes FROM local_hpi.report_files WHERE id=$1',[(req.params as any).id])).rows[0];if(!file)reject('Archivo no encontrado',404);
  return reply.header('X-Content-Type-Options','nosniff').header('ETag','"'+file.sha256+'"').header('Content-Disposition',`attachment; filename="${file.filename}"`).type(file.format==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document').send(file.bytes);
 });
}
