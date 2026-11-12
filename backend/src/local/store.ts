import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { validateContent } from './domain.js';
import {workOrderFromSource} from './work-order-source.js';
import {dirname,join} from 'node:path';
import {catalogFromOrders} from './catalog.js';
export const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:10});
export async function transaction<T>(fn:(c:pg.PoolClient)=>Promise<T>):Promise<T>{const c=await pool.connect();try{await c.query('BEGIN');const r=await fn(c);await c.query('COMMIT');return r;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
export async function migrate(){for(const file of ['100_local.sql','110_learning.sql','120_rag.sql','130_purchase_requests.sql','140_suppliers_offers.sql','150_client_delivery.sql','160_client_portal.sql','170_work_classification.sql','180_rag_context.sql','190_work_classification_targets.sql','200_decision_evaluations.sql','210_decision_datasets.sql','220_rag_proposals.sql','230_text_guard_evaluations.sql','240_rag_context_reviews.sql','250_retrieval_datasets.sql','260_rag_retrieval_indexes.sql','270_rag_piece_scope.sql','280_rag_work_intent.sql','290_rag_region_scope.sql','300_saved_evaluation_delete.sql','310_drop_rag.sql','320_drop_equipment.sql','330_component_catalog.sql','340_machine_catalog.sql'])await pool.query(await readFile(new URL('../../sql/'+file,import.meta.url),'utf8'));}
export async function seed(path:string){
  const data=JSON.parse(await readFile(path,'utf8'));if(data.schemaVersion!==1||!Array.isArray(data.sources)||!Array.isArray(data.corpus))throw new Error('Seed inválido');
  let verified:any=null;
  try{verified=JSON.parse(await readFile(join(dirname(path),'original-preview/manifest.json'),'utf8'));}catch(error:any){if(error.code!=='ENOENT')throw error;}
  await transaction(async c=>{
    for(const s of data.sources){
      validateContent(s.report.content);
      const verifiedHeader=verified?.sourceSha256===s.sha256&&verified?.content?.ot===s.report.ot?verified.content:undefined;
      const ot=workOrderFromSource(s,verifiedHeader);
      await c.query(`INSERT INTO local_hpi.work_orders AS w(code,name,name_generated,origin,header,source_ids,header_sources) VALUES($1,$2,$3,'informes_historicos',$4,$5,$6)
        ON CONFLICT(code) DO UPDATE SET header=EXCLUDED.header || COALESCE((SELECT jsonb_object_agg(key,value) FROM jsonb_each(w.header) WHERE (value<>'""'::jsonb AND value<>'null'::jsonb) OR w.header_sources->key->>'origin'='manual_local'),'{}'::jsonb),header_sources=EXCLUDED.header_sources || w.header_sources`,[ot.code,ot.name,ot.nameGenerated,ot.header,[s.id],ot.references]);
      const inserted=await c.query('INSERT INTO local_hpi.sources(id,sha256,filename,metadata) VALUES($1,$2,$3,$4) ON CONFLICT(sha256) DO NOTHING RETURNING id',[s.id,s.sha256,s.filename,s.metadata]);
      if(!inserted.rowCount)continue;
      for(const p of s.pages)await c.query('INSERT INTO local_hpi.source_pages VALUES($1,$2,$3)',[s.id,p.page,p.text]);
      for(const e of s.evidence)await c.query('INSERT INTO local_hpi.evidence(id,source_id,page,sha256,path,mime,width,height,classification) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[e.id,s.id,e.page,e.sha256,e.path,e.mime,e.width,e.height,e.classification]);
      await c.query('INSERT INTO local_hpi.reports(id,source_id,ot,content) VALUES($1,$2,$3,$4)',[s.report.id,s.id,s.report.ot,s.report.content]);
      for(const e of s.evidence)await c.query('INSERT INTO local_hpi.report_evidence VALUES($1,$2)',[s.report.id,e.id]);
    }
    const dictionary=catalogFromOrders((await c.query('SELECT code,header,header_sources FROM local_hpi.work_orders ORDER BY code')).rows);
    for(const entry of dictionary)await c.query(`INSERT INTO local_hpi.field_dictionary AS d(kind,value,normalized,brand,brand_key,occurrences,source_ots,origin) VALUES($1,$2,$3,$4,$5,$6,$7,'informes') ON CONFLICT(kind,normalized,brand_key) DO UPDATE SET occurrences=EXCLUDED.occurrences,source_ots=EXCLUDED.source_ots`,[entry.kind,entry.value,entry.normalized,entry.brand,entry.brandKey,entry.occurrences,entry.sourceOts]);
    for(const chunk of data.corpus)await c.query('INSERT INTO local_hpi.corpus_chunks VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO NOTHING',[chunk.id,chunk.source_id,chunk.page,chunk.category,chunk.payload]);
  });
}
