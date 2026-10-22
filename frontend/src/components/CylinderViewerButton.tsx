import {lazy,Suspense,useState} from 'react';
import {Box} from 'lucide-react';
import type {Evaluation} from '../types/hpi';
import type {CylinderPiece} from '../../../shared/cylinder-viewer';
import {DialogFrame} from './DialogFrame';
import './cylinder-button.css';
const Viewer=lazy(()=>import('./CylinderViewer'));
export function CylinderViewerButton({current,initialPiece='camisa',initialComponentId}:{current:Evaluation;initialPiece?:CylinderPiece;initialComponentId?:string}){
 const [open,setOpen]=useState(false);
 return <><button type="button" className="outline cylinder-open" aria-label="Ver pieza en 3D" onClick={e=>{e.stopPropagation();setOpen(true);}}><Box size={13}/> Vista 3D</button>{open&&<Suspense fallback={<DialogFrame label="Cargando visor 3D" onClose={()=>setOpen(false)}><div className="modal-content"><p>Cargando visor…</p><button type="button" onClick={()=>setOpen(false)}>Cerrar</button></div></DialogFrame>}><Viewer current={current} initialPiece={initialPiece} initialComponentId={initialComponentId} onClose={()=>setOpen(false)}/></Suspense>}</>;
}
