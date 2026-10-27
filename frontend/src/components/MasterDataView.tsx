import {useEffect,useState} from 'react';
import {Users,Boxes,ClipboardList,BookOpen,Plus,Search} from 'lucide-react';
import type {Customer} from '../../../shared/customer';
import type {WorkOrder} from '../../../shared/work-order';
import type {Equipment} from '../../../shared/equipment';
import type {CatalogEntry,CatalogKind} from '../../../shared/reference-catalog';
import {listCustomers,localJson} from '../services/customers';
import {CustomerEditorDialog} from './CustomerEditorDialog';
import {EquipmentEditorDialog} from './EquipmentEditorDialog';
import {WorkOrderEditorDialog} from './WorkOrderEditorDialog';
import {QuickCreateDialog} from './QuickCreateDialog';
import './management.css';

type Tab='clientes'|'equipos'|'ot'|'diccionarios';
const catalogLabels:Record<CatalogKind,string>={marca:'Marcas',modelo_componente:'Modelos de componente',modelo_maquina:'Modelos de máquina',descripcion_componente:'Descripciones de componente',descripcion_maquina:'Descripciones de máquina',aplicacion:'Aplicaciones'};
const searchText=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
export function MasterDataView(){
 const [tab,setTab]=useState<Tab>('clientes'),[query,setQuery]=useState(''),[customers,setCustomers]=useState<Customer[]>([]),[orders,setOrders]=useState<WorkOrder[]>([]),[equipment,setEquipment]=useState<Equipment[]>([]),[catalog,setCatalog]=useState<CatalogEntry[]>([]),[kind,setKind]=useState<CatalogKind>('marca'),[loading,setLoading]=useState(true),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [customerEditor,setCustomerEditor]=useState<Customer|null|false>(false),[equipmentEditor,setEquipmentEditor]=useState<Equipment|null|false>(false),[orderEditor,setOrderEditor]=useState<WorkOrder|null|false>(false),[catalogEditor,setCatalogEditor]=useState<CatalogEntry|null|false>(false);
 const refresh=async()=>{setLoading(true);setError('');try{const [c,o,e,d]=await Promise.all([listCustomers(),localJson('work-orders'),localJson('equipment'),localJson('catalog')]);setCustomers(c);setOrders(o);setEquipment(e);setCatalog(d);}catch(e){setError((e as Error).message);}finally{setLoading(false);}};
 useEffect(()=>{void refresh();},[]);
 const saved=()=>{setMessage('Cambios guardados. Los informes anteriores conservan sus datos.');void refresh();};
 const matches=(...values:unknown[])=>searchText(values.join(' ')).includes(searchText(query.trim()));
 const tabs=[{id:'clientes' as const,label:'Clientes',icon:Users,count:customers.length},{id:'equipos' as const,label:'Equipos',icon:Boxes,count:equipment.length},{id:'ot' as const,label:'Órdenes de trabajo',icon:ClipboardList,count:orders.length},{id:'diccionarios' as const,label:'Diccionarios',icon:BookOpen,count:catalog.length}];
 const add=()=>tab==='clientes'?setCustomerEditor(null):tab==='equipos'?setEquipmentEditor(null):tab==='ot'?setOrderEditor(null):setCatalogEditor(null);
 const filteredCustomers=customers.filter(c=>matches(c.code,c.data.name,c.data.ruc,...c.data.contacts.map(c=>c.name)));
 const filteredEquipment=equipment.filter(e=>matches(e.code,e.data.name,e.data.brand,e.data.model,e.data.serial,e.data.customerTag,customers.find(c=>c.id===e.data.customerId)?.data.name));
 const filteredOrders=orders.filter(o=>matches(o.code,o.name,o.header.cliente,o.header.modelo));
 const filteredCatalog=catalog.filter(c=>c.kind===kind&&matches(c.value,c.brand));
 return <div className="management-view"><div className="page-head"><div><h1>Gestión de datos</h1><p>Organiza clientes, equipos y datos frecuentes para completar tus informes.</p></div><button className="outline" disabled={loading} onClick={()=>void refresh()}>Actualizar</button></div>
 <div className="management-tabs" role="tablist" aria-label="Datos a gestionar">{tabs.map(item=><button key={item.id} role="tab" aria-selected={tab===item.id} onClick={()=>{setTab(item.id);setQuery('');setMessage('');}}><item.icon size={20}/><span>{item.label}</span><b>{item.count}</b></button>)}</div>
 <section className="section management-list"><div className="management-toolbar"><label className="management-search"><Search size={17}/><input type="search" aria-label={'Buscar en '+tabs.find(t=>t.id===tab)?.label.toLowerCase()} placeholder="Buscar por código, nombre o detalle…" value={query} onChange={e=>setQuery(e.target.value)}/></label>{tab==='diccionarios'&&<label className="field management-kind"><span>Tipo de dato</span><select value={kind} onChange={e=>setKind(e.target.value as CatalogKind)}>{Object.entries(catalogLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}<button className="primary" onClick={add}><Plus size={17}/>{tab==='clientes'?'Nuevo cliente':tab==='equipos'?'Nuevo equipo':tab==='ot'?'Nueva OT':'Agregar valor'}</button></div>
 {message&&<p role="status" className="management-message">{message}</p>}{error&&<p role="alert" className="saved-report-error">{error}</p>}{loading?<p>Cargando datos…</p>:<div className="table-wrap"><table><thead><tr>{(tab==='clientes'?['CÓDIGO','CLIENTE','CONTACTOS','']:tab==='equipos'?['CÓDIGO','EQUIPO','CLIENTE','IDENTIFICACIÓN','']:tab==='ot'?['OT','NOMBRE','CLIENTE','BOLETINES','']:['VALOR','MARCA','ORIGEN','']).map((label,i)=><th key={i}>{label}</th>)}</tr></thead><tbody>
 {tab==='clientes'&&filteredCustomers.map(customer=><tr key={customer.id}><td><b>{customer.code}</b></td><td><b>{customer.data.name}</b><small>{customer.data.ruc?'RUC '+customer.data.ruc:'RUC sin especificar'}</small>{customer.data.address&&<small>{customer.data.address}</small>}{!!customer.data.customFields?.length&&<small>{customer.data.customFields.length} campos adicionales</small>}</td><td>{customer.data.contacts.length?<>{customer.data.contacts[0].name}{customer.data.contacts.length>1&&<small>+{customer.data.contacts.length-1} contactos</small>}</>:'Sin contactos'}</td><td><button className="outline" aria-label={'Editar cliente '+customer.code} onClick={()=>setCustomerEditor(customer)}>Editar</button></td></tr>)}
 {tab==='equipos'&&filteredEquipment.map(row=><tr key={row.id}><td><b>{row.code}</b></td><td><b>{row.data.name}</b><small>{row.data.kind==='maquina'?'Máquina / equipo':'Componente'} · {row.data.brand} {row.data.model}</small>{row.data.sourceOt&&<small>OT de referencia: {row.data.sourceOt}</small>}</td><td>{customers.find(c=>c.id===row.data.customerId)?.data.name||'Sin cliente vinculado'}</td><td>{row.data.serial||row.data.customerTag||'Sin especificar'}</td><td><button className="outline" aria-label={'Editar equipo '+row.code} onClick={()=>setEquipmentEditor(row)}>Editar</button></td></tr>)}
 {tab==='ot'&&filteredOrders.map(order=><tr key={order.id}><td><b>{order.code}</b></td><td>{order.name}</td><td>{order.header.cliente||'Sin especificar'}</td><td>{order.bulletins?.length||0}</td><td><button className="outline" aria-label={'Editar OT '+order.code} onClick={()=>setOrderEditor(order)}>Editar</button></td></tr>)}
 {tab==='diccionarios'&&filteredCatalog.map(entry=><tr key={entry.id}><td><b>{entry.value}</b></td><td>{entry.brand||'Sin especificar'}</td><td>{entry.origin==='manual'?'Agregado manualmente':'De informes'}{entry.sourceOts.length>0&&<small>{entry.sourceOts.length} OT de referencia</small>}</td><td><button className="outline" aria-label={'Editar valor '+entry.value} onClick={()=>setCatalogEditor(entry)}>Editar</button></td></tr>)}
 {(tab==='clientes'&&!filteredCustomers.length||tab==='equipos'&&!filteredEquipment.length||tab==='ot'&&!filteredOrders.length||tab==='diccionarios'&&!filteredCatalog.length)&&<tr><td colSpan={5}><div className="management-empty"><b>{query?'No hay coincidencias':'Aún no hay registros'}</b><p>{query?'Prueba con otro código o nombre.':'Agrega un registro para reutilizar sus datos al crear informes.'}</p></div></td></tr>}
 </tbody></table></div>}</section>
 {customerEditor!==false&&<CustomerEditorDialog customer={customerEditor||undefined} onClose={()=>setCustomerEditor(false)} onSaved={saved}/>}
 {equipmentEditor!==false&&<EquipmentEditorDialog equipment={equipmentEditor||undefined} onClose={()=>setEquipmentEditor(false)} onSaved={saved}/>}
 {orderEditor!==false&&<WorkOrderEditorDialog order={orderEditor||undefined} onClose={()=>setOrderEditor(false)} onSaved={saved}/>}
 {catalogEditor!==false&&<QuickCreateDialog saveLabel="Guardar cambios" title={catalogEditor?'Editar valor del diccionario':'Agregar valor · '+catalogLabels[kind]} fields={[{key:'value',label:'Valor',value:catalogEditor?.value||'',required:true},...((catalogEditor?.kind||kind).startsWith('modelo_')?[{key:'brand',label:'Marca',value:catalogEditor?.brand||''}]:[])]} onClose={()=>setCatalogEditor(false)} onSave={async values=>{if(catalogEditor)await localJson('catalog/'+catalogEditor.id,{expectedRevision:catalogEditor.revision||1,value:values.value,brand:values.brand||''},'PUT');else await localJson('catalog',{kind,value:values.value,brand:values.brand||''});saved();}}/>}
 </div>;
}
