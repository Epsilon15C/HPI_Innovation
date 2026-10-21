import {useEffect,useRef,useState} from 'react';
import {ChevronDown,Search} from 'lucide-react';
import type {Evaluation} from '../types/hpi';
import {filterWorkOrders,workOrderFields,workOrderLabel,workOrderPatch} from '../../../shared/work-order';
import type {WorkOrder} from '../../../shared/work-order';
import {localDateISO} from '../../../shared/calendar-date';
import './work-order-picker.css';
import {WorkOrderCreateDialog} from './ReferenceCreateDialogs';

export function WorkOrderPicker({current,onUpdate}:{current:Evaluation;onUpdate:(patch:Partial<Evaluation>)=>void}){
 const [rows,setRows]=useState<WorkOrder[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[reload,setReload]=useState(0);
 const [open,setOpen]=useState(false),[query,setQuery]=useState(''),[active,setActive]=useState(0),[undo,setUndo]=useState<Partial<Evaluation>|null>(null);
 const trigger=useRef<HTMLButtonElement>(null);
 const [creating,setCreating]=useState(false);
 useEffect(()=>{const abort=new AbortController();setLoading(true);setError('');fetch('/api/local/work-orders',{signal:abort.signal}).then(async r=>{if(!r.ok)throw new Error('No se pudieron cargar las OT.');return r.json();}).then(setRows).catch(e=>{if(e.name!=='AbortError')setError(e.message);}).finally(()=>{if(!abort.signal.aborted)setLoading(false);});return()=>abort.abort();},[reload]);
 useEffect(()=>{setOpen(false);setUndo(null);setQuery('');},[current.id]);
 const selected=rows.find(r=>r.id===current.workOrderId),matches=filterWorkOrders(rows,query);
 const choose=(row:WorkOrder)=>{const previous={...Object.fromEntries(workOrderFields.map(key=>[key,current[key]])),ot:current.ot,nombreOt:current.nombreOt,workOrderId:current.workOrderId,workOrderOrigin:current.workOrderOrigin,workOrderNameGenerated:current.workOrderNameGenerated,customerId:current.customerId,customerSnapshot:current.customerSnapshot,contactSnapshot:current.contactSnapshot,workOrderBulletins:current.workOrderBulletins,machineEquipmentId:current.machineEquipmentId,componentEquipmentId:current.componentEquipmentId,machineEquipmentSnapshot:current.machineEquipmentSnapshot,componentEquipmentSnapshot:current.componentEquipmentSnapshot};setUndo(previous);onUpdate(workOrderPatch(row,current.fecha||localDateISO()));setOpen(false);trigger.current?.focus();};
 const name=selected?(current.nombreOt||selected.name):current.nombreOt;
 return <div className="work-order-picker" data-work-order-picker>
   <div className="work-order-label"><b>Orden de trabajo</b><span>BD local · ERP pendiente</span></div>
   <button ref={trigger} className={'work-order-trigger'+(!current.ot?' missing':'')} type="button" aria-label="Seleccionar orden de trabajo" aria-expanded={open} aria-controls="work-order-options" onClick={()=>{setOpen(!open);setQuery('');setActive(0);}}>
     <span><strong>{current.ot?`OT ${current.ot}${name?' · '+name:''}`:loading?'Cargando órdenes…':'Seleccionar OT'}</strong><small>{current.cliente||selected?.header.cliente||'Cliente por identificar'}{(current.modelo||selected?.header.modelo)?' · '+(current.modelo||selected?.header.modelo):''}{selected?.origin==='prueba_local'?' · Datos de ensayo':''}</small></span><ChevronDown size={18}/>
   </button>
   {open&&<div className="work-order-popover"><label className="work-order-search"><Search size={16}/><input autoFocus type="search" aria-label="Buscar OT por número, nombre, cliente o equipo" placeholder="Buscar OT, nombre, cliente o equipo…" value={query} onChange={e=>{setQuery(e.target.value);setActive(0);}} onKeyDown={e=>{if(e.key==='Escape'){setOpen(false);trigger.current?.focus();}if(e.key==='ArrowDown'){e.preventDefault();setActive(i=>Math.min(i+1,matches.length-1));}if(e.key==='ArrowUp'){e.preventDefault();setActive(i=>Math.max(0,i-1));}if(e.key==='Enter'&&matches[active]){e.preventDefault();choose(matches[active]);}}}/></label>
     <div id="work-order-options" role="listbox" aria-label="Órdenes de trabajo" className="work-order-options">{loading?<p>Cargando…</p>:error?<p role="alert">{error} <button onClick={()=>setReload(n=>n+1)}>Reintentar</button></p>:matches.length?matches.map((row,i)=><button type="button" key={row.id} role="option" aria-selected={row.id===current.workOrderId} className={i===active?'active':''} onClick={()=>choose(row)}><strong>{workOrderLabel(row)}</strong><small>{row.header.cliente||'Cliente por identificar'}{row.header.modelo?' · '+row.header.modelo:''}</small></button>):<p>No hay órdenes que coincidan.</p>}</div>
     <div className="reference-actions"><button type="button" className="outline" onClick={()=>{setOpen(false);setCreating(true);}}>Agregar nueva OT</button><button type="button" className="outline" onClick={()=>{setUndo({ot:current.ot,nombreOt:current.nombreOt,workOrderId:current.workOrderId,workOrderOrigin:current.workOrderOrigin,workOrderNameGenerated:current.workOrderNameGenerated,workOrderBulletins:current.workOrderBulletins});onUpdate({ot:'',nombreOt:'',workOrderId:undefined,workOrderOrigin:undefined,workOrderNameGenerated:false,workOrderBulletins:[]});setOpen(false);trigger.current?.focus();}}>Otra / Sin especificar</button></div>
   </div>}
   {error&&!open&&<p className="work-order-error" role="alert">{error} <button onClick={()=>setReload(n=>n+1)}>Reintentar</button></p>}
   {!!current.ot&&!selected&&!loading&&<small className="work-order-unlinked">OT conservada del informe. Selecciona su registro para vincular los datos.</small>}
   {undo&&<button type="button" className="work-order-undo" onClick={()=>{onUpdate(undo);setUndo(null);}}>Deshacer selección de OT</button>}
   {creating&&<WorkOrderCreateDialog onClose={()=>{setCreating(false);trigger.current?.focus();}} onCreated={row=>{setRows(previous=>[row,...previous]);choose(row);}}/>}
 </div>;
}
