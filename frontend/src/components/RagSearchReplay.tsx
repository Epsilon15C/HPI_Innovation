import {useEffect,useRef,useState} from 'react';
import {ragRequest} from '../services/rag';
export function RagSearchReplay({token,contextId,index}:{token:string;contextId:string;index?:{sha256:string;members:number}}){
 const [busy,setBusy]=useState<'verify'|'download'|null>(null),[message,setMessage]=useState(''),[error,setError]=useState('');
 const action=useRef<AbortController|null>(null);
 useEffect(()=>{setMessage('');setError('');setBusy(null);return()=>action.current?.abort();},[contextId,token]);
 async function run(download=false){
  action.current?.abort();const abort=new AbortController();action.current=abort;setBusy(download?'download':'verify');setError('');setMessage('');
  try{
   if(download){
    const response=await fetch('/api/local/rag/admin/contexts/'+encodeURIComponent(contextId)+'/replay/export',{headers:{authorization:'Bearer '+token},signal:AbortSignal.any([abort.signal,AbortSignal.timeout(20000)])});
    if(!response.ok){const detail=await response.json().catch(()=>({}));throw Error(detail.error||detail.message||'No se pudo descargar la búsqueda.');}
    const blob=await response.blob();if(blob.size>18*1024*1024)throw Error('La descarga supera el límite de búsqueda.');
    const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(n=>n.toString(16).padStart(2,'0')).join('');
    if(actual!==response.headers.get('X-Content-SHA256'))throw Error('La descarga no coincide con su huella.');
    if(abort.signal.aborted)return;const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='rag-busqueda-'+contextId+'-'+index!.sha256.slice(0,12)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage('Búsqueda descargada.');
   }else{
    const value=await ragRequest<{status:string;members:number;references:number;indexSha256:string;segments?:number}>('admin/contexts/'+encodeURIComponent(contextId)+'/replay',token,undefined,undefined,abort.signal);
    if(!abort.signal.aborted){if(value.status!=='verified'||value.indexSha256!==index?.sha256)throw Error('No se confirmó la búsqueda conservada.');setMessage(`Verificada · ${value.members} candidatos · ${value.references} referencias${value.segments&&value.segments>1?' · '+value.segments+' partes':''}.`);}
   }
  }catch(e){if(!abort.signal.aborted){const error=e as Error;setError(error.name==='TimeoutError'?'La consulta tardó demasiado. Reintenta.':error.name==='TypeError'?'No se pudo conectar con el servicio local. Reintenta.':error.message);}}finally{if(!abort.signal.aborted)setBusy(null);}
 }
 if(!index)return <p className="rag-frozen-label">Consulta anterior sin índice conservado.</p>;
 return <div className="rag-search-replay"><div className="button-row"><button className="outline" disabled={!!busy} onClick={()=>void run()}>{busy==='verify'?'Verificando…':'Verificar búsqueda'}</button><button className="outline" disabled={!!busy} onClick={()=>void run(true)}>{busy==='download'?'Descargando…':'Descargar búsqueda'}</button></div>{message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}</div>;
}
