import {useState} from 'react';
import {Plus,X} from 'lucide-react';
import type {Evaluation} from '../types/hpi';
import {cylinderFamily,dimensionKeys} from '../../../shared/cylinder-viewer';
import {CylinderViewerButton} from './CylinderViewerButton';
import './dimensional-control.css';
const pieces=['Camisa','Vástago','Tapa principal','Pistón'];
const diagrams=['camisa','vastago','tapa','piston'];
const keysFor=(piece:string)=>dimensionKeys(cylinderFamily(piece)||'camisa');
export function DimensionalControl({current,onUpdate}:{current:Evaluation;onUpdate:(changes:Partial<Evaluation>)=>void}){
 const [piece,setPiece]=useState('Camisa'),[adding,setAdding]=useState(false),[newLabel,setNewLabel]=useState('');
 const rows=current.dimensiones?.[piece]||{},units=current.dimensionUnits?.[piece]||{},keys=Array.from(new Set([...keysFor(piece),...Object.keys(rows)]));
 const change=(key:string,value:string)=>onUpdate({dimensiones:{...current.dimensiones,[piece]:{...rows,[key]:value}}});
 const extra=(key:string)=>!keysFor(piece).includes(key);
 return <div className="section form-section dimensional-control"><div className="dimension-heading"><h2>6. Control dimensional</h2><CylinderViewerButton current={current} initialPiece={cylinderFamily(piece)||'camisa'}/></div>
   <div className="dimension-piece-tabs" role="tablist" aria-label="Pieza del control dimensional">{pieces.map(name=><button key={name} role="tab" aria-selected={piece===name} onClick={()=>{setPiece(name);setAdding(false);}}>{name}<small>{Object.values(current.dimensiones?.[name]||{}).filter(v=>v.trim()).length} lecturas</small></button>)}</div>
   <figure className="dimension-reference"><img src={'/api/local/report-template/ot2321/assets/diagram-'+diagrams[pieces.indexOf(piece)]+'.png'} alt={'Esquema de referencia · '+piece}/><figcaption>Referencia del formato original. Cada casilla es independiente.</figcaption></figure>
   <div className="dimension-readings"><div className="dimension-reading-head"><b>Referencia</b><b>Valor literal</b><b>Unidad</b><span/></div>{keys.map(key=><div className="dimension-reading" key={piece+key}><span>{key}</span><input aria-label={piece+' '+key+' valor'} value={rows[key]||''} placeholder="Sin lectura" onChange={e=>change(key,e.target.value)}/><input aria-label={piece+' '+key+' unidad'} value={units[key]||''} placeholder="Opcional" onChange={e=>onUpdate({dimensionUnits:{...current.dimensionUnits,[piece]:{...units,[key]:e.target.value}}})}/>{extra(key)?<button aria-label={'Quitar lectura '+key} onClick={()=>{const values={...rows},remainingUnits={...units};delete values[key];delete remainingUnits[key];onUpdate({dimensiones:{...current.dimensiones,[piece]:values},dimensionUnits:{...current.dimensionUnits,[piece]:remainingUnits}});}}><X size={14}/></button>:<span/>}</div>)}</div>
   {adding?<form className="dimension-add" onSubmit={e=>{e.preventDefault();const label=newLabel.trim();if(!label||keys.includes(label))return;change(label,'');setNewLabel('');setAdding(false);}}><label>Nombre de la lectura<input autoFocus aria-label="Nombre de nueva lectura" value={newLabel} onChange={e=>setNewLabel(e.target.value)} placeholder="Ej.: Holgura adicional"/></label><button type="submit" disabled={!newLabel.trim()||keys.includes(newLabel.trim())}>Añadir</button><button type="button" onClick={()=>setAdding(false)}>Cancelar</button></form>:<button className="add-line" onClick={()=>setAdding(true)}><Plus size={15}/>Añadir lectura</button>}
   <p className="subtle">Se conservan los valores tal como los escribes. La unidad es opcional; no se calculan tolerancias ni conformidad.</p>
 </div>;
}
