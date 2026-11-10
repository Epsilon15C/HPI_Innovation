import {proposalSafetyMessage,proposalStageUsage} from '../services/sectionProposals';
import {useEffect,useRef,useState} from 'react';
import type {Evaluation} from '../types/hpi';
import {ragRequest} from '../services/rag';
import {contextIntentNotice,listContextInput,listContextSignature,type ReportListTarget,type SectionContext} from '../services/sectionContext';
import {proposalReference,selectedProposalReferences,proposalRequest,type SectionProposal,type ResolvedProposal} from '../services/sectionProposals';
import {applyReportListProposal,reportListUndo,canUndoReportList,undoReportListProposal,type ReportListUndo} from '../utils/ragSuggestions';
import {compactPieceLabel} from '../../../backend/src/local/report-overview';
import {EvaluationComparison} from './EvaluationComparison';
import './conclusion-references.css';

type Search={signature:string;input:ReturnType<typeof listContextInput>;nonce:number};
type Answer={signature:string;context:SectionContext;proposal:SectionProposal|null};
type Props={report:Evaluation;onUpdate:(patch:(latest:Evaluation)=>Partial<Evaluation>)=>void};
export const ConclusionReferences=(props:Props)=><ReportListReferences {...props} target="conclusiones"/>;
export const WorkReferences=(props:Props)=><ReportListReferences {...props} target="trabajos"/>;
function ReportListReferences({report,onUpdate,target}:Props&{target:ReportListTarget}){
 const label=target==='trabajos'?'trabajos':'conclusiones',singular=target==='trabajos'?'trabajo':'conclusión';
 const signatureFor=(value:Evaluation,piece:Evaluation['componentesEvaluados'][number]|undefined)=>listContextSignature(value,piece,target);
 const eligible=report.componentesEvaluados.filter(c=>c.comentario.trim().length>=2||c.recomendacion.trim().length>=2);
 const [open,setOpen]=useState(false),[selectedId,setSelectedId]=useState(''),[request,setRequest]=useState<Search|null>(null);
 const component=eligible.find(c=>c.id===selectedId)||eligible[0],signature=signatureFor(report,component),latestSignature=useRef(signature);latestSignature.current=signature;
 const [answer,setAnswer]=useState<Answer|null>(null),[indices,setIndices]=useState<number[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState(''),[remote,setRemote]=useState(false),[undo,setUndo]=useState<ReportListUndo|null>(null);
 const controller=useRef<AbortController|null>(null),counter=useRef(0);
 useEffect(()=>{controller.current?.abort();setBusy(false);setError('');return()=>controller.current?.abort();},[signature,open]);
 useEffect(()=>{
  if(!open)return;const abort=new AbortController();
  proposalRequest<{openai:{enabled:boolean}}>('/status',undefined,abort.signal).then(v=>{if(!abort.signal.aborted)setRemote(v.openai.enabled);}).catch(()=>{if(!abort.signal.aborted)setRemote(false);});
  return()=>abort.abort();
 },[open]);
 useEffect(()=>{
  if(!request||!open||request.signature!==signature)return;
  const abort=new AbortController();controller.current=abort;setBusy(true);setError('');setAnswer(null);setIndices([]);
  void (async()=>{try{
   const context=await ragRequest<SectionContext>('context','',request.input,undefined,abort.signal);
   if(abort.signal.aborted||latestSignature.current!==request.signature)return;
   const proposal=context.package.references.length?await proposalRequest<SectionProposal>('',{contextId:context.id,provider:'references',referenceIds:context.package.references.map(r=>r.id)},abort.signal):null;
   if(!abort.signal.aborted&&latestSignature.current===request.signature)setAnswer({signature:request.signature,context,proposal});
  }catch(e){if(!abort.signal.aborted)setError((e as Error).message);}finally{if(!abort.signal.aborted)setBusy(false);}})();
  return()=>abort.abort();
 },[request]);
 const active=open&&answer?.signature===signature?answer:null;
 const search=(id=component?.id)=>{const piece=eligible.find(c=>c.id===id);if(!piece)return;setRequest({signature:signatureFor(report,piece),input:listContextInput(report,piece,target),nonce:++counter.current});};
 const toggle=()=>{if(open){setOpen(false);return;}setOpen(true);search();};
 async function prepare(provider:'references'|'openai'){
  if(!active||busy||provider==='openai'&&!indices.length)return;const abort=new AbortController();controller.current?.abort();controller.current=abort;setBusy(true);setError('');
  try{const proposal=await proposalRequest<SectionProposal>('',{contextId:active.context.id,provider,referenceIds:provider==='openai'&&active.proposal?selectedProposalReferences(active.proposal,active.context.package.references,indices):active.context.package.references.map(r=>r.id)},abort.signal);if(!abort.signal.aborted&&latestSignature.current===signature){setAnswer({...active,proposal});setIndices([]);}}
  catch(e){if(!abort.signal.aborted)setError((e as Error).message);}finally{if(!abort.signal.aborted)setBusy(false);}
 }
 async function apply(){
  if(!active?.proposal||!indices.length||busy)return;const abort=new AbortController();controller.current?.abort();controller.current=abort;setBusy(true);setError('');
  try{
   const resolved=await proposalRequest<ResolvedProposal>('/'+active.proposal.id+'/resolve',{indices},abort.signal);
   if(abort.signal.aborted||latestSignature.current!==signature)return;
   const appliedAt=new Date().toISOString(),patch=applyReportListProposal(report,resolved,target,appliedAt);if(!patch[target])throw Error('El texto cambió o ya está añadido. Busca de nuevo.');
   onUpdate(latest=>signatureFor(latest,latest.componentesEvaluados.find(c=>c.id===resolved.componentId))===signature?applyReportListProposal(latest,resolved,target,appliedAt):{});
   setUndo(reportListUndo(report,patch,target));setAnswer(null);setIndices([]);
  }catch(e){if(!abort.signal.aborted)setError((e as Error).message);}finally{if(!abort.signal.aborted)setBusy(false);}
 }
 return <div className="conclusion-assistance">
  <div className="conclusion-assistance-actions"><button type="button" className="outline" aria-expanded={open} onClick={toggle}>Sugerir {label}</button>{canUndoReportList(report,undo)&&<button type="button" className="text-link" onClick={()=>{onUpdate(latest=>undoReportListProposal(latest,undo));setUndo(null);}}>{target==='trabajos'?'Deshacer trabajos añadidos':'Deshacer conclusiones añadidas'}</button>}</div>
  {open&&<section className="conclusion-assistance-panel" aria-label={'Sugerencias de '+label}>
   {!eligible.length?<p role="status">Añade observaciones o recomendaciones a una pieza para buscar.</p>:<><div className="conclusion-assistance-tools"><label>Pieza<select aria-label={'Pieza para sugerir '+label} value={component.id} onChange={e=>{setSelectedId(e.target.value);search(e.target.value);}}>{eligible.map(c=><option key={c.id} value={c.id}>{compactPieceLabel([c.tipo,c.posicion].filter(Boolean).join(' · '))}</option>)}</select></label><button type="button" className="outline" disabled={busy} onClick={()=>search()}>Buscar de nuevo</button></div>
   {busy&&<p role="status">Preparando referencias…</p>}{error&&<p role="alert" className="saved-report-error">{error}</p>}{answer&&!active&&!busy&&<p role="status">El texto cambió. Busca de nuevo.</p>}
   {active&&(!active.context.package.references.length||active.proposal?.status==='abstain')&&<p role="status">{(active.proposal&&proposalSafetyMessage(active.proposal))||contextIntentNotice(active.context)||<>No hay {target==='trabajos'?'trabajos suficientes':'una conclusión suficiente'} para esta pieza. Puedes escribir{target==='trabajos'?'los':'la'}.</>}</p>}
   {active?.proposal?.status==='unavailable'&&<p role="status">{proposalSafetyMessage(active.proposal)||'No se pudo validar la propuesta. Conserva el texto y revisa las fuentes.'}</p>}
   {active?.proposal?.status==='proposal'&&<><EvaluationComparison observation={component.comentario} recommendation={component.recomendacion}/><p className="conclusion-assistance-note">Selecciona las que correspondan. Referencias históricas pendientes de revisión.</p><div className="conclusion-assistance-options">{active.proposal.paragraphs.map((paragraph,i)=><article key={i}><label><input type="checkbox" aria-label={'Elegir '+singular+' '+(i+1)} checked={indices.includes(i)} disabled={busy} onChange={e=>setIndices(previous=>e.target.checked?[...previous,i]:previous.filter(n=>n!==i))}/><span>{paragraph.text}</span></label><details><summary>Ver citas</summary>{paragraph.citations.map((citation,j)=>{const ref=proposalReference(active.proposal!,active.context.package.references,citation.reference);return <p key={j}>«{citation.quote}»<br/>{ref?.sourceTitle}{Array.isArray(ref?.reference.pages)?' · p. '+ref.reference.pages.join(', '):''}</p>;})}</details></article>)}</div><button type="button" className="primary" disabled={busy||!indices.length} onClick={()=>void apply()}>Añadir selección</button></>}
   {active&&active.context.package.references.length>0&&<div className="conclusion-assistance-actions">{remote&&<button type="button" className="outline" disabled={busy||!indices.length} onClick={()=>void prepare('openai')}>Redactar selección con IA</button>}{active.proposal?.provider==='openai'&&<button type="button" className="outline" disabled={busy} onClick={()=>void prepare('references')}>Textos originales</button>}<details><summary>Contexto y uso</summary><p>{active.context.budget.usedBytes} / {active.context.budget.maxBytes} bytes de contexto. La lista actual se representa por su huella.</p><p>{active.proposal?.provider==='references'?'Selección literal local, sin llamada a un LLM.':active.proposal?`Entrada ${active.proposal.usage.inputTokens??'—'} / salida ${active.proposal.usage.outputTokens??'—'} tokens · caché ${active.proposal.usage.cachedInputTokens??'—'}.`:'Sin propuesta.'}{active.proposal?.referenceSelection?` ${active.proposal.referenceSelection.includedReferences} de ${active.proposal.referenceSelection.availableReferences} referencias · ${active.proposal.referenceSelection.packetBytes} bytes del paquete mínimo (${active.proposal.referenceSelection.fullPacketBytes} con todas).`:''}{active.proposal?.reused?' Resultado conservado.':''}</p>{active.proposal&&proposalStageUsage(active.proposal)&&<p>{proposalStageUsage(active.proposal)}</p>}</details></div>}</>}
  </section>}
  <AppliedListSources report={report} target={target}/>
 </div>;
}
function AppliedListSources({report,target}:{report:Evaluation;target:ReportListTarget}){
 const records=(report.appliedReportSuggestions||[]).filter(r=>r.target===target),[open,setOpen]=useState(false),[contexts,setContexts]=useState<Record<string,SectionContext>>({}),[error,setError]=useState('');
 const ids=[...new Set(records.map(r=>r.citation.contextId))].slice(-10),key=ids.join(',')+report.id;
 useEffect(()=>{if(!open)return;const abort=new AbortController();setError('');setContexts({});void Promise.all(ids.map(async id=>[id,await ragRequest<SectionContext>('context/'+encodeURIComponent(id),'',undefined,undefined,abort.signal)] as const)).then(values=>{if(!abort.signal.aborted)setContexts(Object.fromEntries(values));}).catch(e=>{if(!abort.signal.aborted)setError((e as Error).message);});return()=>abort.abort();},[open,key]);
 if(!records.length)return null;
 return <details className="conclusion-applied-sources" onToggle={e=>setOpen(e.currentTarget.open)}><summary>{target==='trabajos'?'Fuentes de trabajos añadidos':'Fuentes de conclusiones añadidas'}</summary>{error&&<p role="alert">{error}</p>}{open&&records.slice(-10).map(record=>{const context=contexts[record.citation.contextId];return <article key={record.id}>{record.texts.map((text,i)=><p key={i}>{text}</p>)}{!context?<small>Consultando fuente…</small>:context.package.references.filter(ref=>record.citation.referenceIds.includes(ref.id)).map(ref=><small key={ref.id}>{ref.sourceTitle}{Array.isArray(ref.reference.pages)?' · p. '+ref.reference.pages.join(', '):''}</small>)}</article>;})}</details>;
}
