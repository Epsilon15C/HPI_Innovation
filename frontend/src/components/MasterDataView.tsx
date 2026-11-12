import {useEffect,useState} from 'react';
import {Users,ClipboardList,Wrench,Truck,Plus,Search} from 'lucide-react';
import type {Customer} from '../../../shared/customer';
import type {WorkOrder} from '../../../shared/work-order';
import {filterComponentCatalog,type HydraulicComponent} from '../../../shared/component-catalog';
import {filterMachineCatalog,type MachineCatalogItem} from '../../../shared/machine-catalog';
import {listCustomers,localJson} from '../services/customers';
import {listComponentCatalog} from '../services/componentCatalog';
import {listMachineCatalog} from '../services/machineCatalog';
import {CustomerEditorDialog} from './CustomerEditorDialog';
import {WorkOrderEditorDialog} from './WorkOrderEditorDialog';
import {ComponentCatalogEditorDialog} from './ComponentCatalogDialogs';
import {MachineCatalogEditorDialog} from './MachineCatalogDialogs';
import './management.css';

type Tab='clientes'|'ot'|'componentes'|'equipos';
const searchText=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
export function MasterDataView(){
 const [tab,setTab]=useState<Tab>('clientes'),[query,setQuery]=useState(''),[customers,setCustomers]=useState<Customer[]>([]),[orders,setOrders]=useState<WorkOrder[]>([]),[components,setComponents]=useState<HydraulicComponent[]>([]),[machines,setMachines]=useState<MachineCatalogItem[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [customerEditor,setCustomerEditor]=useState<Customer|null|false>(false),[orderEditor,setOrderEditor]=useState<WorkOrder|null|false>(false),[componentEditor,setComponentEditor]=useState<HydraulicComponent|null|false>(false),[machineEditor,setMachineEditor]=useState<MachineCatalogItem|null|false>(false);
 const refresh=async()=>{setLoading(true);setError('');try{const [c,o,comp,mach]=await Promise.all([listCustomers(),localJson('work-orders'),listComponentCatalog(),listMachineCatalog()]);setCustomers(c);setOrders(o);setComponents(comp);setMachines(mach);}catch(e){setError((e as Error).message);}finally{setLoading(false);}};
 useEffect(()=>{void refresh();},[]);
 const saved=()=>{setMessage('Cambios guardados. Los informes anteriores conservan sus datos.');void refresh();};
 const matches=(...values:unknown[])=>searchText(values.join(' ')).includes(searchText(query.trim()));
 const tabs=[{id:'clientes' as const,label:'Clientes',icon:Users,count:customers.length},{id:'ot' as const,label:'Órdenes de trabajo',icon:ClipboardList,count:orders.length},{id:'componentes' as const,label:'Componentes',icon:Wrench,count:components.length},{id:'equipos' as const,label:'Equipos',icon:Truck,count:machines.length}];
 const add=()=>tab==='clientes'?setCustomerEditor(null):tab==='ot'?setOrderEditor(null):tab==='componentes'?setComponentEditor(null):setMachineEditor(null);
 const filteredCustomers=customers.filter(c=>matches(c.code,c.data.name,c.data.atencion,...c.data.contacts.map(c=>c.name)));
 const filteredOrders=orders.filter(o=>matches(o.code,o.name,o.header.cliente,o.header.modelo));
 const filteredComponents=filterComponentCatalog(components,query);
 const filteredMachines=filterMachineCatalog(machines,query);
 return <div className="management-view"><div className="page-head"><div><h1>Gestión de datos</h1><p>Organiza clientes, órdenes de trabajo, componentes hidráulicos y equipos para completar tus informes.</p></div><button className="outline" disabled={loading} onClick={()=>void refresh()}>Actualizar</button></div>
 <div className="management-tabs" role="tablist" aria-label="Datos a gestionar">{tabs.map(item=><button key={item.id} role="tab" aria-selected={tab===item.id} onClick={()=>{setTab(item.id);setQuery('');setMessage('');}}><item.icon size={20}/><span>{item.label}</span><b>{item.count}</b></button>)}</div>
 <section className="section management-list"><div className="management-toolbar"><label className="management-search"><Search size={17}/><input type="search" aria-label={'Buscar en '+tabs.find(t=>t.id===tab)?.label.toLowerCase()} placeholder="Buscar por código, nombre o detalle…" value={query} onChange={e=>setQuery(e.target.value)}/></label><button className="primary" onClick={add}><Plus size={17}/>{tab==='clientes'?'Nuevo cliente':tab==='ot'?'Nueva OT':tab==='componentes'?'Nuevo componente':'Nuevo equipo'}</button></div>
 {message&&<p role="status" className="management-message">{message}</p>}{error&&<p role="alert" className="saved-report-error">{error}</p>}{loading?<p>Cargando datos…</p>:<div className="table-wrap"><table><thead><tr>{(tab==='clientes'?['CÓDIGO','CLIENTE / RAZÓN SOCIAL','ATENCIÓN SR.','']:tab==='ot'?['OT','NOMBRE','CLIENTE','BOLETINES','']:tab==='componentes'?['CÓDIGO','COMPONENTE','MARCA / MODELO','N° PARTE / APLICACIÓN','']:['CÓDIGO','DESCRIPCIÓN DE LA MÁQUINA','MARCA','MODELO','']).map((label,i)=><th key={i}>{label}</th>)}</tr></thead><tbody>
 {tab==='clientes'&&filteredCustomers.map(customer=><tr key={customer.id}><td><b>{customer.code}</b></td><td><b>{customer.data.name}</b>{!!customer.data.customFields?.length&&<small>{customer.data.customFields.length} campos adicionales</small>}</td><td>{customer.data.atencion||customer.data.contacts[0]?.name||'Sin especificar'}</td><td><button className="outline" aria-label={'Editar cliente '+customer.code} onClick={()=>setCustomerEditor(customer)}>Editar</button></td></tr>)}
 {tab==='ot'&&filteredOrders.map(order=><tr key={order.id}><td><b>{order.code}</b></td><td>{order.name}</td><td>{order.header.cliente||'Sin especificar'}</td><td>{order.bulletins?.length||0}</td><td><button className="outline" aria-label={'Editar OT '+order.code} onClick={()=>setOrderEditor(order)}>Editar</button></td></tr>)}
 {tab==='componentes'&&filteredComponents.map(component=><tr key={component.id}><td><b>{component.code}</b></td><td><b>{component.data.descripcion}</b></td><td>{[component.data.marca,component.data.modelo].filter(Boolean).join(' · ')||'Sin especificar'}</td><td>{[component.data.parte?'N/P '+component.data.parte:'',component.data.aplicacion].filter(Boolean).join(' · ')||'Sin especificar'}</td><td><button className="outline" aria-label={'Editar componente '+component.code} onClick={()=>setComponentEditor(component)}>Editar</button></td></tr>)}
 {tab==='equipos'&&filteredMachines.map(machine=><tr key={machine.id}><td><b>{machine.code}</b></td><td><b>{machine.data.descripcion}</b></td><td>{machine.data.marca}</td><td>{machine.data.modelo}</td><td><button className="outline" aria-label={'Editar equipo '+machine.code} onClick={()=>setMachineEditor(machine)}>Editar</button></td></tr>)}
 {(tab==='clientes'&&!filteredCustomers.length||tab==='ot'&&!filteredOrders.length||tab==='componentes'&&!filteredComponents.length||tab==='equipos'&&!filteredMachines.length)&&<tr><td colSpan={5}><div className="management-empty"><b>{query?'No hay coincidencias':'Aún no hay registros'}</b><p>{query?'Prueba con otro código o nombre.':'Agrega un registro para reutilizar sus datos al crear informes.'}</p></div></td></tr>}
 </tbody></table></div>}</section>
 {customerEditor!==false&&<CustomerEditorDialog customer={customerEditor||undefined} onClose={()=>setCustomerEditor(false)} onSaved={saved}/>}
 {orderEditor!==false&&<WorkOrderEditorDialog order={orderEditor||undefined} onClose={()=>setOrderEditor(false)} onSaved={saved}/>}
 {componentEditor!==false&&<ComponentCatalogEditorDialog component={componentEditor||undefined} onClose={()=>setComponentEditor(false)} onSaved={saved}/>}
 {machineEditor!==false&&<MachineCatalogEditorDialog machine={machineEditor||undefined} onClose={()=>setMachineEditor(false)} onSaved={saved}/>}
 </div>;
}
