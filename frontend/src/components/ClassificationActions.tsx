import {useEffect,useRef,useState} from 'react';
import type {Evaluation,EvaluationUpdate} from '../types/hpi';
import {classificationSignature,classifyWorkText,workClassificationInput} from '../services/workClassification';
import {applyClassificationRun,materializeClassification,manualDecisionSignature} from '../services/classificationState';
import './classification-review.css';
export function ClassificationActions({report,onUpdate,replace,label}:{report:Evaluation;onUpdate:(patch:EvaluationUpdate)=>void;replace?:{kind:'component'|'point';id:string};label?:string}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');const latest=useRef(report),mounted=useRef(true);latest.current=report;
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
 const normalized=materializeClassification(report),targets=[...normalized.componentesEvaluados,...(normalized.assemblyView?.points||[])],pending=targets.filter(t=>t.workAssessmentSource?.type==='classification'&&t.workAssessmentSource.status==='stale').length;
 async function classify(){
  const source=latest.current,signature=classificationSignature(workClassificationInput(source)),manualDecision=replace?manualDecisionSignature(source,replace.kind,replace.id):undefined;if(busy||source.savedEditingStatus==='finalizado')return;setBusy(true);setError('');
  try{const run=await classifyWorkText(source);if(!mounted.current)return;if(latest.current.savedEditingStatus==='finalizado'||classificationSignature(workClassificationInput(latest.current))!==signature||replace&&manualDecisionSignature(latest.current,replace.kind,replace.id)!==manualDecision){setError('Los datos cambiaron. Vuelve a actualizar el semáforo.');return;}onUpdate(current=>applyClassificationRun(current,run,replace,{inputSignature:signature,manualDecision}));}
  catch(e){if(mounted.current)setError((e as Error).message);}finally{if(mounted.current)setBusy(false);}
 }
 return <div className="classification-actions"><button type="button" className="outline" disabled={busy||report.savedEditingStatus==='finalizado'} onClick={()=>void classify()}>{busy?'Clasificando…':label||(pending?'Actualizar semáforo':'Clasificar texto')}</button>{pending>0&&!replace&&<span role="status">{pending} {pending===1?'propuesta pendiente':'propuestas pendientes'}</span>}{error&&<p role="alert">{error}</p>}</div>;
}
