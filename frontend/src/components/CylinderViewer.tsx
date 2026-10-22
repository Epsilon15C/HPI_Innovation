import {useCallback,useState} from 'react';
import {X,RotateCcw} from 'lucide-react';
import type {Evaluation} from '../types/hpi';
import {cylinderPieces,cylinderPieceIds,dimensionRows,dimensionAnchor,type CylinderPiece} from '../../../shared/cylinder-viewer';
import {DialogFrame} from './DialogFrame';
import CylinderScene from './CylinderScene';
import './cylinder-viewer.css';

export default function CylinderViewer({current,initialPiece,onClose}:{current:Evaluation;initialPiece:CylinderPiece;initialComponentId?:string;onClose:()=>void}){
 const firstReading=(piece:CylinderPiece)=>dimensionRows(piece,current.dimensiones?.[cylinderPieces[piece].dimensionPiece],current.dimensionUnits?.[cylinderPieces[piece].dimensionPiece]).find(row=>row.value.trim())?.key||null;
 const [piece,setPiece]=useState(initialPiece),[dimension,setDimension]=useState<string|null>(()=>firstReading(initialPiece)),[reset,setReset]=useState(0),[mode,setMode]=useState<'3d'|'2d'>('3d'),[graphicsError,setGraphicsError]=useState(''),[retry,setRetry]=useState(0);
 const definition=cylinderPieces[piece],rows=dimensionRows(piece,current.dimensiones?.[definition.dimensionPiece],current.dimensionUnits?.[definition.dimensionPiece]).filter(row=>row.value.trim()||row.unit.trim());
 const selected=rows.find(row=>row.key===dimension),anchor=dimension?dimensionAnchor(piece,dimension):null;
 const fail=useCallback((message:string)=>setGraphicsError(message),[]);
 const selectPiece=(next:CylinderPiece)=>{setPiece(next);setDimension(firstReading(next));};
 return <DialogFrame label="Visor 3D esquemático" onClose={onClose}><div className="modal-content cylinder-viewer cylinder-compact">
  <header className="cylinder-header"><div><h2>Vista de la pieza</h2><span className="cylinder-scale">Esquema sin escala</span></div><button type="button" className="outline" aria-label="Cerrar visor 3D" onClick={onClose}><X size={16}/></button></header>
  <div className="cylinder-simple-controls"><label>Pieza<select aria-label="Pieza del visor" value={piece} onChange={e=>selectPiece(e.target.value as CylinderPiece)}>{cylinderPieceIds.map(id=><option key={id} value={id}>{cylinderPieces[id].name}</option>)}</select></label><button type="button" className="outline" onClick={()=>setReset(value=>value+1)} title="Restablecer vista" aria-label="Restablecer vista"><RotateCcw size={15}/></button><button type="button" className="outline" onClick={()=>setMode(value=>value==='3d'?'2d':'3d')}>{mode==='3d'?'Esquema 2D':'Vista 3D'}</button></div>
  <div className="cylinder-layout"><div className="cylinder-visual"><div className="cylinder-stage" aria-label="Escena 3D del cilindro">{mode==='3d'&&!graphicsError?<CylinderScene key={retry} piece={piece} zone={definition.zones[0].id} dimension={dimension} dimensionLabel={selected?selected.key+' · '+(selected.value||'Sin lectura')+(selected.unit?' '+selected.unit:''):''} separation={0} cut={piece==='camisa'?'longitudinal':'none'} cutPosition={100} opening={180} hidden={cylinderPieceIds.filter(id=>id!==piece)} ghost={false} reset={reset} focusPiece onPick={next=>{if(next!==piece)selectPiece(next);}} onError={fail}/>:<div className="cylinder-2d">{graphicsError&&<p role="alert">No se pudo abrir el 3D.<button type="button" className="outline" onClick={()=>{setGraphicsError('');setRetry(value=>value+1);}}>Reintentar</button></p>}<img src={'/api/local/report-template/ot2321/assets/diagram-'+definition.diagram+'.png'} alt={'Esquema original de '+definition.name}/></div>}</div><p className="cylinder-stage-note">Arrastra para girar · Rueda o pellizco para acercar</p></div>
   <aside className="cylinder-inspector"><h3>Cotas del informe</h3><div className="cylinder-readings" role="group" aria-label="Cotas del visor">{rows.map(row=><button key={row.key} type="button" data-cota={row.key} aria-pressed={dimension===row.key} className={dimension===row.key?'active':''} onClick={()=>setDimension(row.key)}><b>{row.key}</b><span>{row.value||'Sin lectura'}</span><small>{row.unit||'Sin unidad indicada'}</small></button>)}</div>{!rows.length&&<p className="cylinder-empty">Sin cotas registradas.</p>}{dimension&&!anchor&&<p className="cylinder-anchor-note">{dimension}: ubicación por revisar en el esquema 2D.</p>}</aside>
  </div><p className="cylinder-simple-note">Cotas originales · La forma y las posiciones son ilustrativas.</p>
 </div></DialogFrame>;
}
