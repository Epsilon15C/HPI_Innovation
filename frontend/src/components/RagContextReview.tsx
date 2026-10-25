import {useEffect,useRef,useState} from 'react';
import {ragRequest,type RagResult} from '../services/rag';
import {RagResults} from './RagResults';
type Entry={referenceId:string;label:'useful'|'irrelevant'|'uncertain';note:string};
type ReviewState={revision:number;purpose:string;latest:null|{revision:number;createdAt:string;entries:Entry[]};summary:{total:number;useful:number;irrelevant:number;uncertain:number;unreviewed:number}};
type Context={id:string;packageSha256:string;package:{references:Omit<RagResult,'enabled'|'reviewNote'>[]}};
const labels=[['useful','Útil'],['irrelevant','No corresponde'],['uncertain','Dudosa']] as const;
const time=new Intl.DateTimeFormat('es-PE',{dateStyle:'short',timeStyle:'short',timeZone:'America/Lima'});
export function RagContextReview({token,context}:{token:string;context:Context}){
 const [qa,setQa]=useState(false),[entries,setEntries]=useState<Entry[]>([]),[saved,setSaved]=useState<ReviewState|null>(null),[loadedKey,setLoadedKey]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reload,setReload]=useState(0),[notice,setNotice]=useState('');
 const purpose=qa?'qa':'evaluation',key=context.id+':'+purpose,activeKey=useRef(key);activeKey.current=key;
 const controller=useRef<AbortController|null>(null),retry=useRef<{signature:string;id:string}|null>(null);
 const path='admin/contexts/'+encodeURIComponent(context.id)+'/reviews';
 const canonical=(values:Entry[])=>context.package.references.flatMap(ref=>{const value=values.find(e=>e.referenceId===ref.id);return value?[{referenceId:value.referenceId,label:value.label,note:value.note.trim()}]:[];});
 useEffect(()=>{
  controller.current?.abort();const abort=new AbortController();controller.current=abort;setLoadedKey('');setBusy(false);setError('');setNotice('');retry.current=null;
  void ragRequest<ReviewState>(path+'?purpose='+purpose,token,undefined,undefined,abort.signal).then(value=>{if(!abort.signal.aborted&&activeKey.current===key){setSaved(value);setEntries(value.latest?.entries||[]);setLoadedKey(key);}}).catch(e=>{if(!abort.signal.aborted)setError(e.message);});
  return()=>controller.current?.abort();
 },[context.id,token,purpose,reload]);
 const ready=loadedKey===key&&!!saved,dirty=ready&&JSON.stringify(canonical(entries))!==JSON.stringify(canonical(saved.latest?.entries||[]));
 const summary={useful:entries.filter(e=>e.label==='useful').length,irrelevant:entries.filter(e=>e.label==='irrelevant').length,uncertain:entries.filter(e=>e.label==='uncertain').length,unreviewed:context.package.references.length-entries.length};
 const change=(referenceId:string,label:Entry['label'])=>{setNotice('');setEntries(old=>{const current=old.find(e=>e.referenceId===referenceId),rest=old.filter(e=>e.referenceId!==referenceId);return current?.label===label?rest:[...rest,{referenceId,label,note:current?.note||''}];});};
 async function save(){
  if(!ready||busy||!dirty)return;
  const body={expectedRevision:saved.revision,packageSha256:context.packageSha256,purpose,entries:canonical(entries)},signature=JSON.stringify(body);
  if(retry.current?.signature!==signature)retry.current={signature,id:crypto.randomUUID()};
  controller.current?.abort();const abort=new AbortController();controller.current=abort;setBusy(true);setError('');setNotice('');
  try{const value=await ragRequest<ReviewState>(path,token,{...body,requestId:retry.current!.id},undefined,abort.signal);if(!abort.signal.aborted&&activeKey.current===key){setSaved(value);setEntries(value.latest?.entries||[]);setNotice(qa?'Prueba guardada.':'Valoración guardada.');retry.current=null;}}
  catch(e){if(!abort.signal.aborted)setError((e as Error).message);}finally{if(!abort.signal.aborted&&activeKey.current===key)setBusy(false);}
 }
 if(!context.package.references.length)return null;
 return <div className="rag-context-review">
  <div className="rag-review-heading"><h3>Pertinencia textual{qa?' · Prueba':''}</h3>{ready&&<span>{saved.latest?'Valoración '+saved.latest.revision+' · '+time.format(new Date(saved.latest.createdAt)):'Sin valorar'}</span>}</div>
  {error&&<p role="alert">{error} <button type="button" className="outline" disabled={busy} onClick={()=>setReload(n=>n+1)}>Recargar valoración</button></p>}
  {!ready&&!error&&<p role="status">Consultando valoración…</p>}
  <RagResults results={context.package.references} renderFooter={ref=>{const entry=entries.find(e=>e.referenceId===ref.id);return <div className="rag-review-choice"><div role="group" aria-label={'Valorar referencia '+(context.package.references.indexOf(ref)+1)}>{labels.map(([label,title])=><button type="button" key={label} className={entry?.label===label?'primary':'outline'} aria-pressed={entry?.label===label} disabled={!ready||busy} onClick={()=>change(ref.id,label)}>{title}</button>)}</div>{entry&&<details><summary>Nota</summary><textarea aria-label={'Nota de referencia '+(context.package.references.indexOf(ref)+1)} maxLength={400} value={entry.note} disabled={!ready||busy} onChange={e=>{const note=e.target.value;setNotice('');setEntries(old=>old.map(item=>item.referenceId===ref.id?{...item,note}:item));}}/></details>}</div>;}}/>
  <div className="rag-review-summary" aria-live="polite">{ready&&<><span>{summary.useful} {summary.useful===1?'útil':'útiles'}</span><span>{summary.irrelevant} {summary.irrelevant===1?'no corresponde':'no corresponden'}</span><span>{summary.uncertain} {summary.uncertain===1?'dudosa':'dudosas'}</span><span>{summary.unreviewed} sin revisar</span></>}</div>
  <div className="button-row"><button type="button" className="primary" disabled={!dirty||busy} onClick={()=>void save()}>{busy?'Guardando…':'Guardar valoración'}</button>{dirty&&<span>Sin guardar</span>}{notice&&<span role="status">{notice}</span>}</div>
  <details className="rag-review-options"><summary>Opciones de prueba</summary><label><input type="checkbox" checked={qa} disabled={busy||!!dirty} title={dirty?'Guarda la valoración antes de cambiar de modo.':undefined} onChange={e=>setQa(e.target.checked)}/> Registrar como prueba de interfaz</label><p>Las pruebas se guardan aparte de las valoraciones de pertinencia. Valorar no modifica ni aprueba el informe.</p></details>
 </div>;
}
