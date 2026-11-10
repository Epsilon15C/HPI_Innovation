import type {FastifyInstance,FastifyReply,FastifyRequest} from 'fastify';
import {pool} from './store.js';
import {activePieceScope} from './rag-piece-scope-config.js';

// Inventory of declared provenance, not a technical assessment or a reparse of the PDF.
const inventory=`WITH counts AS (
 SELECT s.id,s.title,s.revision,s.enabled,count(c.id)::int AS texts,
 count(c.id) FILTER (WHERE c.kind IN ('comentario','recomendacion') AND btrim(c.component)<>'')::int AS assigned,
 count(c.id) FILTER (WHERE c.kind IN ('comentario','recomendacion') AND btrim(c.component)='')::int AS unassigned,
 count(c.id) FILTER (WHERE c.kind NOT IN ('comentario','recomendacion'))::int AS general,
 bool_and(coalesce(c.reference->>'componentScopePolicy'='historical-piece-header-v1',false) AND
  CASE WHEN jsonb_typeof(c.reference->'blocks')='array' THEN jsonb_array_length(c.reference->'blocks')>0 ELSE false END AND
  NOT EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(c.reference->'blocks')='array' THEN c.reference->'blocks' ELSE '[]'::jsonb END) b WHERE coalesce(b->'componentScope'->>'vocabularySha256' ~ '^[a-f0-9]{64}$',false)=false)) AS scoped,
 bool_and(NOT EXISTS (SELECT 1 FROM jsonb_array_elements(CASE WHEN jsonb_typeof(c.reference->'blocks')='array' THEN c.reference->'blocks' ELSE '[]'::jsonb END) b WHERE b->'componentScope'->>'vocabularySha256' IS DISTINCT FROM $1)) AS matching
 FROM local_hpi.rag_sources s LEFT JOIN local_hpi.rag_chunks c ON c.source_id=s.id AND c.source_version=s.content_sha256
 WHERE s.kind='corpus' GROUP BY s.id
), items AS (
 SELECT id,title,revision,enabled,assigned,unassigned,general,
 CASE WHEN texts=0 THEN 'empty' WHEN NOT scoped THEN 'legacy' WHEN NOT matching THEN 'vocabulary_changed' ELSE 'current' END AS status FROM counts
), filtered AS (
 SELECT * FROM items WHERE strpos(lower(title),lower($2))>0 AND
 ($3='all' OR $3='pending' AND status IN ('legacy','vocabulary_changed') OR status=$3)
)
SELECT jsonb_build_object(
 'summary',(SELECT jsonb_build_object('total',count(*),'current',count(*) FILTER (WHERE status='current'),'pending',count(*) FILTER (WHERE status IN ('legacy','vocabulary_changed')),'empty',count(*) FILTER (WHERE status='empty')) FROM items),
 'total',(SELECT count(*) FROM filtered),
 'items',(SELECT coalesce(jsonb_agg(to_jsonb(p) ORDER BY title,id),'[]'::jsonb) FROM (SELECT * FROM filtered ORDER BY title,id LIMIT $4 OFFSET $5) p),
 'limit',$4::int,'offset',$5::int) AS result`;

export function registerCorpusCoverage(app:FastifyInstance,admin:(req:FastifyRequest,reply:FastifyReply)=>Promise<unknown>){
 app.get('/api/local/rag/admin/corpus-coverage',{preHandler:admin,preValidation:async req=>{
  if(Object.keys(req.query as object).some(k=>!['q','status','limit','offset'].includes(k)))throw Object.assign(Error('Revisa los filtros de cobertura.'),{statusCode:400});
 },schema:{querystring:{type:'object',additionalProperties:false,properties:{q:{type:'string',maxLength:200,default:''},status:{enum:['all','pending','current','empty'],default:'all'},limit:{type:'integer',minimum:1,maximum:50,default:25},offset:{type:'integer',minimum:0,maximum:100000,default:0}}}}},async req=>{
  const c=await pool.connect();try{
   await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
   const profile=await activePieceScope(c),q=req.query as {q:string;status:string;limit:number;offset:number};
   const result=(await c.query(inventory,[profile.sha256,q.q.trim(),q.status,q.limit,q.offset])).rows[0].result;
   await c.query('COMMIT');return result;
  }catch(error){await c.query('ROLLBACK');throw error;}finally{c.release();}
 });
}
