import {useEffect,useState} from 'react';
import {emptyEquipment,type Equipment,type EquipmentData} from '../../../shared/equipment';
import type {Customer} from '../../../shared/customer';
import type {WorkOrder} from '../../../shared/work-order';
import {localJson,listCustomers} from '../services/customers';
import {ManagementEditor,ManagementField,CustomFieldsEditor} from './ManagementEditor';
import {CustomerCreateDialog,WorkOrderCreateDialog} from './ReferenceCreateDialogs';
import {useReferenceCatalog} from './useReferenceCatalog';
import {CatalogField} from './CatalogField';

export function EquipmentEditorDialog({equipment,kind,onClose,onSaved}:{equipment?:Equipment;kind?:EquipmentData['kind'];onClose:()=>void;onSaved:(equipment:Equipment)=>void}){
 const [id]=useState(()=>equipment?.id||crypto.randomUUID()),[data,setData]=useState<EquipmentData>(()=>structuredClone(equipment?.data||{...emptyEquipment(),kind:kind||'maquina'}));
 const [customers,setCustomers]=useState<Customer[]>([]),[orders,setOrders]=useState<WorkOrder[]>([]),[error,setError]=useState(''),[addingCustomer,setAddingCustomer]=useState(false);const catalog=useReferenceCatalog();
 const [addingOrder,setAddingOrder]=useState(false);
 useEffect(()=>{let alive=true;Promise.all([listCustomers(),localJson('work-orders')]).then(([c,o])=>{if(alive){setCustomers(c);setOrders(o);}}).catch(()=>{if(alive)setError('No se pudieron cargar las opciones. Puedes completar los datos manualmente.');});return()=>{alive=false;};},[]);
 const loadOrder=(code:string)=>{const order=orders.find(row=>row.code===code);if(!order){setData({...data,sourceOt:''});return;}const h=order.header;setData({...data,sourceOt:code,customerId:order.customerId||null,...(data.kind==='maquina'?{name:h.maquinaDescripcion||'',brand:h.maquinaMarca||'',model:h.maquinaModelo||'',serial:h.maquinaSerie||''}:{name:h.descripcion||'',brand:h.marca||'',model:h.modelo||'',serial:h.serie||'',partNumber:h.parte||'',application:h.aplicacion||''})});};
 return <ManagementEditor title={equipment?'Editar equipo · '+equipment.code:'Nuevo equipo'} onClose={onClose} onSave={async()=>onSaved(await localJson('equipment/'+id,{expectedRevision:equipment?.revision||0,data},'PUT'))}>
  {error&&<p role="alert">{error}</p>}<div className="grid-2"><label className="field"><span>Tipo de registro</span><select value={data.kind} onChange={e=>setData({...data,kind:e.target.value as EquipmentData['kind']})}><option value="maquina">Máquina / equipo</option><option value="componente">Componente</option></select></label><label className="field"><span>Rellenar desde OT (opcional)</span><select value={data.sourceOt} onChange={e=>e.target.value==="__new__"?setAddingOrder(true):loadOrder(e.target.value)}><option value="">Otra / Sin especificar</option>{orders.map(order=><option key={order.id} value={order.code}>OT {order.code} · {order.name}</option>)}<option value="__new__">+ Agregar nueva OT</option></select></label><ManagementField label="Nombre del equipo" required value={data.name} onChange={name=>setData({...data,name})}/><label className="field"><span>Cliente</span><select value={data.customerId||''} onChange={e=>e.target.value==='__new__'?setAddingCustomer(true):setData({...data,customerId:e.target.value||null})}><option value="">Otro / Sin especificar</option>{customers.map(customer=><option key={customer.id} value={customer.id}>{customer.data.name}</option>)}<option value="__new__">+ Agregar nuevo cliente</option></select></label>
  <CatalogField label="Marca del equipo" kind="marca" value={data.brand||''} onChange={brand=>setData({...data,brand})} catalog={catalog} placeholder="Marca" required={false} wide={false}/><CatalogField label="Modelo del equipo" kind={data.kind==='maquina'?'modelo_maquina':'modelo_componente'} brand={data.brand} value={data.model||''} onChange={model=>setData({...data,model})} catalog={catalog} placeholder="Modelo" required={false} wide={false}/>
  {(['serial','partNumber','application','customerTag'] as const).map(key=><ManagementField key={key} label={{serial:'Número de serie',partNumber:'Número de parte',application:'Aplicación',customerTag:'Identificación del cliente'}[key]} value={data[key]||''} onChange={value=>setData({...data,[key]:value})}/>)}</div>
  {data.sourceOt&&<p className="subtle">Datos de la OT {data.sourceOt}. Revisa la identificación física antes de usar el registro.</p>}
  <label className="field management-notes"><span>Notas</span><textarea rows={3} maxLength={4000} value={data.notes||''} onChange={e=>setData({...data,notes:e.target.value})}/></label><CustomFieldsEditor fields={data.customFields||[]} onChange={customFields=>setData({...data,customFields})}/>
  {addingCustomer&&<CustomerCreateDialog onClose={()=>setAddingCustomer(false)} onCreated={customer=>{setCustomers(previous=>[customer,...previous]);setData({...data,customerId:customer.id});}}/>}
  {addingOrder&&<WorkOrderCreateDialog onClose={()=>setAddingOrder(false)} onCreated={order=>{setOrders(previous=>[order,...previous]);setData({...data,sourceOt:order.code});}}/>}
 </ManagementEditor>;
}
