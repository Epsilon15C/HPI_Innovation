import type {FastifyInstance,FastifyReply,FastifyRequest} from 'fastify';
import {pool} from './store.js';
import {runTextGuardBenchmark} from './text-guard-benchmark.js';
import {guardCases,guardDatasetVersion} from './text-guard-cases.js';
import {textGuardPolicy} from './text-safety.js';
const base='/api/local/rag/admin/decision-evaluations/guard-evaluations';
const uuid={type:'string',pattern:'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'};
export function registerTextGuardEvaluations(app:FastifyInstance,admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>){
 const read=async(id:string)=>(await pool.query('SELECT id,created_at AS "createdAt",created_by AS "createdBy",data FROM local_hpi.text_guard_evaluations WHERE id=$1',[id])).rows[0];
 const response=(row:any)=>({id:row.id,createdAt:row.createdAt,createdBy:row.createdBy,...row.data});
 app.get(base+'/status',{preHandler:admin},async()=>({datasetVersion:guardDatasetVersion,cases:guardCases.length,policy:textGuardPolicy,externalCalls:false}));
 app.get(base,{preHandler:admin},async()=>(await pool.query('SELECT id,created_at AS "createdAt",data->\'dataset\'->>\'version\' AS "datasetVersion",data->\'summary\' AS summary FROM local_hpi.text_guard_evaluations ORDER BY created_at DESC,id LIMIT 20')).rows);
 app.get(base+'/:id',{preHandler:admin,schema:{params:{type:'object',additionalProperties:false,required:['id'],properties:{id:uuid}}}},async(req,reply)=>{const row=await read((req.params as {id:string}).id);return row?response(row):reply.code(404).send({error:'Ensayo no encontrado'});});
 app.post(base,{preHandler:admin,preValidation:async req=>{if(req.body&&typeof req.body==='object'&&Object.keys(req.body).some(key=>key!=='requestId'))throw Object.assign(Error('El ensayo sólo admite su identificador de solicitud.'),{statusCode:400});},schema:{body:{type:'object',additionalProperties:false,required:['requestId'],properties:{requestId:uuid}}}},async req=>{
  const id=(req.body as {requestId:string}).requestId,existing=await read(id);if(existing)return response(existing);
  const data=runTextGuardBenchmark();await pool.query('INSERT INTO local_hpi.text_guard_evaluations(id,created_by,data) VALUES($1,$2,$3) ON CONFLICT(id) DO NOTHING',[id,(req as any).workerName||null,data]);
  return response(await read(id));
 });
}
