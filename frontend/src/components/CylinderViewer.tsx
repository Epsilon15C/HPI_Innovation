import {useCallback,useState} from 'react';
import {X,RotateCcw} from 'lucide-react';
import type {Evaluation} from '../types/hpi';
import {cylinderPieces,cylinderPieceIds,dimensionAnchor,type CylinderPiece} from '../../../shared/cylinder-viewer';
import {DialogFrame} from './DialogFrame';
import CylinderScene from './CylinderScene';
import './cylinder-viewer.css';
import {dimensionGroups,dimensionLabel} from '../../../shared/dimension-reference';
import {DimensionDiagram} from './DimensionDiagram';

export default function CylinderViewer({current,initialPiece,onClose}:{current:Evaluation;initialPiece:CylinderPiece;initialComponentId?:string;onClose:()=>void}){
 const firstReading=(piece:CylinderPiece)=>dimensionGroups(piece,current.dimensiones?.[cylinderPieces[piece].dimensionPiece],current.dimensionUnits?.[cylinderPieces[piece].dimensionPiece]).flatMap(group=>group.readings).find(row=>row.value.trim())?.key||null;
 const [piece,setPiece]=useState(initialPiece),[dimension,setDimension]=useState<string|null>(()=>firstReading(initialPiece)),[reset,setReset]=useState(0),[mode,setMode]=useState<'3d'|'2d'>('3d'),[graphicsError,setGraphicsError]=useState(''),[retry,setRetry]=useState(0);
 const definition=cylinderPieces[piece],groups=dimensionGroups(piece,current.dimensiones?.[definition.dimensionPiece],current.dimensionUnits?.[definition.dimensionPiece]).map(group=>({...group,readings:group.readings.filter(row=>row.value.trim()||row.unit.trim())})).filter(group=>group.readings.length),rows=groups.flatMap(group=>group.readings);
 const selected=rows.find(row=>row.key===dimension),anchor=dimension?dimensionAnchor(piece,dimension):null;
 const fail=useCallback((message:string)=>setGraphicsError(message),[]);
 const selectPiece=(next:CylinderPiece)=>{setPiece(next);setDimension(firstReading(next));};
 return <DialogFrame label="Visor 3D esquemático" onClose={onClose}><div className="modal-content cylinder-viewer cylinder-compact" data-mode={mode==='2d'||graphicsError?'2d':'3d'}>
  <header className="cylinder-header"><div><h2>Vista de la pieza</h2><span className="cylinder-scale">Esquema sin escala</span></div><button type="button" className="outline" aria-label="Cerrar visor 3D" onClick={onClose}><X size={16}/></button></header>
  <div className="cylinder-simple-controls"><label>Pieza<select aria-label="Pieza del visor" value={piece} onChange={e=>selectPiece(e.target.value as CylinderPiece)}>{cylinderPieceIds.map(id=><option key={id} value={id}>{cylinderPieces[id].name}</option>)}</select></label><button type="button" className="outline" onClick={()=>setReset(value=>value+1)} title="Restablecer vista" aria-label="Restablecer vista"><RotateCcw size={15}/></button><button type="button" className="outline" onClick={()=>setMode(value=>value==='3d'?'2d':'3d')}>{mode==='3d'?'Esquema 2D':'Vista 3D'}</button></div>
  <div className="cylinder-layout"><div className="cylinder-visual"><div className="cylinder-stage" aria-label="Escena 3D del cilindro">{mode==='3d'&&!graphicsError?<CylinderScene key={retry} piece={piece} zone={definition.zones[0].id} dimension={dimension} dimensionLabel={selected?dimensionLabel(piece,selected.key)+' · '+(selected.value||'Sin lectura')+(selected.unit?' '+selected.unit:''):''} separation={0} cut={piece==='camisa'?'longitudinal':'none'} cutPosition={100} opening={180} hidden={cylinderPieceIds.filter(id=>id!==piece)} ghost={false} reset={reset} focusPiece onPick={next=>{if(next!==piece)selectPiece(next);}} onError={fail}/>:<div className="cylinder-2d">{graphicsError&&<p role="alert">No se pudo abrir el 3D.<button type="button" className="outline" onClick={()=>{setGraphicsError('');setRetry(value=>value+1);}}>Reintentar</button></p>}<DimensionDiagram piece={piece} selectedKey={dimension||''} onSelect={setDimension}/></div>}</div>{mode==='3d'&&!graphicsError&&<p className="cylinder-stage-note">Arrastra para girar · Rueda o pellizco para acercar</p>}</div>
   <aside className="cylinder-inspector"><h3>Cotas del informe</h3><div className="cylinder-reading-groups" role="group" aria-label="Cotas del visor">{groups.map(group=><section key={group.id}><h4>{group.title}</h4><div className="cylinder-readings">{group.readings.map(row=><button key={row.key} type="button" data-cota={row.key} title={row.label} aria-pressed={dimension===row.key} className={dimension===row.key?'active':''} onClick={()=>setDimension(row.key)}><b>{row.key}</b><small>{row.symbol?row.symbol+' ':''}{row.name}</small><span>{row.value||'Sin lectura'}{row.unit?' '+row.unit:''}</span></button>)}</div></section>)}</div>{!rows.length&&<p className="cylinder-empty">Sin cotas registradas.</p>}{mode==='3d'&&dimension&&!anchor&&<p className="cylinder-anchor-note">{dimension}: ubicación por revisar en el esquema 2D.</p>}</aside>
  </div><p className="cylinder-simple-note">Cotas originales · La forma y las posiciones son ilustrativas.</p>
 </div></DialogFrame>;
}
