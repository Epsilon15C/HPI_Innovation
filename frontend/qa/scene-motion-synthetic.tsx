/** PREPARED ONLY. No Canvas creation until the graphics gate is resolved explicitly. */
import {lazy,Suspense,useMemo,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {assemblyReferences,type AssemblyPart,type AssemblyPoint,type AssemblyComponent,type WorkAssessmentStatus} from '../../shared/cylinder-viewer';
import type {StudioView} from '../../shared/inspection-studio';
const MANUAL_SCENE_START_ENABLED=true;
const Scene=lazy(()=>import('../src/components/AssemblyScene'));
const parts:AssemblyPart[]=[
 {id:'qa-camisa',componentId:'qa-camisa',family:'camisa',label:'Camisa sintética',offset:[0,0,0]},
 {id:'qa-vastago',componentId:'qa-vastago',family:'vastago',label:'Vástago sintético',offset:[0,0,0]},
 {id:'qa-tapa',componentId:'qa-tapa',family:'tapa',label:'Tapa sintética',offset:[0,0,0]},
 {id:'qa-piston',componentId:'qa-piston',family:'piston',label:'Pistón sintético',offset:[0,0,0]},
];
const points:AssemblyPoint[]=[
 {id:'qa-point-1',partId:'qa-camisa',position:[1,0,0],photoIds:[],observation:'Referencia geométrica sintética A; no diagnóstico.',workAssessment:'work',workAssessments:['minor','work'],workAssessmentIndependent:true},
 {id:'qa-point-2',partId:'qa-vastago',position:[.3,0,0],photoIds:[],observation:'Referencia geométrica sintética B; no diagnóstico.',workAssessment:'minor',workAssessmentIndependent:true},
];
const assessments:Record<string,WorkAssessmentStatus[]>={'qa-camisa':['minor','work'],'qa-vastago':['minor'],'qa-tapa':['good'],'qa-piston':['pending']};
const components:AssemblyComponent[]=parts.map(part=>({id:part.id,tipo:part.label,fotos:[],comentario:'Fixture sintético',recomendacion:'Sin recomendación técnica'}));
function QA(){
 const [armed,setArmed]=useState(false),[selected,setSelected]=useState(''),[point,setPoint]=useState(''),[separation,setSeparation]=useState(0),[view,setView]=useState<StudioView>('iso'),[reset,setReset]=useState(0),[replay,setReplay]=useState(0),[interior,setInterior]=useState(true),[dimensions,setDimensions]=useState(false),[error,setError]=useState('');
 const references=useMemo(()=>assemblyReferences({schemaVersion:1,modelVersion:'basic-v1',parts,points},components),[]);
 function pick(id:string){setSelected(id);setPoint('');}
 return <main style={{maxWidth:1100,margin:'auto',padding:16,background:'#fff',color:'#145b68'}}><h1>QA de escena · datos sintéticos</h1><p>Preparado, no ejecutado. Sin informes, API, clasificación o persistencia.</p>
 <p role="status">{MANUAL_SCENE_START_ENABLED?'Fixture preparado; iniciar sólo durante el slot visual autorizado.':'Inicio manual deshabilitado.'}</p>
 <button disabled={!MANUAL_SCENE_START_ENABLED} onClick={()=>setArmed(true)}>Iniciar escena autorizada</button>
 {armed&&MANUAL_SCENE_START_ENABLED&&<><div style={{display:'flex',gap:8,flexWrap:'wrap'}}><button onClick={()=>pick('')}>Todas</button>{parts.map(part=><button key={part.id} onClick={()=>pick(part.id)} aria-pressed={selected===part.id}>{part.label}</button>)}</div>
 <label>Separación<input type="range" min="0" max="100" value={separation} onChange={e=>setSeparation(Number(e.target.value))}/><output>{separation}%</output></label>
 <div>{(['iso','front','side'] as StudioView[]).map(value=><button key={value} onClick={()=>{setView(value);setReset(n=>n+1);}}>{value}</button>)}<button onClick={()=>setReplay(n=>n+1)}>Reproducir montaje</button><label><input type="checkbox" checked={interior} onChange={e=>setInterior(e.target.checked)}/>Ver interior</label><label><input type="checkbox" checked={dimensions} onChange={e=>setDimensions(e.target.checked)}/>Cotas sintéticas</label></div>
 <div style={{height:440}}><Suspense fallback={<p>Cargando escena local…</p>}><Scene presentation="client" introKey="qa-scene-r189" replay={replay} parts={parts} points={points} references={references} assessments={assessments} visible={parts.map(p=>p.id)} selected={selected} selectedPoint={point} separation={separation} interior={interior} reset={reset} cameraView={view} placing={false} showDimensions={dimensions} dimensionValues={{A1:'80',B:'90',D:'220',E:'240'}} dimensionUnits={{A1:'mm',B:'mm',D:'mm',E:'mm'}} onSelect={pick} onReference={ref=>{setSelected(ref.partId);setPoint(ref.pointId||'');}} onSurface={()=>{}} onError={setError}/></Suspense></div>
 <section aria-label="Referencia sintética seleccionada"><h2>{point||selected||'Conjunto'}</h2><p>{points.find(p=>p.id===point)?.observation||'Selecciona una referencia.'}</p>{point&&<svg viewBox="0 0 180 90" width="180" height="90" role="img" aria-label="Referencia visual sintética, no fotografía de daño"><rect width="180" height="90" fill="#eaf4f5"/><path d="M20 65 L80 20 L145 65" fill="none" stroke="#007e91" strokeWidth="3"/><text x="20" y="80" fontSize="12">QA sintético</text></svg>}</section>{error&&<p role="alert">{error}</p>}</>}
 </main>;
}
export function mountSyntheticSceneQA(host:HTMLElement){createRoot(host).render(<QA/>);}