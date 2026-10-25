import {useEffect,useState} from 'react';
import {ragRequest} from '../services/rag';
type Coverage={summary:{total:number;current:number;pending:number;empty:number};total:number;limit:number;offset:number;items:{id:string;title:string;status:'legacy'|'vocabulary_changed'|'current'|'empty';assigned:number;unassigned:number;general:number;enabled:boolean}[]};
const labels={legacy:'Sin actualizar',vocabulary_changed:'Revisar vocabulario',current:'Actualizada',empty:'Sin textos'};
export function RagCorpusCoverage({token,revision,busy,onReview}:{token:string;revision:number;busy:boolean;onReview:(id:string)=>Promise<void>}){
 const [draft,setDraft]=useState(''),[query,setQuery]=useState({q:'',status:'pending',offset:0}),[data,setData]=useState<Coverage|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 useEffect(()=>{
  const controller=new AbortController();setLoading(true);setError('');
  void ragRequest<Coverage>('admin/corpus-coverage?'+new URLSearchParams({...query,offset:String(query.offset),limit:'25'}),token,undefined,undefined,controller.signal).then(value=>{
   if(controller.signal.aborted)return;
   if(query.offset&&query.offset>=value.total){setQuery(previous=>({...previous,offset:Math.max(0,Math.floor((value.total-1)/25)*25)}));return;}
   setData(value);setLoading(false);
  }).catch(e=>{if(!controller.signal.aborted){setError((e as Error).message);setLoading(false);}});
  return()=>controller.abort();
 },[token,query,revision,retry]);
 const apply=(next:Partial<typeof query>)=>{setLoading(true);setError('');setQuery(previous=>({...previous,...next}));};
 return <section className="rag-coverage" aria-label="Cobertura de piezas" aria-busy={loading}>
  {data&&<div className="rag-review-summary" aria-label="Resumen de cobertura"><span>{data.summary.total} informes</span><span>{data.summary.pending} pendientes</span><span>{data.summary.current} actualizados</span>{data.summary.empty>0&&<span>{data.summary.empty} sin textos</span>}</div>}
  <form className="rag-coverage-filters" onSubmit={e=>{e.preventDefault();apply({q:draft,offset:0});}}>
   <label className="field"><span>Nombre u OT</span><input value={draft} disabled={busy} maxLength={200} onChange={e=>setDraft(e.target.value)} placeholder="Buscar informe"/></label>
   <label className="field"><span>Mostrar</span><select aria-label="Mostrar" value={query.status} disabled={busy} onChange={e=>apply({status:e.target.value,offset:0})}><option value="pending">Pendientes</option><option value="all">Todos</option><option value="current">Actualizados</option><option value="empty">Sin textos</option></select></label>
   <button className="outline" disabled={busy||loading}>Buscar</button>
  </form>
  {loading&&<p role="status">Consultando cobertura…</p>}
  {error&&<p role="alert">{error} <button className="outline" onClick={()=>setRetry(v=>v+1)}>Reintentar</button></p>}
  {!loading&&!error&&data&&<>
   {!data.total&&<p>No hay informes con estos filtros.</p>}
   <div className="rag-results">{data.items.map(item=><article key={item.id} className="rag-result rag-coverage-row"><div><div className="rag-result-heading"><strong>{item.title}</strong><span className={item.status==='current'?'rag-enabled':'rag-pending'}>{labels[item.status]}</span></div><div className="rag-coverage-counts"><span>{item.assigned} con pieza</span><span>{item.unassigned} sin pieza</span><span>{item.general} generales</span></div></div><button className="outline" disabled={busy||item.status==='empty'} aria-label={'Revisar piezas de '+item.title} onClick={()=>void onReview(item.id)}>Revisar</button></article>)}</div>
   {data.total>0&&<nav className="rag-coverage-pages" aria-label="Páginas de cobertura"><button className="outline" disabled={busy||!data.offset} onClick={()=>apply({offset:Math.max(0,data.offset-data.limit)})}>Anterior</button><span aria-live="polite">{data.offset+1}–{Math.min(data.total,data.offset+data.limit)} de {data.total}</span><button className="outline" disabled={busy||data.offset+data.limit>=data.total} onClick={()=>apply({offset:data.offset+data.limit})}>Siguiente</button></nav>}
  </>}
 </section>;
}
