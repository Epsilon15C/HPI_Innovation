import {useState} from 'react';
import {Plus,X} from 'lucide-react';
import type {Evaluation} from '../types/hpi';
import {cylinderFamily} from '../../../shared/cylinder-viewer';
import {dimensionGroups,intermediateNames,isIntermediate} from '../../../shared/dimension-reference';
import {CylinderViewerButton} from './CylinderViewerButton';
import {DimensionDiagram} from './DimensionDiagram';
import {DialogFrame} from './DialogFrame';
import './dimensional-control.css';
const basePieces=['Camisa','Vástago','Tapa principal','Pistón'];
export function DimensionalControl({current,onUpdate,onPieceChange}:{onPieceChange?:(name:string)=>void;current:Evaluation;onUpdate:(changes:Partial<Evaluation>)=>void}){
 const [piece,setPiece]=useState('Camisa'),[active,setActive]=useState('A1'),[adding,setAdding]=useState(false),[newLabel,setNewLabel]=useState(''),[removing,setRemoving]=useState(false);
 const bodies=intermediateNames(current.dimensiones,current.dimensionUnits),pieces=[...basePieces,...bodies];
 const intermediate=isIntermediate(piece),family=intermediate?'intermedio':cylinderFamily(piece)||'camisa',rows=current.dimensiones?.[piece]||{},units=current.dimensionUnits?.[piece]||{},groups=dimensionGroups(family,rows,units),keys=groups.flatMap(group=>group.readings.map(row=>row.key));
 const change=(key:string,value:string)=>onUpdate({dimensiones:{...current.dimensiones,[piece]:{...rows,[key]:value}}});
 const select=(name:string)=>{onPieceChange?.(name);setPiece(name);setActive(name==='Camisa'||name==='Vástago'?'A1':'A');setAdding(false);};
 const remove=()=>{const values={...current.dimensiones},remainingUnits={...current.dimensionUnits};delete values[piece];delete remainingUnits[piece];onUpdate({dimensiones:values,dimensionUnits:remainingUnits});select('Camisa');setRemoving(false);};
 const addBody=()=>{let n=1;while(bodies.includes(n===1?'Cuerpo intermedio':'Cuerpo intermedio '+n))n++;const name=n===1?'Cuerpo intermedio':'Cuerpo intermedio '+n;onUpdate({dimensiones:{...current.dimensiones,[name]:{}}});select(name);};
 return <div className="section form-section dimensional-control"><div className="dimension-heading"><h2>Control dimensional</h2>{family!=='intermedio'&&<CylinderViewerButton current={current} initialPiece={family}/>}</div>
  <div className="dimension-piece-tabs" role="tablist" aria-label="Pieza del control dimensional">{pieces.map(name=><button type="button" key={name} role="tab" aria-selected={piece===name} onClick={()=>select(name)}>{name}<small>{Object.values(current.dimensiones?.[name]||{}).filter(v=>v.trim()).length} lecturas</small></button>)}</div>
  <div className="dimension-body-actions"><button type="button" className="add-line" onClick={addBody}><Plus size={14}/>Añadir cuerpo intermedio</button>{intermediate&&<button type="button" className="dimension-remove" onClick={()=>[...Object.values(rows),...Object.values(units)].some(v=>v.trim())?setRemoving(true):remove()}><X size={14}/>Quitar esta tabla</button>}</div>
  <DimensionDiagram piece={family} selectedKey={active} onSelect={setActive}/>
  <div className="dimension-groups">{groups.map(group=><section className="dimension-group" key={group.id} aria-label={group.title+' de '+piece}><h3>{group.title}</h3><div className="dimension-fields" style={{gridTemplateColumns:`repeat(${Math.min(4,group.readings.length)},minmax(0,1fr))`}}>{group.readings.map(row=><div className={'dimension-field'+(active===row.key?' dimension-field-active':'')} key={piece+row.key}>
   <label title={row.label}><span className="dimension-field-label"><b>{row.key.length<=3?row.key:(row.symbol?row.symbol+' ':'')+(row.additional?row.key:row.name)}</b>{row.key.length<=3&&<small>{row.symbol?row.symbol+' ':''}{row.name}</small>}</span><input aria-label={piece+' '+row.key+' valor'} value={row.value} placeholder="Sin lectura" onFocus={()=>setActive(row.key)} onChange={event=>change(row.key,event.target.value)}/></label>
   <div className="dimension-unit"><input aria-label={piece+' '+row.key+' unidad'} value={row.unit} placeholder="Unidad" title="Unidad opcional" onFocus={()=>setActive(row.key)} onChange={event=>onUpdate({dimensionUnits:{...current.dimensionUnits,[piece]:{...units,[row.key]:event.target.value}}})}/>{row.additional&&<button type="button" aria-label={'Quitar lectura '+row.key} onClick={()=>{const values={...rows},remainingUnits={...units};delete values[row.key];delete remainingUnits[row.key];onUpdate({dimensiones:{...current.dimensiones,[piece]:values},dimensionUnits:{...current.dimensionUnits,[piece]:remainingUnits}});}}><X size={13}/></button>}</div>
  </div>)}</div></section>)}</div>
  {adding?<form className="dimension-add" onSubmit={event=>{event.preventDefault();const label=newLabel.trim();if(!label||keys.includes(label))return;change(label,'');setActive(label);setNewLabel('');setAdding(false);}}><label>Nombre de la lectura<input autoFocus aria-label="Nombre de nueva lectura" value={newLabel} onChange={event=>setNewLabel(event.target.value)} placeholder="Ej.: Holgura adicional"/></label><button type="submit" disabled={!newLabel.trim()||keys.includes(newLabel.trim())}>Añadir</button><button type="button" onClick={()=>setAdding(false)}>Cancelar</button></form>:<button type="button" className="add-line" onClick={()=>setAdding(true)}><Plus size={15}/>Añadir lectura</button>}
 {removing&&<DialogFrame label="Quitar cuerpo intermedio" onClose={()=>setRemoving(false)}><div className="modal-content"><h2>Quitar {piece.toLocaleLowerCase('es-PE')}</h2><p>Se quitarán las lecturas de esta tabla del borrador.</p><div className="modal-actions"><button type="button" className="outline" onClick={()=>setRemoving(false)}>Cancelar</button><button type="button" className="primary" onClick={remove}>Quitar tabla</button></div></div></DialogFrame>}
 </div>;
}
