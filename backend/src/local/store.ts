import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { validateContent } from './domain.js';
export const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:10});
export async function transaction<T>(fn:(c:pg.PoolClient)=>Promise<T>):Promise<T>{const c=await pool.connect();try{await c.query('BEGIN');const r=await fn(c);await c.query('COMMIT');return r;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
export async function migrate(){await pool.query(await readFile(new URL('../../sql/100_local.sql',import.meta.url),'utf8'));}
export async function seed(path:string){
  const data=JSON.parse(await readFile(path,'utf8'));if(data.schemaVersion!==1||!Array.isArray(data.sources)||!Array.isArray(data.corpus))throw new Error('Seed inválido');
  await transaction(async c=>{
    for(const s of data.sources){
      validateContent(s.report.content);
      const inserted=await c.query('INSERT INTO local_hpi.sources(id,sha256,filename,metadata) VALUES($1,$2,$3,$4) ON CONFLICT(sha256) DO NOTHING RETURNING id',[s.id,s.sha256,s.filename,s.metadata]);
      if(!inserted.rowCount)continue;
      for(const p of s.pages)await c.query('INSERT INTO local_hpi.source_pages VALUES($1,$2,$3)',[s.id,p.page,p.text]);
      for(const e of s.evidence)await c.query('INSERT INTO local_hpi.evidence(id,source_id,page,sha256,path,mime,width,height,classification) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[e.id,s.id,e.page,e.sha256,e.path,e.mime,e.width,e.height,e.classification]);
      await c.query('INSERT INTO local_hpi.reports(id,source_id,ot,content) VALUES($1,$2,$3,$4)',[s.report.id,s.id,s.report.ot,s.report.content]);
      for(const e of s.evidence)await c.query('INSERT INTO local_hpi.report_evidence VALUES($1,$2)',[s.report.id,e.id]);
    }
    for(const chunk of data.corpus)await c.query('INSERT INTO local_hpi.corpus_chunks VALUES($1,$2,$3,$4,$5) ON CONFLICT(id) DO NOTHING',[chunk.id,chunk.source_id,chunk.page,chunk.category,chunk.payload]);
  });
}
