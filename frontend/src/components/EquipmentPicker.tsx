import {useEffect,useState} from 'react';
import type {Equipment,EquipmentData} from '../../../shared/equipment';
import {equipmentPatch} from '../../../shared/equipment';
import type {Evaluation} from '../types/hpi';
import {localJson} from '../services/customers';
import {EquipmentEditorDialog} from './EquipmentEditorDialog';

export function EquipmentPicker({current,onUpdate}:{current:Evaluation;onUpdate:(changes:Partial<Evaluation>)=>void}){
 const [rows,setRows]=useState<Equipment[]>([]),[error,setError]=useState(''),[creating,setCreating]=useState<EquipmentData['kind']|null>(null);
 useEffect(()=>{let active=true;localJson('equipment').then(data=>{if(active)setRows(data);}).catch(()=>{if(active)setError('No se pudo cargar la lista. Puedes completar los datos manualmente.');});return()=>{active=false;};},[]);
 const choose=(row:Equipment)=>onUpdate(equipmentPatch(row));
 return <details className="section equipment-picker" style={{padding:12}}><summary>Equipos registrados</summary>{error&&<p role="alert">{error}</p>}<div className="grid-2">{(['maquina','componente'] as const).map(kind=>{
  const id=kind==='maquina'?current.machineEquipmentId:current.componentEquipmentId,snapshot=kind==='maquina'?current.machineEquipmentSnapshot:current.componentEquipmentSnapshot;
  return <label className="field" key={kind}><span>{kind==='maquina'?'Máquina registrada':'Componente registrado'}</span><select value={id||''} onChange={e=>{if(e.target.value==='__new__'){setCreating(kind);return;}const row=rows.find(row=>row.id===e.target.value);if(row)choose(row);else onUpdate(kind==='maquina'?{machineEquipmentId:undefined,machineEquipmentSnapshot:undefined,maquinaDescripcion:'',maquinaMarca:'',maquinaModelo:'',maquinaSerie:''}:{componentEquipmentId:undefined,componentEquipmentSnapshot:undefined,descripcion:'',marca:'',modelo:'',serie:'',parte:'',aplicacion:''});}}><option value="">Otro / Sin especificar</option>{id&&!rows.some(row=>row.id===id)&&<option value={id}>{snapshot?.name||'Registro conservado'}</option>}{rows.filter(row=>row.data.kind===kind&&(!current.customerId||!row.data.customerId||row.data.customerId===current.customerId||row.id===id)).map(row=><option key={row.id} value={row.id}>{row.code} · {row.data.name}{row.data.model?' · '+row.data.model:''}</option>)}<option value="__new__">+ Agregar nuevo</option></select></label>;
 })}</div>{creating&&<EquipmentEditorDialog kind={creating} onClose={()=>setCreating(null)} onSaved={row=>{setRows(previous=>[row,...previous]);choose(row);}}/>}</details>;
}
