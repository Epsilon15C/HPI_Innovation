import {useEffect,useRef,useState} from 'react';
import {Maximize2,Minus,Plus,X} from 'lucide-react';
import {dimensionDiagram,dimensionLabel,diagramAnchor,dimensionNames,dimensionAnnotations,assessDimensionReadings,type DimensionFamily} from '../../../shared/dimension-reference';
import {DialogFrame} from './DialogFrame';
import './dimension-diagram.css';

type Props={piece:DimensionFamily;values?:Record<string,string>;units?:Record<string,string>;selectedKey?:string;onSelect?:(key:string)=>void;large?:boolean;assetBase?:string};
export function DimensionDiagram({piece,values={},units={},selectedKey='',onSelect,large=false,assetBase='/api/local/report-template/ot2321/assets/'}:Props){
 const [failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0),[zoom,setZoom]=useState(100),[expanded,setExpanded]=useState(false),viewport=useRef<HTMLDivElement>(null);
 const name=dimensionNames[piece],diagram=dimensionDiagram[piece],anchor=diagramAnchor(piece,selectedKey),annotations=dimensionAnnotations(piece,values,units),assessment=assessDimensionReadings(piece,values,units)[selectedKey];
 const fit=()=>{setZoom(100);viewport.current?.scrollTo(0,0);};
 useEffect(()=>{fit();setFailed(false);},[piece,assetBase]);
 const keyFor=(ref:string)=>piece==='camisa'&&ref==='B'?(selectedKey==='B'?'B':'B1'):ref;
 const selectKey=(event:React.KeyboardEvent,key:string)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelect?.(key);}};
 return <><figure className={'dimension-diagram'+(large?' dimension-diagram-large':'')} aria-label={'Esquema 2D de '+name}>
  <div className="dimension-diagram-toolbar"><strong>{name}</strong><div><button type="button" aria-label="Alejar esquema" title="Alejar" disabled={zoom<=100} onClick={()=>setZoom(value=>Math.max(100,value-50))}><Minus size={14}/></button><button type="button" onClick={fit} title="Ajustar al ancho">{zoom===100?'Ajustar':zoom+'%'}</button><button type="button" aria-label="Acercar esquema" title="Acercar" disabled={zoom>=300} onClick={()=>setZoom(value=>Math.min(300,value+50))}><Plus size={14}/></button>{!large&&<button type="button" aria-label="Ampliar esquema 2D" title="Ampliar" onClick={()=>setExpanded(true)}><Maximize2 size={14}/></button>}</div></div>
  {failed&&<p className="dimension-diagram-error" role="alert">No se pudo cargar el dibujo de {name}. <button type="button" onClick={()=>{setFailed(false);setAttempt(n=>n+1);}}>Reintentar dibujo</button></p>}
  <div ref={viewport} className="dimension-diagram-viewport" tabIndex={0} aria-label={'Imagen original de '+name}>
   <div className={'dimension-diagram-canvas'+(annotations.readings.length?' has-readings':'')} style={{width:zoom+'%'}}>
    <svg viewBox={`0 0 ${diagram.width} ${diagram.height}`} className="dimension-diagram-svg" role="group" aria-label={'Referencias y cotas de '+name}>
     <image key={attempt} onLoad={()=>setFailed(false)} onError={()=>setFailed(true)} href={assetBase+'diagram-'+piece+(piece==='intermedio'?'.jpeg':'.png')} x={0} y={0} width={diagram.width} height={diagram.height} preserveAspectRatio="xMidYMid meet" role="img" aria-label={'Esquema original de '+name}/>
     {diagram.labels.map(label=><g className="dimension-reference-target" key={label.ref} role="button" tabIndex={0} aria-label={'Seleccionar '+dimensionLabel(piece,keyFor(label.ref))} aria-pressed={anchor?.ref===label.ref} onClick={()=>onSelect?.(keyFor(label.ref))} onKeyDown={event=>selectKey(event,keyFor(label.ref))}><title>{dimensionLabel(piece,keyFor(label.ref))}</title><rect x={label.x-17} y={label.y-13} width={34} height={26} rx={4} vectorEffect="non-scaling-stroke"/></g>)}
     {annotations.readings.map(row=><g key={row.key} className="dimension-reading-inline" data-status={row.status} data-reading-key={row.key} role="button" tabIndex={0} aria-label={row.label+' · '+row.value+(row.displayUnit?' '+row.displayUnit:'')+(row.message?' · '+row.message:'')} aria-pressed={selectedKey===row.key} transform={`translate(${row.x} ${row.y}) rotate(${row.rotation})`} onClick={()=>onSelect?.(row.key)} onKeyDown={event=>selectKey(event,row.key)}><title>{row.label+' · '+row.value+(row.displayUnit?' '+row.displayUnit:'')+(row.message?' · '+row.message:'')}</title><text fontSize={row.fontSize} textAnchor={row.textAnchor} y={row.lines.length>1?-(row.fontSize+2)/2:0}>{row.lines.map((line,index)=><tspan key={index} x={0} dy={index?row.fontSize+2:0}>{line}</tspan>)}</text></g>)}
    </svg>
   </div>
  </div>
  {selectedKey&&<figcaption>{dimensionLabel(piece,selectedKey)}{values[selectedKey]?.trim()&&<> · {values[selectedKey]}{units[selectedKey]?' '+units[selectedKey]:''}</>}{piece==='camisa'&&selectedKey==='B1'&&<span> · B en el dibujo</span>}{!anchor&&<span> · Sin rótulo en este recorte</span>}{assessment?.message&&<span className={'dimension-caption-'+assessment.status}> · {assessment.message}</span>}</figcaption>}
  {diagram.note&&<p className="dimension-diagram-note">{diagram.note}</p>}
 </figure>{expanded&&<DialogFrame label="Esquema 2D ampliado" onClose={()=>setExpanded(false)}><div className="modal-content dimension-diagram-dialog"><header><h2>Esquema 2D · {name}</h2><button type="button" aria-label="Cerrar esquema 2D" onClick={()=>setExpanded(false)}><X size={18}/></button></header><DimensionDiagram assetBase={assetBase} piece={piece} values={values} units={units} selectedKey={selectedKey} onSelect={onSelect} large/></div></DialogFrame>}</>;
}
