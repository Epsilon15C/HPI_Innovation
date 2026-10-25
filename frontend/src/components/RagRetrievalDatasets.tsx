import {sectionContextName} from '../services/sectionContext';
import {useEffect,useRef,useState} from 'react';
import {RagSearchReplay} from './RagSearchReplay';
import {ragRequest} from '../services/rag';
import {RagResults} from './RagResults';
import type {RetrievalCase,RetrievalDatasetInfo,RetrievalDatasetDetail,RetrievalDatasetSummary} from '../../../shared/retrieval-dataset';
type Preview={fingerprint:string;scope:{reportId:string|null};summary:RetrievalDatasetSummary};
type ReportOption={id:string;documentCode:string;ot:string;revision:number};
const time=new Intl.DateTimeFormat('es-PE',{dateStyle:'short',timeStyle:'short',timeZone:'America/Lima'});
const labelName={useful:'Útil · provisional',irrelevant:'No corresponde · provisional',uncertain:'Dudosa',unreviewed:'Sin revisar'};
const exclusionNames:Record<string,string>={unverified_report_version:'Versión sin verificar',unverified_origin:'Origen sin verificar',unsupported_query:'Sección no compatible',unknown_retrieval_profile:'Perfil sin verificar',unsafe_query:'Texto de consulta por revisar',unsafe_reference:'Referencia por revisar'};
const count=(n:number,one:string,many:string)=>`${n} ${n===1?one:many}`;
export function RagRetrievalDatasets({token}:{token:string}){
 const [query,setQuery]=useState(''),[reports,setReports]=useState<ReportOption[]>([]),[scope,setScope]=useState(''),[preview,setPreview]=useState<Preview|null>(null),[datasets,setDatasets]=useState<RetrievalDatasetInfo[]>([]),[selected,setSelected]=useState(''),[detail,setDetail]=useState<RetrievalDatasetDetail|null>(null),[caseId,setCaseId]=useState('');
 const [caseResult,setCaseResult]=useState<{key:string;value:RetrievalCase}|null>(null),[caseError,setCaseError]=useState(''),[caseRetry,setCaseRetry]=useState(0),[error,setError]=useState(''),[busy,setBusy]=useState(false),[finding,setFinding]=useState(false),[refresh,setRefresh]=useState(0);
 const action=useRef<AbortController|null>(null),findController=useRef<AbortController|null>(null),scopeRef=useRef(scope),mounted=useRef(true),request=useRef<{fingerprint:string;id:string}|null>(null),resultRef=useRef<HTMLElement>(null);
 scopeRef.current=scope;
 const base='admin/retrieval-datasets';
 async function findReports(){
  findController.current?.abort();const abort=new AbortController();findController.current=abort;setFinding(true);setError('');
  try{const value=await ragRequest<{items:ReportOption[]} >('admin/retrieval-reports?query='+encodeURIComponent(query),token,undefined,undefined,abort.signal);if(!abort.signal.aborted&&mounted.current){setReports(value.items);setScope(old=>value.items.some(r=>r.id===old)?old:'');}}
  catch(e){if(!abort.signal.aborted)setError((e as Error).message);}finally{if(!abort.signal.aborted&&mounted.current)setFinding(false);}
 }
 useEffect(()=>{mounted.current=true;void findReports();return()=>{mounted.current=false;findController.current?.abort();action.current?.abort();};},[token]);
 useEffect(()=>{
  const abort=new AbortController();setPreview(null);setError('');
  void Promise.all([ragRequest<Preview>(base+'/preview'+(scope?'?reportId='+encodeURIComponent(scope):''),token,undefined,undefined,abort.signal),ragRequest<RetrievalDatasetInfo[]>(base,token,undefined,undefined,abort.signal)]).then(([p,list])=>{if(!abort.signal.aborted){setPreview(p);setDatasets(list);}}).catch(e=>{if(!abort.signal.aborted)setError(e.message);});
  return()=>abort.abort();
 },[scope,token,refresh]);
 useEffect(()=>{
  const abort=new AbortController();setDetail(null);setCaseResult(null);setCaseId('');setCaseError('');
  if(selected)void ragRequest<RetrievalDatasetDetail>(base+'/'+encodeURIComponent(selected),token,undefined,undefined,abort.signal).then(value=>{if(!abort.signal.aborted){setDetail(value);setCaseId(value.caseIndex[0]?.id||'');resultRef.current?.focus({preventScroll:true});}}).catch(e=>{if(!abort.signal.aborted)setError(e.message);});
  return()=>abort.abort();
 },[selected,token]);
 useEffect(()=>{if(detail){resultRef.current?.scrollIntoView({block:'start'});resultRef.current?.focus({preventScroll:true});}},[detail?.id]);
 useEffect(()=>{
  const abort=new AbortController();setCaseError('');
  if(detail&&caseId){const key=detail.id+':'+caseId;void ragRequest<RetrievalCase>(base+'/'+encodeURIComponent(detail.id)+'/cases/'+encodeURIComponent(caseId),token,undefined,undefined,abort.signal).then(value=>{if(!abort.signal.aborted)setCaseResult({key,value});}).catch(e=>{if(!abort.signal.aborted)setCaseError(e.message);});}
  return()=>abort.abort();
 },[detail?.id,caseId,token,caseRetry]);
 const ready=preview?.scope.reportId===(scope||null),active=detail&&caseResult?.key===detail.id+':'+caseId?caseResult.value:null;
 async function freeze(){
  if(!ready||!preview||busy||!preview.summary.cases)return;
  action.current?.abort();const abort=new AbortController();action.current=abort;setBusy(true);setError('');
  if(request.current?.fingerprint!==preview.fingerprint)request.current={fingerprint:preview.fingerprint,id:crypto.randomUUID()};
  const capturedScope=scope;
  try{const value=await ragRequest<RetrievalDatasetInfo>(base,token,{requestId:request.current!.id,expectedFingerprint:preview.fingerprint,...(scope?{reportId:scope}:{})},undefined,abort.signal);if(!abort.signal.aborted&&mounted.current&&scopeRef.current===capturedScope){setDatasets(old=>[value,...old.filter(r=>r.id!==value.id)].slice(0,10));setSelected(value.id);request.current=null;}}
  catch(e){if(!abort.signal.aborted)setError((e as Error).message);}finally{if(!abort.signal.aborted&&mounted.current)setBusy(false);}
 }
 async function download(format:'manifest'|'jsonl'){
  if(!detail||busy)return;action.current?.abort();const abort=new AbortController();action.current=abort;setBusy(true);setError('');
  try{
   let response:Response;try{response=await fetch('/api/local/rag/'+base+'/'+encodeURIComponent(detail.id)+'/export?format='+format,{headers:{authorization:'Bearer '+token},signal:AbortSignal.any([abort.signal,AbortSignal.timeout(20000)])});}catch{throw Error('No se pudo descargar el conjunto. Reintenta.');}
   if(!response.ok){const value=await response.json().catch(()=>null);throw Error(value?.error||'No se pudo descargar el conjunto.');}
   const blob=await response.blob(),expected=response.headers.get('X-Content-SHA256');if(blob.size>9*1024*1024||!expected||!/^[a-f0-9]{64}$/.test(expected))throw Error('No se pudo verificar el archivo descargado.');
   const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');if(actual!==expected)throw Error('El archivo no coincide con su huella. Reintenta.');
   if(abort.signal.aborted||!mounted.current)return;const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='rag-evaluacion-'+detail.snapshotSha256.slice(0,12)+(format==='jsonl'?'.jsonl':'.json');link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(e){if(!abort.signal.aborted)setError((e as Error).message);}finally{if(!abort.signal.aborted&&mounted.current)setBusy(false);}
 }
 return <div className="rag-datasets"><h2>Conjuntos de recuperación</h2>
  <form className="rag-retrieval-search" onSubmit={e=>{e.preventDefault();void findReports();}}><label className="field"><span>INF u OT</span><input value={query} maxLength={100} onChange={e=>setQuery(e.target.value)} placeholder="Buscar alcance"/></label><button className="outline" disabled={finding||busy}>Buscar informes</button></form>
  <label className="field"><span>Alcance actual</span><select value={scope} disabled={busy||finding} onChange={e=>setScope(e.target.value)}><option value="">Todos los informes</option>{reports.map(r=><option key={r.id} value={r.id}>{r.documentCode} · OT {r.ot} · V{r.revision}</option>)}</select></label>
  {error&&<p role="alert">{error}</p>}{!ready&&!error&&<p role="status">Preparando vista previa…</p>}
  {ready&&preview&&<><p>{count(preview.summary.cases,'consulta','consultas')} · {count(preview.summary.groups,'grupo','grupos')} · {count(preview.summary.reviewedReferences,'referencia valorada','referencias valoradas')}</p><div className="button-row"><button className="primary" disabled={busy||!preview.summary.cases} onClick={()=>void freeze()}>{busy?'Procesando…':'Congelar conjunto'}</button><button className="outline" disabled={busy} onClick={()=>setRefresh(n=>n+1)}>Actualizar vista previa</button></div>{!preview.summary.cases&&<p role="status">No hay consultas con versión y origen verificables en este alcance.</p>}<details><summary>Selección de consultas</summary><p>{preview.summary.contexts} contextos · {preview.summary.duplicates} repetidos · {preview.summary.qaReviewsExcluded} valoraciones de prueba excluidas.</p>{Object.entries(preview.summary.excluded).map(([key,n])=><p key={key}>{exclusionNames[key]||'Condición no compatible'}: {n}</p>)}</details></>}
  <label className="field"><span>Conjunto guardado</span><select value={selected} disabled={busy} onChange={e=>setSelected(e.target.value)}><option value="">Abrir conjunto reciente</option>{detail&&!datasets.some(r=>r.id===detail.id)&&<option value={detail.id}>{time.format(new Date(detail.createdAt))} · {detail.summary.cases} consultas</option>}{datasets.map(r=><option key={r.id} value={r.id}>{time.format(new Date(r.createdAt))} · {r.summary.cases} consultas</option>)}</select></label>
  {detail&&<section className="rag-frozen-dataset" ref={resultRef} tabIndex={-1} aria-label="Conjunto congelado"><h3>Conjunto del {time.format(new Date(detail.createdAt))}</h3><p className="rag-pending">Pendiente de revisión técnica</p><p>{detail.summary.development} consultas de desarrollo · {detail.summary.holdout} de reserva · {detail.summary.unreviewedReferences} referencias sin revisar.</p>{detail.summary.partitionStatus==='insufficient_groups'&&<p role="status">Se necesita otro grupo de documentos/OT para separar una reserva.</p>}<div className="button-row"><button className="outline" disabled={busy} onClick={()=>void download('manifest')}>Descargar manifiesto</button><button className="outline" disabled={busy} onClick={()=>void download('jsonl')}>Descargar JSONL</button></div>
   <label className="field"><span>Consulta congelada</span><select value={caseId} onChange={e=>setCaseId(e.target.value)}>{detail.caseIndex.map((c,i)=><option key={c.id} value={c.id}>{i+1}. {c.documentCode} · OT {c.ot} · V{c.revision} · {c.component} · {sectionContextName(c.section)} · {c.split==='holdout'?'Reserva':'Desarrollo'}{c.replay?' · Con índice':''}</option>)}</select></label>
   {caseError&&<p role="alert">{caseError} <button className="outline" onClick={()=>setCaseRetry(n=>n+1)}>Reintentar consulta</button></p>}{!active&&!caseError&&<p role="status">Consultando caso…</p>}{active&&<><div className="rag-retrieval-input"><strong>Observación</strong><p>{active.focus.observation||'Sin observación'}</p><strong>Recomendación</strong><p>{active.focus.recommendation||active.focus.currentText||'Sin recomendación'}</p></div>{!active.references.length&&<p role="status">Esta consulta no recuperó referencias suficientes.</p>}<RagSearchReplay key={active.contextId} token={token} contextId={active.contextId} index={active.retrieval.index}/><RagResults results={active.references} renderFooter={ref=><p className="rag-frozen-label">{labelName[ref.label]}{ref.note&&<span> · {ref.note}</span>}</p>}/></>}
   <details><summary>Alcance y huellas</summary><p>Consultas separadas por documento, OT y texto exacto. Corpus de referencias compartido. Este archivo conserva resultados; no reconstruye todo el índice histórico.</p><p>Semilla: {detail.policy.seed}. Reserva aproximada: {new Intl.NumberFormat('es-PE',{style:'percent'}).format(detail.policy.holdoutGroupFraction)} de grupos. Las etiquetas son provisionales; no se calcula precisión.</p><code>{detail.snapshotSha256}</code></details>
  </section>}
 </div>;
}
