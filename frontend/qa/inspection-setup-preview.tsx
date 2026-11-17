import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {EvaluationFormView} from '../src/components/EvaluationFormView';
import AssemblyViewerCore from '../src/components/AssemblyViewerCore';
import {saveReport,readSavedReport} from '../src/services/savedReports';
import {materializeClassification,reconcileAssessmentEdit} from '../src/services/classificationState';
import type {Evaluation,EvaluationUpdate} from '../src/types/hpi';
import '../src/styles.css';
import '../src/client/client-portal.css';

function QA(){
  const [report,setReport]=useState<Evaluation|null>(null);
  const [client,setClient]=useState<Evaluation|null>(null);
  const [selected,setSelected]=useState(new URLSearchParams(location.search).get('ot')==='2333'?'2333':'2328');
  const [status,setStatus]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [preview,setPreview]=useState(false);
  useEffect(()=>{let active=true;readSavedReport('r200-'+selected).then(value=>{if(active)setReport(value);}).catch(e=>{if(active)setError(e.message);});return()=>{active=false;};},[selected]);
  function update(patch:EvaluationUpdate){
    setStatus('');
    setReport(current=>{
      if(!current)return current;
      const base=materializeClassification(current);
      return reconcileAssessmentEdit(current,{...base,...(typeof patch==='function'?patch(base):patch)});
    });
  }
  async function act(operation:'save'|'reload'|'client'){
    if(!report||busy)return;
    setBusy(true);setError('');
    try{
      if(operation==='client'){
        const response=await fetch('/qa/client/'+selected);
        if(!response.ok)throw Error('No se pudo abrir la copia guardada');
        setClient(await response.json());
      }else{
        if(operation==='save')await saveReport(report);
        const saved=await readSavedReport(report.id);
        setReport(saved);
        setStatus((operation==='save'?'Guardado':'Reabierto')+' · versión '+saved.savedRevision);
      }
    }catch(e){setError((e as Error).message);}finally{setBusy(false);}
  }
  return <main style={{maxWidth:1440,margin:'auto',padding:16}}>
    <header style={{display:'flex',gap:12,alignItems:'center',flexWrap:'wrap'}}>
      <strong>HPI · Copias de prueba</strong>
      <label>Informe <select value={selected} disabled={busy} onChange={event=>{setReport(null);setClient(null);setError('');setStatus('');setSelected(event.target.value);}}><option value="2328">OT 2328</option><option value="2333">OT 2333</option></select></label>
      <button className="outline" disabled={!report||busy} onClick={()=>void act('reload')}>Reabrir guardado</button>
      <button className="outline" disabled={!report||busy} onClick={()=>client?setClient(null):void act('client')}>{client?'Volver al editor':'Vista cliente guardada'}</button>
    </header>
    {status&&<p role="status">{status}</p>}{error&&<p role="alert">{error}</p>}
    {client?<AssemblyViewerCore key={selected} current={client} presentation="client" embedded assetBase="/assets/diagrams/" onClose={()=>setClient(null)} renderDetail={({photo,onClose})=><div><button onClick={onClose}>Cerrar foto</button><img alt={photo.nombre} src={photo.dataUrl}/></div>}/>:report?<EvaluationFormView current={report} showPreview={preview} onTogglePreview={()=>setPreview(value=>!value)} onUpdate={update} onRestoreSuggestion={()=>{}} onSave={()=>void act('save')} onViewReport={()=>void act('client')} onNavigate={()=>{}} onLoadOriginal={()=>{}}/>:<p>Abriendo copia…</p>}
  </main>;
}
createRoot(document.getElementById('root')!).render(<QA/>);
