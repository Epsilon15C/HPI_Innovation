import {useEffect,useRef,useState} from 'react';
import {Maximize2,Minus,Plus,X} from 'lucide-react';
import {dimensionDiagram,dimensionLabel,diagramAnchor,dimensionNames,dimensionAnnotations,type DimensionFamily} from '../../../shared/dimension-reference';
import {DialogFrame} from './DialogFrame';
import './dimension-diagram.css';

type Props={piece:DimensionFamily;values?:Record<string,string>;units?:Record<string,string>;selectedKey?:string;onSelect?:(key:string)=>void;large?:boolean};
export function DimensionDiagram({piece,values={},units={},selectedKey='',onSelect,large=false}:Props){
 const [zoom,setZoom]=useState(100),[expanded,setExpanded]=useState(false),viewport=useRef<HTMLDivElement>(null);
 const name=dimensionNames[piece],diagram=dimensionDiagram[piece],anchor=diagramAnchor(piece,selectedKey),annotations=dimensionAnnotations(piece,values,units);
 const fit=()=>{setZoom(100);viewport.current?.scrollTo(0,0);};
 useEffect(fit,[piece]);
 const keyFor=(ref:string)=>piece==='camisa'&&ref==='B'?(selectedKey==='B'?'B':'B1'):ref;
 const selectKey=(event:React.KeyboardEvent,key:string)=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();onSelect?.(key);}};
 return <><figure className={'dimension-diagram'+(large?' dimension-diagram-large':'')} aria-label={'Esquema 2D de '+name}>
  <div className="dimension-diagram-toolbar"><strong>{name}</strong><div><button type="button" aria-label="Alejar esquema" title="Alejar" disabled={zoom<=100} onClick={()=>setZoom(value=>Math.max(100,value-50))}><Minus size={14}/></button><button type="button" onClick={fit} title="Ajustar al ancho">{zoom===100?'Ajustar':zoom+'%'}</button><button type="button" aria-label="Acercar esquema" title="Acercar" disabled={zoom>=300} onClick={()=>setZoom(value=>Math.min(300,value+50))}><Plus size={14}/></button>{!large&&<button type="button" aria-label="Ampliar esquema 2D" title="Ampliar" onClick={()=>setExpanded(true)}><Maximize2 size={14}/></button>}</div></div>
  <div ref={viewport} className="dimension-diagram-viewport" tabIndex={0} aria-label={'Imagen original de '+name}>
   <div className={'dimension-diagram-canvas'+(annotations.callouts.length?' has-readings':'')} style={{width:zoom+'%'}}>
    <svg viewBox={`0 ${-annotations.top} ${diagram.width} ${annotations.height}`} className="dimension-diagram-svg" role="group" aria-label={'Referencias y cotas de '+name}>
     <image href={'/api/local/report-template/ot2321/assets/diagram-'+piece+(piece==='intermedio'?'.jpeg':'.png')} x={0} y={0} width={diagram.width} height={diagram.height} preserveAspectRatio="xMidYMid meet" role="img" aria-label={'Esquema original de '+name}/>
     {diagram.labels.map(label=><g className="dimension-reference-target" key={label.ref} role="button" tabIndex={0} aria-label={'Seleccionar '+dimensionLabel(piece,keyFor(label.ref))} aria-pressed={anchor?.ref===label.ref} onClick={()=>onSelect?.(keyFor(label.ref))} onKeyDown={event=>selectKey(event,keyFor(label.ref))}><title>{dimensionLabel(piece,keyFor(label.ref))}</title><rect x={label.x-17} y={label.y-13} width={34} height={26} rx={4} vectorEffect="non-scaling-stroke"/></g>)}
     {annotations.callouts.map(row=>{const top=row.y<0,endY=top?row.y+row.height:row.y;return <g key={row.key} className="dimension-reading-callout" data-reading-key={row.key} role="button" tabIndex={0} aria-label={row.label+' · '+row.value+(row.unit?' '+row.unit:'')} aria-pressed={selectedKey===row.key} onClick={()=>onSelect?.(row.key)} onKeyDown={event=>selectKey(event,row.key)}><title>{row.label+' · '+row.value+(row.unit?' '+row.unit:'')}</title><path d={`M ${row.anchor.x} ${row.anchor.y} L ${row.x+row.width/2} ${endY}`} vectorEffect="non-scaling-stroke"/><circle cx={row.anchor.x} cy={row.anchor.y} r={2.5}/><rect x={row.x} y={row.y} width={row.width} height={row.height} rx={5} vectorEffect="non-scaling-stroke"/><text x={row.x+8} y={row.y+16} className="dimension-reading-key">{row.key}{row.symbol?' · '+row.symbol:''}</text>{row.lines.map((line,index)=><text className="dimension-reading-value" key={index} x={row.x+8} y={row.y+32+index*14}>{line}</text>)}</g>;})}
    </svg>
   </div>
  </div>
  {selectedKey&&<figcaption>{dimensionLabel(piece,selectedKey)}{values[selectedKey]?.trim()&&<> · {values[selectedKey]}{units[selectedKey]?' '+units[selectedKey]:''}</>}{piece==='camisa'&&selectedKey==='B1'&&<span> · B en el dibujo</span>}{!anchor&&<span> · Sin rótulo en este recorte</span>}</figcaption>}
  {diagram.note&&<p className="dimension-diagram-note">{diagram.note}</p>}
 </figure>{expanded&&<DialogFrame label="Esquema 2D ampliado" onClose={()=>setExpanded(false)}><div className="modal-content dimension-diagram-dialog"><header><h2>Esquema 2D · {name}</h2><button type="button" aria-label="Cerrar esquema 2D" onClick={()=>setExpanded(false)}><X size={18}/></button></header><DimensionDiagram piece={piece} values={values} units={units} selectedKey={selectedKey} onSelect={onSelect} large/></div></DialogFrame>}</>;
}
