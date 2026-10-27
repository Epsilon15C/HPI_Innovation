import {proposalSafetyMessage,proposalStageUsage} from '../services/sectionProposals';
import {useEffect,useRef,useState} from 'react';
import type {ComponenteEvaluado,Evaluation} from '../types/hpi';
import {prepareSuggestionUndo,canUndoSuggestion,type SuggestionUndo} from '../services/suggestionUndo';
import {ragRequest,type RagResult} from '../services/rag';
import {prepareSectionContext,sectionContextSignature,type SectionContext} from '../services/sectionContext';
import {applyRagResult,applySectionProposal,undoRagResult} from '../utils/ragSuggestions';
import {proposalReference,proposalRequest,type SectionProposal,type ResolvedProposal} from '../services/sectionProposals';
import {EvaluationComparison} from './EvaluationComparison';
import './section-references.css';

export function SectionReferences({report,reportId,component,excludeComponents,documentSourceId,onChange,onRestore}:{report:Evaluation;reportId:string;component:ComponenteEvaluado;excludeComponents?:string[];documentSourceId?:string;onChange:(patch:(latest:ComponenteEvaluado)=>Partial<ComponenteEvaluado>)=>void;onRestore:(token:SuggestionUndo)=>void}){
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [answer,setAnswer]=useState<{signature:string;value:SectionContext}|null>(null);
 const [proposal,setProposal]=useState<{signature:string;value:SectionProposal}|null>(null),[selected,setSelected]=useState<number[]>([]),[remote,setRemote]=useState(false);
 const [referenceIds,setReferenceIds]=useState<string[]>([]);
 const [undos,setUndos]=useState<SuggestionUndo[]>([]),latestReport=useRef(report);latestReport.current=report;
 const signature=sectionContextSignature(reportId,component,excludeComponents,documentSourceId),currentSignature=useRef(signature),controller=useRef<AbortController|null>(null);
 currentSignature.current=signature;
 useEffect(()=>{controller.current?.abort();setBusy(false);setError('');return()=>controller.current?.abort();},[signature,open]);
 useEffect(()=>{if(!open)return;const abort=new AbortController();proposalRequest<{openai:{enabled:boolean}}>('/status',undefined,abort.signal).then(value=>{if(!abort.signal.aborted)setRemote(value.openai.enabled);}).catch(()=>{if(!abort.signal.aborted)setRemote(false);});return()=>abort.abort();},[open]);
 const active=open&&answer?.signature===signature?answer.value:null;
 const currentProposal=open&&proposal?.signature===signature?proposal.value:null;
 const applied=component.appliedAiSuggestions||[],last=applied[applied.length-1];
 const undoToken=[...undos].reverse().find(token=>token.suggestionId===last?.id&&canUndoSuggestion(report,token));
 function commit(makePatch:(latest:ComponenteEvaluado)=>Partial<ComponenteEvaluado>){
  const current=latestReport.current,base=current.componentesEvaluados.find(c=>c.id===component.id);
  if(!base||sectionContextSignature(reportId,base,excludeComponents,documentSourceId)!==signature)return;
  const patch=makePatch(base),token=prepareSuggestionUndo(current,base.id,patch);
  const unchanged=(value:ComponenteEvaluado)=>JSON.stringify([value.tipo,value.comentario,value.recomendacion,value.appliedAiSuggestions]);
  onChange(latest=>unchanged(latest)===unchanged(base)?patch:{});
  if(token)setUndos(previous=>[...previous,token].slice(-10));
 }
 async function search(){
  controller.current?.abort();const abort=new AbortController();controller.current=abort;setBusy(true);setError('');setAnswer(null);setProposal(null);
  try{const value=await prepareSectionContext(reportId,component,abort.signal,excludeComponents,documentSourceId);if(!abort.signal.aborted&&currentSignature.current===signature){setAnswer({signature,value});setReferenceIds(value.package.references.map(r=>r.id));}}
  catch(e){if(!abort.signal.aborted)setError((e as Error).message);}
  finally{if(!abort.signal.aborted)setBusy(false);}
 }
 async function prepare(provider:'references'|'openai'){
  if(!active||busy||!referenceIds.length)return;controller.current?.abort();const abort=new AbortController();controller.current=abort;setBusy(true);setError('');setProposal(null);
  try{const value=await proposalRequest<SectionProposal>('',{contextId:active.id,provider,referenceIds},abort.signal);if(!abort.signal.aborted&&currentSignature.current===signature){setProposal({signature,value});setSelected([]);}}
  catch(e){if(!abort.signal.aborted)setError((e as Error).message);}finally{if(!abort.signal.aborted)setBusy(false);}
 }
 async function applyProposal(){
  if(!currentProposal||!selected.length||busy)return;controller.current?.abort();const abort=new AbortController();controller.current=abort;setBusy(true);setError('');
  try{const resolved=await proposalRequest<ResolvedProposal>('/'+currentProposal.id+'/resolve',{indices:selected},abort.signal);if(abort.signal.aborted||currentSignature.current!==signature)return;commit(latest=>applySectionProposal(latest,reportId,resolved));setProposal(null);setAnswer(null);}
  catch(e){if(!abort.signal.aborted)setError((e as Error).message);}finally{if(!abort.signal.aborted)setBusy(false);}
 }
 async function apply(item:Omit<RagResult,'enabled'|'reviewNote'>){
  if(!active)return;controller.current?.abort();const abort=new AbortController();controller.current=abort;setBusy(true);setError('');
  try{
   const resolved=await ragRequest<RagResult>('resolve','',{id:item.id,sourceVersion:item.sourceVersion,modelKey:item.modelKey,contextId:active.id},undefined,abort.signal);
   if(abort.signal.aborted||currentSignature.current!==signature)return;
   commit(latest=>applyRagResult(latest,{...item,...resolved,reference:item.reference,enabled:true,reviewNote:'',contextId:active.id}));
  }catch(e){if(!abort.signal.aborted)setError((e as Error).message);}
  finally{if(!abort.signal.aborted)setBusy(false);}
 }
 return <div className="section-references">
  <button type="button" className="section-reference-toggle" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>Textos similares</button>
  {last?.afterText!==undefined&&last.afterText===component[last.target]&&<button type="button" className="section-reference-toggle" onClick={()=>{if(undoToken){onRestore(undoToken);setUndos(previous=>previous.filter(token=>token!==undoToken));}else onChange(latest=>undoRagResult(latest,last.id));}}>{undoToken?'Deshacer':'Deshacer texto'}</button>}
  {open&&<div className="section-reference-content">
   <button type="button" disabled={busy||component.comentario.trim().length<2} onClick={()=>void search()}>{busy?'Procesando…':active?'Volver a buscar':'Buscar según observación'}</button>
   {component.comentario.trim().length<2&&<p>Escribe una observación para buscar.</p>}
   {error&&<p role="alert">{error}</p>}
   {answer&&!active&&!busy&&<p role="status">El texto cambió. Busca de nuevo.</p>}
   {active&&!active.package.references.length&&<p role="status">Sin textos suficientes para esta pieza. Puedes escribir la recomendación.</p>}
   {active&&active.package.references.length>0&&<><EvaluationComparison observation={component.comentario} recommendation={component.recomendacion}/><div className="section-proposal-actions">{currentProposal?<button type="button" className="outline" disabled={busy} onClick={()=>setProposal(null)}>Volver a textos</button>:<><button type="button" className="outline" disabled={busy||!referenceIds.length} onClick={()=>void prepare('references')}>Unir referencias</button>{remote&&<button type="button" className="outline" disabled={busy||!referenceIds.length} onClick={()=>void prepare('openai')}>Redactar con IA</button>}</>}</div>
   {currentProposal&&<section className="section-proposal" aria-label="Propuesta de recomendaciones"><strong>{currentProposal.provider==='references'?'Propuesta literal':'Redacción sugerida'}</strong>{currentProposal.status==='proposal'?<><p>Selecciona los párrafos que correspondan a esta pieza.</p>{currentProposal.paragraphs.map((paragraph,i)=><div key={i}><label><input type="checkbox" checked={selected.includes(i)} disabled={busy} onChange={e=>setSelected(old=>e.target.checked?[...old,i]:old.filter(n=>n!==i))}/><span>{paragraph.text}</span></label><details><summary>Ver citas</summary>{paragraph.citations.map((citation,j)=>{const source=proposalReference(currentProposal,active.package.references,citation.reference);return <p key={j}>«{citation.quote}»<br/>{source?.sourceTitle}{Array.isArray(source?.reference.pages)?' · p. '+source.reference.pages.join(', '):''}</p>;})}</details></div>)}<button type="button" className="primary" disabled={busy||!selected.length} onClick={()=>void applyProposal()}>Aplicar selección</button></>:<p role="status">{proposalSafetyMessage(currentProposal)||(currentProposal.status==='abstain'?'Sin una propuesta válida con estas referencias. Puedes escribir la recomendación.':'No se pudo validar la propuesta. Conserva tu texto y revisa las fuentes antes de repetir.')}</p>}<details><summary>Uso de la propuesta</summary><p>{currentProposal.provider==='references'?'Selección literal local, sin llamada a un LLM.':`${currentProposal.modelResolved||currentProposal.modelRequested} · Entrada ${currentProposal.usage.inputTokens??'—'} / salida ${currentProposal.usage.outputTokens??'—'} tokens · caché ${currentProposal.usage.cachedInputTokens??'—'}.`}{currentProposal.reused?' Resultado conservado, sin nueva ejecución.':''}</p>{proposalStageUsage(currentProposal)&&<p>{proposalStageUsage(currentProposal)}</p>}</details></section>}
   {!currentProposal&&<div className="section-reference-options" role="group" aria-label="Textos similares a la observación">{active.package.references.map(item=><article key={item.id}>
    <label className="section-reference-include"><input type="checkbox" aria-label={'Incluir referencia '+(active.package.references.indexOf(item)+1)} checked={referenceIds.includes(item.id)} disabled={busy} onChange={e=>{setReferenceIds(old=>e.target.checked?[...old,item.id]:old.filter(id=>id!==item.id));setProposal(null);}}/>Incluir</label><button type="button" disabled={busy||component.recomendacion.includes(item.text.trim())} onClick={()=>void apply(item)}>{item.text}</button>
    <small>{item.component||'General'}{Array.isArray(item.reference.pages)?' · p. '+item.reference.pages.join(', '):''}</small>
   </article>)}</div>}<details><summary>Fuentes</summary><p>Textos históricos pendientes de revisión.</p>{active.package.references.map(item=><p key={item.id}>{item.sourceTitle}{Array.isArray(item.reference.pages)?' · p. '+item.reference.pages.join(', '):''}</p>)}</details></>}
  </div>}
 </div>;
}
