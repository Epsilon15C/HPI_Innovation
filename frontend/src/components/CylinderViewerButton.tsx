import {lazy,Suspense,useState} from 'react';
import {Box} from 'lucide-react';
import type {Evaluation,EvaluationUpdate} from '../types/hpi';
import type {CylinderPiece} from '../../../shared/cylinder-viewer';
import {DialogFrame} from './DialogFrame';
import './cylinder-button.css';
const Viewer=lazy(()=>import('./AssemblyViewer'));
export function CylinderViewerButton({current,initialPiece,initialComponentId,onUpdate}:{current:Evaluation;initialPiece?:CylinderPiece;initialComponentId?:string;onUpdate?:(patch:EvaluationUpdate)=>void}){
 const [open,setOpen]=useState(false);
 return <><button type="button" className="outline cylinder-open" aria-label={initialComponentId?'Ver pieza en 3D':'Ver conjunto en 3D'} onClick={e=>{e.stopPropagation();setOpen(true);}}><Box size={13}/> Vista 3D</button>{open&&<Suspense fallback={<DialogFrame label="Cargando visor 3D" onClose={()=>setOpen(false)}><div className="modal-content"><p>Cargando visor…</p><button type="button" onClick={()=>setOpen(false)}>Cerrar</button></div></DialogFrame>}><Viewer current={current} initialPiece={initialPiece} initialComponentId={initialComponentId} onUpdate={onUpdate} onClose={()=>setOpen(false)}/></Suspense>}</>;
}
