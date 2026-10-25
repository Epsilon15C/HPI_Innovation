import {useEffect,useState} from 'react';
import type {Evaluation} from '../types/hpi';
import {classificationSignature,getClassificationAudit,workClassificationInput,type ClassificationAudit} from '../services/workClassification';
import {workAssessmentLabels} from '../../../shared/cylinder-viewer';
import './classification-review.css';

export function ClassificationReview({report,kind,id}:{report:Evaluation;kind:'component'|'point';id:string}){
 const [open,setOpen]=useState(false),[record,setRecord]=useState<ClassificationAudit|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const runId=report.workClassificationRunId,signature=classificationSignature(workClassificationInput(report));
 useEffect(()=>{
  setRecord(null);setError('');if(!open||!runId){setBusy(false);return;}
  const abort=new AbortController();setBusy(true);
  getClassificationAudit(runId,abort.signal).then(value=>{
   if(abort.signal.aborted)return;
   if(classificationSignature(value.input)!==signature)throw Error('El texto cambió. Vuelve a clasificar para revisar la propuesta actual.');
   setRecord(value);
  }).catch(e=>{if(!abort.signal.aborted)setError((e as Error).message);}).finally(()=>{if(!abort.signal.aborted)setBusy(false);});
  return()=>abort.abort();
 },[runId,signature,open]);
 if(!runId)return null;
 const verifiedRecord=record&&classificationSignature(record.input)===signature?record:null;
 const result=verifiedRecord?.results.find(r=>r.kind===kind&&r.id===id),diagnostics=result?.diagnostics;
 return <details className="classification-review" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary>Revisar propuesta</summary>
  {busy&&<p role="status">Consultando referencias…</p>}
  {error&&<p role="alert">{error}</p>}
  {verifiedRecord&&!result&&<p role="status">Esta pieza no formó parte de la ejecución. Vuelve a clasificar.</p>}
  {result&&!diagnostics&&<p>Vuelve a clasificar para disponer del detalle de esta ejecución anterior.</p>}
  {result?.pendingReason==='unsafe_text'&&<p role="status" className="classification-review-warning">El texto contiene posibles instrucciones. Revisa su origen antes de usarlo.</p>}
  {result?.pendingReason==='empty'&&<p>No hay texto suficiente para proponer un estado.</p>}
  {result?.pendingReason==='input_limit'&&<p>El texto supera el límite de revisión. Divídelo en observaciones más breves.</p>}
  {diagnostics?.map((d,index)=><article key={index} className={d.accepted?'':'needs-review'}>
   <p>{d.text}</p>
   <span>{d.accepted?workAssessmentLabels[d.best.level]:d.reason==='low_score'?'Sin referencia suficientemente próxima.':`Necesita revisión: ${workAssessmentLabels[d.best.level]} y ${workAssessmentLabels[d.alternative.level]} tienen resultados próximos.`}</span>
   <details><summary>Ver referencia</summary><p>{d.best.reference?.text||'Referencia no disponible.'}</p>
    {d.best.reference?.source?.filename&&<small>{d.best.reference.source.filename}{d.best.reference.source.page?' · Pág. '+d.best.reference.source.page:''}</small>}
    <small>Similitud {d.best.score.toFixed(3)} · Separación {d.margin.toFixed(3)} · Mínima {record?.thresholds.minMargin.toFixed(3)}</small>
    <small>Referencia pendiente de revisión técnica.</small>
   </details>
  </article>)}
 </details>;
}
