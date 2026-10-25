import {useEffect,useRef,useState} from 'react';
import type {Evaluation} from '../types/hpi';
import {prepareReportConsolidation,reportConsolidationSignature,applyReportConsolidation,canUndoReportConsolidation,undoReportConsolidation,type ConsolidationChoice,type ConsolidationPlan,type ConsolidationUndo,type ConsolidationTarget} from '../../../shared/report-consolidation';
import './report-consolidation.css';

export function ReportConsolidation({current,open,onOpen,onClose,onUpdate}:{current:Evaluation;open:boolean;onOpen:()=>void;onClose:()=>void;onUpdate:(patch:Partial<Evaluation>|((latest:Evaluation)=>Partial<Evaluation>))=>void}){
 const [plan,setPlan]=useState<ConsolidationPlan|null>(null),[chosen,setChosen]=useState<ConsolidationChoice[]>([]),[error,setError]=useState(''),[query,setQuery]=useState('');
 const [applied,setApplied]=useState<{undo:ConsolidationUndo;count:number}|null>(null);
 const latest=useRef(current);latest.current=current;
 const root=useRef<HTMLElement>(null),trigger=useRef<HTMLButtonElement>(null);
 const liveSignature=reportConsolidationSignature(current),fresh=!!plan&&plan.signature===liveSignature;
 const prepare=()=>{setError('');setChosen([]);setQuery('');try{setPlan(prepareReportConsolidation(latest.current));}catch(e){setPlan(null);setError((e as Error).message);}};
 useEffect(()=>{setApplied(null);setChosen([]);setPlan(null);setError('');},[current.id]);
 useEffect(()=>{if(open){prepare();requestAnimationFrame(()=>{root.current?.focus({preventScroll:true});root.current?.closest('.report-consolidation')?.scrollIntoView({block:'start'});});}},[open,current.id]);
 const close=()=>{onClose();trigger.current?.focus();};
 const toggle=(key:string,target:ConsolidationTarget)=>setChosen(previous=>previous.some(c=>c.key===key&&c.target===target)?previous.filter(c=>c.key!==key||c.target!==target):[...previous,{key,target}]);
 const apply=()=>{if(!plan)return;setError('');try{const result=applyReportConsolidation(latest.current,plan,chosen);if(!result.undo)return;onUpdate(value=>{try{return applyReportConsolidation(value,plan,chosen).patch;}catch{return {};}});setApplied({undo:result.undo,count:result.added.trabajos+result.added.conclusiones});setChosen([]);close();}catch(e){setError((e as Error).message);}};
 const undo=()=>{if(!applied)return;try{undoReportConsolidation(latest.current,applied.undo);onUpdate(value=>{try{return undoReportConsolidation(value,applied.undo);}catch{return {};}});setApplied(null);setError('');}catch(e){setError((e as Error).message);}};
 const normalized=(text:string)=>text.toLocaleLowerCase('es');
 const rows=plan?.rows.filter(row=>normalized(row.text+' '+row.sources.join(' ')).includes(normalized(query)))||[];
 const undoAvailable=!!applied&&canUndoReportConsolidation(current,applied.undo);
 return <section className="section form-section report-consolidation"><div className="consolidation-head"><h3>Trabajos y conclusiones</h3><button ref={trigger} className="outline" aria-expanded={open} aria-controls="report-consolidation-choices" onClick={()=>open?close():onOpen()}>{open?'Cerrar selección':'Preparar desde recomendaciones'}</button></div>
 {open&&<section id="report-consolidation-choices" ref={root} tabIndex={-1} aria-label="Seleccionar recomendaciones"><p className="subtle">Elige dónde añadir cada texto. Se conserva lo que ya escribiste.</p>
 {!fresh&&plan&&<p role="status">Los textos cambiaron. <button className="outline" onClick={prepare}>Actualizar selección</button></p>}
 {plan&&plan.rows.length>6&&<input className="consolidation-search" aria-label="Buscar recomendaciones para añadir" placeholder="Buscar pieza o texto" value={query} onChange={e=>setQuery(e.target.value)}/>}
 <div className="consolidation-options">{rows.map(row=><article className="consolidation-option" key={row.key}><div><strong>{row.sources.join(' · ')}</strong><p>{row.text}</p></div><div className="consolidation-targets">{(['trabajos','conclusiones'] as const).map(target=>{const exists=!row.available.includes(target),selected=chosen.some(c=>c.key===row.key&&c.target===target);return <button key={target} className="outline" disabled={!fresh||exists} aria-pressed={exists||selected} aria-label={(exists?'Ya añadido como ':'Añadir como ')+(target==='trabajos'?'trabajo: ':'conclusión: ')+row.sources.join(' · ')} onClick={()=>toggle(row.key,target)}>{exists?'✓ ':selected?'✓ ':'+ '}{target==='trabajos'?'Trabajo':'Conclusión'}</button>;})}</div></article>)}</div>
 {plan?.blocked.length? <p role="status">Revisa el texto en: {plan.blocked.map(row=>row.name).join(' · ')}.</p>:null}
 {fresh&&!rows.length&&<p>{plan?.rows.length?'No hay coincidencias.':'No hay recomendaciones disponibles para añadir.'}</p>}
 <div className="consolidation-footer"><span>{chosen.length} {chosen.length===1?'seleccionado':'seleccionados'}</span><button className="primary" disabled={!fresh||!chosen.length} onClick={apply}>Añadir seleccionados{chosen.length?' ('+chosen.length+')':''}</button></div></section>}
 {applied&&<div className="consolidation-result" role="status"><span>{undoAvailable?applied.count+(applied.count===1?' texto añadido.':' textos añadidos.'):'La ficha cambió. Se conservan las ediciones posteriores.'}</span><button className="outline" disabled={!undoAvailable} onClick={undo}>Deshacer adición</button></div>}
 {error&&<p role="alert">{error}</p>}</section>;
}
