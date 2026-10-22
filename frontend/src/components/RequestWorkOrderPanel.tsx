import {useEffect,useState} from 'react';
import {Link2,Plus,X} from 'lucide-react';
import type {PurchaseRequest} from '../../../shared/purchase-request';
import {filterWorkOrders,workOrderLabel,type WorkOrder} from '../../../shared/work-order';
import {localJson} from '../services/customers';
import {DialogFrame} from './DialogFrame';
import {WorkOrderCreateDialog} from './ReferenceCreateDialogs';

function LinkOrderDialog({request,createFirst,hasOffers,onClose,onLinked}:{request:PurchaseRequest;createFirst:boolean;hasOffers:boolean;onClose:()=>void;onLinked:()=>void}){
 const [orders,setOrders]=useState<WorkOrder[]>([]),[query,setQuery]=useState(request.data.workOrder?.code||request.source.ot||''),[selected,setSelected]=useState(request.data.workOrder?.id||''),[creating,setCreating]=useState(createFirst),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[reload,setReload]=useState(0),[created,setCreated]=useState(false);
 useEffect(()=>{let active=true;setLoading(true);setError('');localJson('work-orders').then(rows=>{if(active)setOrders(rows);}).catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[reload]);
 const chosen=orders.find(order=>order.id===selected),matches=filterWorkOrders(orders,query);
 const save=async()=>{setBusy(true);setError('');try{await localJson('purchase-requests/'+request.id+'/work-order',{expectedRevision:request.revision,workOrderId:chosen?.id||null,workOrderRevision:chosen?.revision||null},'PUT');onLinked();}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 return <DialogFrame label="Enlazar OT" onClose={()=>{if(!busy)onClose();}}><div className="modal-content order-link-dialog">
  <header className="purchase-dialog-head"><div><h2>Enlazar OT</h2><small>{request.code} · V{request.revision}</small></div><button className="outline" disabled={busy} aria-label="Cerrar vínculo de OT" onClick={onClose}><X size={16}/></button></header>
  <fieldset disabled={busy}><input type="search" aria-label="Buscar OT para enlazar" placeholder="Buscar OT, nombre o cliente…" value={query} onChange={e=>setQuery(e.target.value)}/>
   <div className="order-link-options" role="listbox" aria-label="OT disponibles">{loading?<p>Cargando…</p>:matches.length?matches.map(order=><button type="button" role="option" aria-selected={selected===order.id} key={order.id} onClick={()=>setSelected(order.id)}><b>{workOrderLabel(order)}</b>{order.header.cliente&&<span>{order.header.cliente}</span>}</button>):<p>Sin coincidencias.</p>}</div>
   <div className="button-row"><button type="button" className="outline" onClick={()=>setCreating(true)}><Plus size={14}/> Nueva OT</button><button type="button" className="outline" aria-pressed={!selected} onClick={()=>setSelected('')}>Otro / Sin especificar</button></div>
   {chosen&&!matches.some(order=>order.id===chosen.id)&&<p className="order-link-selection">{workOrderLabel(chosen)}</p>}{created&&<p role="status">OT creada.</p>}
  </fieldset>
  {hasOffers&&<small className="supplier-sub">Las ofertas anteriores conservarán su versión.</small>}
  {error&&<p role="alert" className="saved-report-error">{error} <button className="outline" disabled={busy} onClick={onLinked}>Actualizar</button></p>}
  <footer className="purchase-dialog-actions"><button className="outline" disabled={busy} onClick={onClose}>Cancelar</button><button className="primary" disabled={busy||loading||!!selected&&!chosen||!selected&&!request.data.workOrder} onClick={()=>void save()}>{busy?'Guardando…':selected||!request.data.workOrder?'Enlazar OT':'Quitar vínculo'}</button></footer>
  {creating&&<WorkOrderCreateDialog compact initial={{code:request.source.kind==='informe'?request.source.ot:'',cliente:request.source.cliente}} onClose={()=>setCreating(false)} onCreated={order=>{setOrders(previous=>[order,...previous.filter(row=>row.id!==order.id)]);setSelected(order.id);setQuery(order.code);setCreated(true);setCreating(false);setReload(n=>n+1);}}/>}
 </div></DialogFrame>;
}
export function RequestWorkOrderPanel({request,hasOffers,onLinked}:{request:PurchaseRequest;hasOffers:boolean;onLinked:()=>void}){
 const [dialog,setDialog]=useState<'link'|'create'|null>(null),link=request.data.workOrder;
 return <><div className="request-order-panel"><div>{link?<><b>OT {link.code}</b><span>{link.name}</span></>:request.source.ot?<><b>OT {request.source.ot}</b><small>Del informe</small></>:<span>OT sin enlazar</span>}</div><div className="button-row"><button className="outline" onClick={()=>setDialog('link')}><Link2 size={14}/>{link?'Cambiar':'Enlazar OT'}</button><button className="outline" onClick={()=>setDialog('create')}><Plus size={14}/> Nueva OT</button></div></div>{dialog&&<LinkOrderDialog request={request} createFirst={dialog==='create'} hasOffers={hasOffers} onClose={()=>setDialog(null)} onLinked={()=>{setDialog(null);onLinked();}}/>}</>;
}
