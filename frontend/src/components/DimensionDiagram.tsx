import {useEffect,useRef,useState} from 'react';
import {Maximize2,Minus,Plus,X} from 'lucide-react';
import {dimensionDiagram,dimensionLabel,diagramAnchor,dimensionNames,type DimensionFamily} from '../../../shared/dimension-reference';
import {DialogFrame} from './DialogFrame';
import './dimension-diagram.css';

export function DimensionDiagram({piece,selectedKey='',onSelect,large=false}:{piece:DimensionFamily;selectedKey?:string;onSelect?:(key:string)=>void;large?:boolean}){
 const [zoom,setZoom]=useState(100),[expanded,setExpanded]=useState(false),viewport=useRef<HTMLDivElement>(null);
 const name=dimensionNames[piece],diagram=dimensionDiagram[piece],anchor=diagramAnchor(piece,selectedKey);
 const fit=()=>{setZoom(100);viewport.current?.scrollTo(0,0);};
 useEffect(fit,[piece]);
 const keyFor=(ref:string)=>piece==='camisa'&&ref==='B'?(selectedKey==='B'?'B':'B1'):ref;
 return <><figure className={'dimension-diagram'+(large?' dimension-diagram-large':'')} aria-label={'Esquema 2D de '+name}>
  <div className="dimension-diagram-toolbar"><strong>{name}</strong><div><button type="button" aria-label="Alejar esquema" title="Alejar" disabled={zoom<=100} onClick={()=>setZoom(value=>Math.max(100,value-50))}><Minus size={14}/></button><button type="button" onClick={fit} title="Ajustar al ancho">{zoom===100?'Ajustar':zoom+'%'}</button><button type="button" aria-label="Acercar esquema" title="Acercar" disabled={zoom>=300} onClick={()=>setZoom(value=>Math.min(300,value+50))}><Plus size={14}/></button>{!large&&<button type="button" aria-label="Ampliar esquema 2D" title="Ampliar" onClick={()=>setExpanded(true)}><Maximize2 size={14}/></button>}</div></div>
  <div ref={viewport} className="dimension-diagram-viewport" tabIndex={0} aria-label={'Imagen original de '+name}>
   <div className="dimension-diagram-canvas" style={{width:zoom+'%'}}>
    <img src={'/api/local/report-template/ot2321/assets/diagram-'+piece+(piece==='intermedio'?'.jpeg':'.png')} width={diagram.width} height={diagram.height} alt={'Esquema original de '+name} draggable={false}/>
    <svg viewBox={`0 0 ${diagram.width} ${diagram.height}`} preserveAspectRatio="xMidYMid meet" className="dimension-diagram-overlay" role="group" aria-label={'Referencias de '+name}>{diagram.labels.map(label=><g key={label.ref} role="button" tabIndex={0} aria-label={'Seleccionar '+dimensionLabel(piece,keyFor(label.ref))} aria-pressed={anchor?.ref===label.ref} onClick={()=>onSelect?.(keyFor(label.ref))} onKeyDown={event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelect?.(keyFor(label.ref));}}}><title>{dimensionLabel(piece,keyFor(label.ref))}</title><rect x={label.x-17} y={label.y-13} width={34} height={26} rx={4} vectorEffect="non-scaling-stroke"/></g>)}</svg>
   </div>
  </div>
  {selectedKey&&<figcaption>{dimensionLabel(piece,selectedKey)}{piece==='camisa'&&selectedKey==='B1'&&<span> · B en el dibujo</span>}{!anchor&&<span> · Sin rótulo en este recorte</span>}</figcaption>}
  {diagram.note&&<p className="dimension-diagram-note">{diagram.note}</p>}
 </figure>{expanded&&<DialogFrame label="Esquema 2D ampliado" onClose={()=>setExpanded(false)}><div className="modal-content dimension-diagram-dialog"><header><h2>Esquema 2D · {name}</h2><button type="button" aria-label="Cerrar esquema 2D" onClick={()=>setExpanded(false)}><X size={18}/></button></header><DimensionDiagram piece={piece} selectedKey={selectedKey} onSelect={onSelect} large/></div></DialogFrame>}</>;
}
