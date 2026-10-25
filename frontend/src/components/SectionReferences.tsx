import {useEffect,useRef,useState} from 'react';
import type {ComponenteEvaluado} from '../types/hpi';
import {ragRequest,type RagResult} from '../services/rag';
import {prepareSectionContext,sectionContextSignature,type SectionContext} from '../services/sectionContext';
import {applyRagResult,undoRagResult} from '../utils/ragSuggestions';
import './section-references.css';

export function SectionReferences({reportId,component,onChange}:{reportId:string;component:ComponenteEvaluado;onChange:(patch:(latest:ComponenteEvaluado)=>Partial<ComponenteEvaluado>)=>void}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [answer,setAnswer]=useState<{signature:string;value:SectionContext}|null>(null);
 const signature=sectionContextSignature(reportId,component),currentSignature=useRef(signature),controller=useRef<AbortController|null>(null);
 currentSignature.current=signature;
 useEffect(()=>{controller.current?.abort();setBusy(false);setError('');return()=>controller.current?.abort();},[signature,open]);
 const active=open&&answer?.signature===signature?answer.value:null;
 const applied=component.appliedAiSuggestions||[],last=applied[applied.length-1];
 async function search(){
  controller.current?.abort();const abort=new AbortController();controller.current=abort;setBusy(true);setError('');setAnswer(null);
  try{const value=await prepareSectionContext(reportId,component,abort.signal);if(!abort.signal.aborted&&currentSignature.current===signature)setAnswer({signature,value});}
  catch(e){if(!abort.signal.aborted)setError((e as Error).message);}
  finally{if(!abort.signal.aborted)setBusy(false);}
 }
 async function apply(item:Omit<RagResult,'enabled'|'reviewNote'>){
  if(!active)return;controller.current?.abort();const abort=new AbortController();controller.current=abort;setBusy(true);setError('');
  try{
   const resolved=await ragRequest<RagResult>('resolve','',{id:item.id,sourceVersion:item.sourceVersion,modelKey:item.modelKey},undefined,abort.signal);
   if(abort.signal.aborted||currentSignature.current!==signature)return;
   onChange(latest=>sectionContextSignature(reportId,latest)===signature?applyRagResult(latest,{...item,...resolved,reference:item.reference,enabled:true,reviewNote:'',contextId:active.id}):{});
  }catch(e){if(!abort.signal.aborted)setError((e as Error).message);}
  finally{if(!abort.signal.aborted)setBusy(false);}
 }
 return <div className="section-references">
  <button type="button" className="section-reference-toggle" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>Textos similares</button>
  {last?.afterText!==undefined&&last.afterText===component[last.target]&&<button type="button" className="section-reference-toggle" onClick={()=>onChange(latest=>undoRagResult(latest,last.id))}>Deshacer texto similar</button>}
  {open&&<div className="section-reference-content">
   <button type="button" disabled={busy||component.comentario.trim().length<2} onClick={()=>void search()}>{busy?'Buscando…':active?'Volver a buscar':'Buscar según observación'}</button>
   {component.comentario.trim().length<2&&<p>Escribe una observación para buscar.</p>}
   {error&&<p role="alert">{error}</p>}
   {answer&&!active&&!busy&&<p role="status">El texto cambió. Busca de nuevo.</p>}
   {active&&!active.package.references.length&&<p role="status">Sin textos suficientes para esta pieza. Puedes escribir la recomendación.</p>}
   {active&&active.package.references.length>0&&<><div className="section-reference-options" role="group" aria-label="Textos similares a la observación">{active.package.references.map(item=><article key={item.id}>
    <button type="button" disabled={busy||component.recomendacion.includes(item.text.trim())} onClick={()=>void apply(item)}>{item.text}</button>
    <small>{item.component||'General'}{Array.isArray(item.reference.pages)?' · p. '+item.reference.pages.join(', '):''}</small>
   </article>)}</div><details><summary>Fuentes</summary><p>Textos históricos pendientes de revisión.</p>{active.package.references.map(item=><p key={item.id}>{item.sourceTitle}{Array.isArray(item.reference.pages)?' · p. '+item.reference.pages.join(', '):''}</p>)}</details></>}
  </div>}
 </div>;
}
