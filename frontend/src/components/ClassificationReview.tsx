import {useEffect,useState} from 'react';
import type {Evaluation,EvaluationUpdate} from '../types/hpi';
import {targetClassificationSignature,getClassificationAudit,workClassificationInput,type ClassificationAudit} from '../services/workClassification';
import {classificationTarget} from '../services/classificationState';
import {ClassificationActions} from './ClassificationActions';
import {workAssessmentLabels} from '../../../shared/cylinder-viewer';
import './classification-review.css';

export function ClassificationReview({report,kind,id,onUpdate}:{report:Evaluation;kind:'component'|'point';id:string;onUpdate?:(patch:EvaluationUpdate)=>void}){
 const [open,setOpen]=useState(false),[record,setRecord]=useState<ClassificationAudit|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const target=classificationTarget(report,kind,id),source=target?.workAssessmentSource,runId=source?.type==='classification'?source.runId:undefined,signature=targetClassificationSignature(workClassificationInput(report),kind,id);
 const stale=source?.type==='classification'&&source.status==='stale';
 useEffect(()=>{
  setRecord(null);setError('');if(!open||!runId||stale){setBusy(false);return;}
  const abort=new AbortController();setBusy(true);
  getClassificationAudit(runId,abort.signal).then(value=>{
   if(abort.signal.aborted)return;
   if(targetClassificationSignature(value.input,kind,id)!==signature)throw Error('El texto cambió. Actualiza el semáforo para revisar la propuesta actual.');
   setRecord(value);
  }).catch(e=>{if(!abort.signal.aborted)setError((e as Error).message);}).finally(()=>{if(!abort.signal.aborted)setBusy(false);});
  return()=>abort.abort();
 },[runId,signature,open,kind,id,stale]);
 if(source?.type==='manual')return <details className="classification-review"><summary>Estado manual</summary><p>Se conserva al editar o clasificar el texto.</p>{onUpdate&&<ClassificationActions report={report} onUpdate={onUpdate} replace={{kind,id}} label="Usar propuesta automática"/>}</details>;
 if(!runId)return null;
 const verifiedRecord=!stale&&record&&targetClassificationSignature(record.input,kind,id)===signature?record:null;
 const result=verifiedRecord?.results.find(r=>r.kind===kind&&r.id===id),diagnostics=result?.diagnostics;
 return <details className="classification-review" onToggle={e=>setOpen(e.currentTarget.open)}>
  <summary>{stale?'Pendiente de actualizar':onUpdate?'Revisar propuesta':'Ver procedencia'}</summary>
  {stale&&<p role="status">{onUpdate?'El texto cambió. Puedes guardar el informe con este semáforo pendiente.':'El texto cambió. La decisión está pendiente de actualizar.'}</p>}
  {onUpdate&&<ClassificationActions report={report} onUpdate={onUpdate}/>}
  {busy&&<p role="status">Consultando referencias…</p>}
  {error&&<p role="alert">{error}</p>}
  {verifiedRecord&&<div className="classification-origin-meta"><span>Configuración {verifiedRecord.configVersion}</span><details><summary>Identificar ejecución</summary><dl><dt>Identificador</dt><dd>{verifiedRecord.id}</dd><dt>Motor</dt><dd>{verifiedRecord.engine}</dd></dl></details></div>}
  {verifiedRecord&&!result&&<p role="status">{onUpdate?'Esta pieza no formó parte de la ejecución. Vuelve a clasificar.':'Este objetivo no consta en la ejecución guardada.'}</p>}
  {result&&!diagnostics&&<p>{onUpdate?'Vuelve a clasificar para disponer del detalle de esta ejecución anterior.':'Esta ejecución anterior no conserva el detalle por cláusula.'}</p>}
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
