import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {buildApp} from '../src/local/app.js';
import {pool,transaction} from '../src/local/store.js';
import {storeSource,textHash,type ChunkInput} from '../src/local/rag-data.js';
import {activePieceScope} from '../src/local/rag-piece-scope-config.js';

export async function corpusCoverageChecks(t:any){await t.test('R163: cobertura paginada sólo de históricos, filtros previos y cero escrituras/modelos',async()=>{
 const prefix='Cobertura-'+randomUUID(),vocab=(await activePieceScope()).sha256;
 const proof=(hash=vocab)=>({componentScopePolicy:'historical-piece-header-v1',blocks:[{componentScope:{vocabularySha256:hash}}]});
 const chunk=(key:string,component='',reference:any={},kind:ChunkInput['kind']='recomendacion'):ChunkInput=>({key,kind,text:'Texto literal '+key,component,reference});
 const make=(title:string,chunks:ChunkInput[],kind:'corpus'|'manual'='corpus')=>transaction(c=>storeSource(c,{originKey:kind+':'+randomUUID(),title:prefix+' '+title,kind,sha256:textHash(randomUUID()),valid:true,chunks}));
 const a=await make('A anterior',[chunk('old')]),b=await make('B actual',[chunk('scoped','VÁSTAGO',proof()),chunk('unknown','',proof(),'comentario'),chunk('global','',proof(),'trabajo')]),c=await make('C vocabulario',[chunk('stale','CAMISA',proof('f'.repeat(64)))]),d=await make('D vacío',[]),e=await make('E incompleto',[chunk('partial','',{componentScopePolicy:'historical-piece-header-v1',blocks:null})]),g=await make('G camión 100%_ final',[chunk('literal','CAMISA',proof())]),h=await make('H sin huella',[chunk('missing','', {componentScopePolicy:'historical-piece-header-v1',blocks:[{componentScope:{}}]})]);await make('F manual',[chunk('excluded')],'manual');
 const fingerprint=async()=>{const result:any={};for(const row of (await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema='local_hpi' AND table_type='BASE TABLE' ORDER BY table_name")).rows){assert.match(row.table_name,/^[a-z_]+$/);result[row.table_name]=(await pool.query('SELECT md5(coalesce(string_agg(hash,\'\' ORDER BY hash),\'\')) digest,count(*) n FROM (SELECT md5(row_to_json(t)::text) hash FROM local_hpi.'+row.table_name+' t) x')).rows[0];}result.sequences=(await pool.query("SELECT * FROM pg_sequences WHERE schemaname='local_hpi' ORDER BY sequencename")).rows;return JSON.stringify(result);};
 let calls=0;const client:any={status:async()=>{calls++;throw Error('No modelo');},embed:async()=>{calls++;throw Error('No modelo');}},app=buildApp({rag:{adminKey:'coverage-test',embeddingClient:client}}),headers={authorization:'Bearer coverage-test'},path='/api/local/rag/admin/corpus-coverage',query='?q='+encodeURIComponent(prefix);
 try{
  assert.equal((await app.inject(path)).statusCode,401);const before=await fingerprint();
  const first=await app.inject({url:path+query+'&limit=2',headers});assert.equal(first.statusCode,200,first.body);const value=first.json();assert.equal(value.total,7);assert.equal(value.items.length,2);assert.deepEqual(value.items.map((i:any)=>i.id),[a.id,b.id]);assert.equal(value.summary.total,value.summary.current+value.summary.pending+value.summary.empty);assert.ok(value.summary.total>=7);assert.equal(value.items[0].status,'legacy');assert.equal(value.items[1].status,'current');assert.deepEqual([value.items[1].assigned,value.items[1].unassigned,value.items[1].general],[1,1,1]);assert.equal(JSON.stringify(value).includes('Texto literal'),false);assert.equal(JSON.stringify(value).includes('vocabularySha256'),false);
  const second=(await app.inject({url:path+query+'&limit=2&offset=2',headers})).json();assert.deepEqual(second.items.map((i:any)=>i.id),[c.id,d.id]);assert.equal(second.items[0].status,'vocabulary_changed');assert.equal(second.items[1].status,'empty');
  const pending=(await app.inject({url:path+query+'&status=pending&limit=2',headers})).json();assert.equal(pending.total,4);assert.deepEqual(pending.items.map((i:any)=>i.id),[a.id,c.id]);const last=(await app.inject({url:path+query+'&status=pending&limit=2&offset=2',headers})).json();assert.deepEqual(last.items.map((i:any)=>i.id),[e.id,h.id]);assert.equal(last.items[1].status,'legacy');
  assert.deepEqual((await app.inject({url:path+'?q='+encodeURIComponent('CAMIÓN 100%_')+'&status=current',headers})).json().items.map((i:any)=>i.id),[g.id]);
  assert.equal((await app.inject({url:path+query+'&offset=999',headers})).json().items.length,0);
  for(const suffix of ['&limit=0','&limit=51','&offset=-1','&offset=100001','&status=approved','&extra=1','&q=second'])assert.equal((await app.inject({url:path+query+suffix,headers})).statusCode,400,suffix);
  assert.equal(await fingerprint(),before);assert.equal(calls,0);
 }finally{await app.close();}
});}
