import {useEffect,useState} from 'react';
import type {Evaluation} from '../types/hpi';
export function QuotationNumberField({current,onUpdate}:{current:Evaluation;onUpdate:(patch:Partial<Evaluation>)=>void}){
 const [error,setError]=useState(false),[retry,setRetry]=useState(0);
 useEffect(()=>{if(current.numeroCotizacion)return;const abort=new AbortController();setError(false);fetch('/api/local/quotation-numbers',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reportKey:current.id}),signal:abort.signal}).then(async response=>{if(!response.ok)throw new Error('No se pudo reservar');return response.json();}).then(result=>{if(!abort.signal.aborted)onUpdate({numeroCotizacion:result.label});}).catch(e=>{if(e.name!=='AbortError')setError(true);});return()=>abort.abort();},[current.id,current.numeroCotizacion,retry]);
 return <label className={'field field-'+(current.numeroCotizacion?'green':'yellow')}><span>N° cotización HPI<small className="field-state">Correlativo local automático</small></span><input readOnly value={current.numeroCotizacion||''} placeholder={error?'Pendiente de generar':'Generando…'}/>{error&&<button type="button" className="outline" onClick={()=>setRetry(n=>n+1)}>Reintentar numeración</button>}</label>;
}
