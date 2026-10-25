import {contextIntentNotice} from '../services/sectionContext';
import {useEffect,useRef,useState} from 'react';
import {ragRequest,type RagResult} from '../services/rag';
import {RagContextReview} from './RagContextReview';
import {sectionContextName} from '../services/sectionContext';
import {RagSearchReplay} from './RagSearchReplay';
type Index={items:{id:string;documentCode:string;ot:string;revision:number}[];hasMore:boolean};
type Report={id:string;documentCode:string;ot:string;revision:number;components:{id:string;component:string;observation:string;recommendation:string}[]};
type History={id:string;createdAt:string;component:string;section:string;evaluation:{documentCode:string;revision:number}};
type Answer={intent?:{status:string;actions:string[]};id:string;packageSha256:string;createdAt:string;evaluation:{documentCode:string;revision:number;ot:string};input:{reportId:string;componentId:string;component:string;observation:string;currentText:string;section:string;pieceScope?:{policy:string;version:string};conclusionBase?:{recommendation:string};workBase?:{recommendation:string};originExclusion?:{documents:unknown[];missingSourceIds:string[];unresolvedStoredSource:boolean}};package:{references:Omit<RagResult,'enabled'|'reviewNote'>[]};budget:{usedBytes:number;maxBytes:number};selection:{intent?:number;duplicates:number;scope:number;alreadyPresent:number;budget:number};retrieval?:{index?:{sha256:string;members:number};replay?:{queryPlan?:{policy:string};segments?:{tokens:number}[]}}};
const time=new Intl.DateTimeFormat('es-PE',{dateStyle:'short',timeStyle:'short',timeZone:'America/Lima'});
const sectionName=sectionContextName;
export function RagRetrievalTrials({token}:{token:string}){
 const [query,setQuery]=useState(''),[index,setIndex]=useState<Index>({items:[],hasMore:false}),[selected,setSelected]=useState(''),[report,setReport]=useState<Report|null>(null),[piece,setPiece]=useState(''),[section,setSection]=useState('recomendacion');
 const [history,setHistory]=useState<History[]>([]),[answer,setAnswer]=useState<Answer|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[listLoading,setListLoading]=useState(false);
 const listController=useRef<AbortController|null>(null),listGeneration=useRef(0);
 const controller=useRef<AbortController|null>(null),generation=useRef(0),mounted=useRef(true),resultRef=useRef<HTMLElement>(null);
 const invalidate=()=>{controller.current?.abort();generation.current++;setBusy(false);setAnswer(null);setError('');};
 async function findReports(){
  const abort=new AbortController();listController.current?.abort();listController.current=abort;const epoch=++listGeneration.current;setListLoading(true);setError('');
  try{const value=await ragRequest<Index>('admin/retrieval-reports?query='+encodeURIComponent(query),token,undefined,undefined,abort.signal);if(mounted.current&&listGeneration.current===epoch){setIndex(value);setSelected(old=>value.items.some(r=>r.id===old)?old:'');}}
  catch(e){if(!abort.signal.aborted)setError((e as Error).message);}finally{if(mounted.current&&listGeneration.current===epoch)setListLoading(false);}
 }
 useEffect(()=>{mounted.current=true;void findReports();return()=>{mounted.current=false;controller.current?.abort();listController.current?.abort();generation.current++;listGeneration.current++;};},[token]);
 useEffect(()=>{
  const abort=new AbortController();invalidate();setReport(null);setHistory([]);setPiece('');setLoading(!!selected);
  if(selected)void Promise.all([ragRequest<Report>('admin/retrieval-reports/'+encodeURIComponent(selected),token,undefined,undefined,abort.signal),ragRequest<History[]>('admin/retrieval-reports/'+encodeURIComponent(selected)+'/contexts',token,undefined,undefined,abort.signal)]).then(([value,entries])=>{if(!abort.signal.aborted){setReport(value);setHistory(entries);setPiece(value.components[0]?.id||'');}}).catch(e=>{if(!abort.signal.aborted)setError(e.message);}).finally(()=>{if(!abort.signal.aborted)setLoading(false);});
  return()=>abort.abort();
 },[selected,token]);
 useEffect(()=>{if(answer){resultRef.current?.scrollIntoView({block:'start'});resultRef.current?.focus({preventScroll:true});}},[answer]);
 async function execute(contextId?:string){
  if(!report||!contextId&&!piece||busy)return;invalidate();const abort=new AbortController();controller.current=abort;const epoch=generation.current;setBusy(true);
  try{
   const value=contextId?await ragRequest<Answer>('context/'+encodeURIComponent(contextId),token,undefined,undefined,abort.signal):await ragRequest<Answer>('admin/retrieval-reports/'+encodeURIComponent(report.id)+'/contexts',token,{expectedRevision:report.revision,componentId:piece,section},undefined,abort.signal);
   if(!abort.signal.aborted&&mounted.current&&epoch===generation.current){if(contextId&&value.input.reportId===report.id&&value.evaluation.revision===report.revision&&report.components.some(c=>c.id===value.input.componentId)&&['recomendacion','conclusion','trabajo'].includes(value.input.section)){setPiece(value.input.componentId);setSection(value.input.section);}setAnswer(value);const entries=await ragRequest<History[]>('admin/retrieval-reports/'+encodeURIComponent(report.id)+'/contexts',token,undefined,undefined,abort.signal);if(!abort.signal.aborted&&mounted.current&&epoch===generation.current)setHistory(entries);}
  }catch(e){if(!abort.signal.aborted)setError((e as Error).message);}finally{if(!abort.signal.aborted&&mounted.current&&epoch===generation.current)setBusy(false);}
 }
 const component=report?.components.find(c=>c.id===piece),origin=answer?.input.originExclusion;
 const insufficient=!!component&&component.observation.trim().length<2&&(!['conclusion','trabajo'].includes(section)||component.recommendation.trim().length<2),oversized=!!component&&(component.component.length>200||component.observation.length>2000||component.recommendation.length>2000);
 return <div className="rag-retrieval">
  <form className="rag-retrieval-search" onSubmit={e=>{e.preventDefault();void findReports();}}><label className="field"><span>INF u OT</span><input value={query} onChange={e=>setQuery(e.target.value)} maxLength={100} placeholder="Buscar informe"/></label><button className="outline" disabled={listLoading}>Buscar informes</button></form>
  {error&&<p role="alert" className="saved-report-error">{error}</p>}
  <label className="field"><span>Informe guardado</span><select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Seleccionar informe</option>{index.items.map(row=><option key={row.id} value={row.id}>{row.documentCode} · OT {row.ot} · V{row.revision}</option>)}</select></label>
  {index.hasMore&&<p role="status">Hay más coincidencias. Busca por INF u OT.</p>}{(loading||listLoading)&&<p role="status">Consultando…</p>}{!loading&&!listLoading&&!index.items.length&&<p role="status">No hay informes con esa búsqueda.</p>}
  {report&&<><div className="rag-fields"><label className="field"><span>Pieza</span><select value={piece} onChange={e=>{invalidate();setPiece(e.target.value);}}>{report.components.map(c=><option key={c.id} value={c.id}>{c.component}</option>)}</select></label><label className="field"><span>Sección</span><select value={section} onChange={e=>{invalidate();setSection(e.target.value);}}><option value="recomendacion">Recomendaciones</option><option value="conclusion">Conclusiones</option><option value="trabajo">Trabajos</option></select></label></div>
   {component&&<details className="rag-retrieval-input"><summary>Textos de V{report.revision}</summary><strong>Observación</strong><p>{component.observation||'Sin observación'}</p><strong>Recomendación</strong><p>{component.recommendation||'Sin recomendación'}</p></details>}
   <button className="primary" disabled={busy||loading||!piece||insufficient||oversized} onClick={()=>void execute()}>{busy?'Consultando…':'Probar recuperación'}</button>
   {insufficient&&<p role="status">Esta pieza no tiene textos suficientes para esta sección.</p>}{oversized&&<p role="status">El texto de esta pieza supera el tamaño de consulta. Revísalo antes de buscar.</p>}
   {!!history.length&&<details className="rag-retrieval-history"><summary>Consultas recientes ({history.length})</summary>{history.map(row=><button type="button" className="outline" key={row.id} disabled={busy} onClick={()=>void execute(row.id)}>{row.evaluation.documentCode} · V{row.evaluation.revision} · {row.component} · {sectionName(row.section)} · {time.format(new Date(row.createdAt))}</button>)}</details>}
  </>}
  {answer&&<section className="rag-retrieval-answer" ref={resultRef} tabIndex={-1} aria-label="Resultado de recuperación"><h2>{answer.evaluation.documentCode} · OT {answer.evaluation.ot} · V{answer.evaluation.revision}</h2><p>{answer.input.component} · {sectionName(answer.input.section)}</p>
   <p className={origin?.documents.length?'rag-origin-checked':'rag-pending'}>{origin?.documents.length?`Documento de origen excluido (${origin.documents.length}).`:'Origen sin vincular: se excluye sólo el informe guardado.'}{origin&&(origin.missingSourceIds.length>0||origin.unresolvedStoredSource)?' Hay un vínculo de origen sin resolver.':''}</p>
   {!answer.package.references.length&&<p role="status">{contextIntentNotice(answer)||'No hay referencias suficientes para esta pieza y recomendación fuera del origen.'}</p>}<details className="rag-retrieval-input" open><summary>Texto consultado</summary><strong>Observación</strong><p>{answer.input.observation||'Sin observación'}</p><strong>Recomendación</strong><p>{answer.input.workBase?.recommendation||answer.input.conclusionBase?.recommendation||answer.input.currentText||'Sin recomendación'}</p></details><RagContextReview key={answer.id} token={token} context={answer}/>
   {(!answer.intent||answer.intent.status==='matched')&&<RagSearchReplay key={'replay:'+answer.id} token={token} contextId={answer.id} index={answer.retrieval?.index}/>}<details><summary>Datos de la consulta</summary><p>{answer.budget.usedBytes} / {answer.budget.maxBytes} bytes · sin generación.</p>{answer.input.pieceScope&&<p>Alcance de piezas · versión {answer.input.pieceScope.version}.</p>}{answer.retrieval?.replay?.queryPlan&&answer.retrieval.replay.segments&&<p>{answer.retrieval.replay.segments.length} {answer.retrieval.replay.segments.length===1?'parte':'partes'} de consulta · {answer.retrieval.replay.segments.reduce((n,s)=>n+s.tokens,0)} tokens del vectorizador.</p>}{answer.intent&&answer.intent.status!=='matched'?<p>Consulta detenida antes de vectorizar.</p>:<><p>Descartes en candidatos: {answer.selection.duplicates} repetidos · {answer.selection.alreadyPresent} ya presentes · {answer.selection.scope} fuera de alcance · {answer.selection.budget} por tamaño.</p>{answer.selection.intent!==undefined&&<p>{answer.selection.intent} descartes por trabajo no coincidente con la recomendación.</p>}<p>La exclusión de origen se aplica antes de ordenar y limitar; estos contadores no miden todos sus descartes. Sin etiquetas técnicas revisadas, no se calcula precisión.</p></>}<code>{answer.id}</code></details>
  </section>}
 </div>;
}
