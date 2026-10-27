import type {ComponentProps} from 'react';
import {useState} from 'react';
import {Box} from 'lucide-react';
import type {Evaluation,EvaluationUpdate} from '../types/hpi';
import type {CylinderPiece} from '../../../shared/cylinder-viewer';
import {deferredComponent,DeferredNotice} from './DeferredFeature';
import './cylinder-button.css';
const Viewer=deferredComponent<ComponentProps<typeof import('./AssemblyViewer').default>>(()=>import('./AssemblyViewer'),(props,failed,retry)=><DeferredNotice name="el visor 3D" failed={failed} retry={retry} onClose={props.onClose}/>);
export function CylinderViewerButton({current,initialPiece,initialComponentId,onUpdate}:{current:Evaluation;initialPiece?:CylinderPiece;initialComponentId?:string;onUpdate?:(patch:EvaluationUpdate)=>void}){
 const [open,setOpen]=useState(false);
 return <><button type="button" className="outline cylinder-open" aria-label={initialComponentId?'Ver pieza en 3D':'Ver conjunto en 3D'} onClick={e=>{e.stopPropagation();setOpen(true);}}><Box size={13}/> Vista 3D</button>{open&&<Viewer current={current} initialPiece={initialPiece} initialComponentId={initialComponentId} onUpdate={onUpdate} onClose={()=>setOpen(false)}/>}</>;
}
