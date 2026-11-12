import {useEffect,useState} from 'react';
import {Users,ClipboardList,BookOpen,Wrench,Plus,Search} from 'lucide-react';
import type {Customer} from '../../../shared/customer';
import type {WorkOrder} from '../../../shared/work-order';
import type {CatalogEntry,CatalogKind} from '../../../shared/reference-catalog';
import {filterComponentCatalog,type HydraulicComponent} from '../../../shared/component-catalog';
import {listCustomers,localJson} from '../services/customers';
import {listComponentCatalog} from '../services/componentCatalog';
import {CustomerEditorDialog} from './CustomerEditorDialog';
import {WorkOrderEditorDialog} from './WorkOrderEditorDialog';
import {ComponentCatalogEditorDialog} from './ComponentCatalogDialogs';
import {QuickCreateDialog} from './QuickCreateDialog';
import './management.css';

type Tab='clientes'|'ot'|'componentes'|'diccionarios';
const catalogLabels:Record<CatalogKind,string>={marca:'Marcas',modelo_componente:'Modelos de componente',modelo_maquina:'Modelos de máquina',descripcion_componente:'Descripciones de componente',descripcion_maquina:'Descripciones de máquina',aplicacion:'Aplicaciones'};
const searchText=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
export function MasterDataView(){
 const [tab,setTab]=useState<Tab>('clientes'),[query,setQuery]=useState(''),[customers,setCustomers]=useState<Customer[]>([]),[orders,setOrders]=useState<WorkOrder[]>([]),[components,setComponents]=useState<HydraulicComponent[]>([]),[catalog,setCatalog]=useState<CatalogEntry[]>([]),[kind,setKind]=useState<CatalogKind>('marca'),[loading,setLoading]=useState(true),[error,setError]=useState(''),[message,setMessage]=useState('');
 const [customerEditor,setCustomerEditor]=useState<Customer|null|false>(false),[orderEditor,setOrderEditor]=useState<WorkOrder|null|false>(false),[componentEditor,setComponentEditor]=useState<HydraulicComponent|null|false>(false),[catalogEditor,setCatalogEditor]=useState<CatalogEntry|null|false>(false);
 const refresh=async()=>{setLoading(true);setError('');try{const [c,o,comp,d]=await Promise.all([listCustomers(),localJson('work-orders'),listComponentCatalog(),localJson('catalog')]);setCustomers(c);setOrders(o);setComponents(comp);setCatalog(d);}catch(e){setError((e as Error).message);}finally{setLoading(false);}};
 useEffect(()=>{void refresh();},[]);
 const saved=()=>{setMessage('Cambios guardados. Los informes anteriores conservan sus datos.');void refresh();};
 const matches=(...values:unknown[])=>searchText(values.join(' ')).includes(searchText(query.trim()));
 const tabs=[{id:'clientes' as const,label:'Clientes',icon:Users,count:customers.length},{id:'ot' as const,label:'Órdenes de trabajo',icon:ClipboardList,count:orders.length},{id:'componentes' as const,label:'Componentes',icon:Wrench,count:components.length},{id:'diccionarios' as const,label:'Diccionarios',icon:BookOpen,count:catalog.length}];
 const add=()=>tab==='clientes'?setCustomerEditor(null):tab==='ot'?setOrderEditor(null):tab==='componentes'?setComponentEditor(null):setCatalogEditor(null);
 const filteredCustomers=customers.filter(c=>matches(c.code,c.data.name,c.data.ruc,...c.data.contacts.map(c=>c.name)));
 const filteredOrders=orders.filter(o=>matches(o.code,o.name,o.header.cliente,o.header.modelo));
 const filteredComponents=filterComponentCatalog(components,query);
 const filteredCatalog=catalog.filter(c=>c.kind===kind&&matches(c.value,c.brand));
 return <div className="management-view"><div className="page-head"><div><h1>Gestión de datos</h1><p>Organiza clientes, órdenes de trabajo, componentes hidráulicos y datos frecuentes para completar tus informes.</p></div><button className="outline" disabled={loading} onClick={()=>void refresh()}>Actualizar</button></div>
 <div className="management-tabs" role="tablist" aria-label="Datos a gestionar">{tabs.map(item=><button key={item.id} role="tab" aria-selected={tab===item.id} onClick={()=>{setTab(item.id);setQuery('');setMessage('');}}><item.icon size={20}/><span>{item.label}</span><b>{item.count}</b></button>)}</div>
 <section className="section management-list"><div className="management-toolbar"><label className="management-search"><Search size={17}/><input type="search" aria-label={'Buscar en '+tabs.find(t=>t.id===tab)?.label.toLowerCase()} placeholder="Buscar por código, nombre o detalle…" value={query} onChange={e=>setQuery(e.target.value)}/></label>{tab==='diccionarios'&&<label className="field management-kind"><span>Tipo de dato</span><select value={kind} onChange={e=>setKind(e.target.value as CatalogKind)}>{Object.entries(catalogLabels).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>}<button className="primary" onClick={add}><Plus size={17}/>{tab==='clientes'?'Nuevo cliente':tab==='ot'?'Nueva OT':tab==='componentes'?'Nuevo componente':'Agregar valor'}</button></div>
 {message&&<p role="status" className="management-message">{message}</p>}{error&&<p role="alert" className="saved-report-error">{error}</p>}{loading?<p>Cargando datos…</p>:<div className="table-wrap"><table><thead><tr>{(tab==='clientes'?['CÓDIGO','CLIENTE','CONTACTOS','']:tab==='ot'?['OT','NOMBRE','CLIENTE','BOLETINES','']:tab==='componentes'?['CÓDIGO','COMPONENTE','MARCA / MODELO','N° PARTE / APLICACIÓN','']:['VALOR','MARCA','ORIGEN','']).map((label,i)=><th key={i}>{label}</th>)}</tr></thead><tbody>
 {tab==='clientes'&&filteredCustomers.map(customer=><tr key={customer.id}><td><b>{customer.code}</b></td><td><b>{customer.data.name}</b><small>{customer.data.ruc?'RUC '+customer.data.ruc:'RUC sin especificar'}</small>{customer.data.address&&<small>{customer.data.address}</small>}{!!customer.data.customFields?.length&&<small>{customer.data.customFields.length} campos adicionales</small>}</td><td>{customer.data.contacts.length?<>{customer.data.contacts[0].name}{customer.data.contacts.length>1&&<small>+{customer.data.contacts.length-1} contactos</small>}</>:'Sin contactos'}</td><td><button className="outline" aria-label={'Editar cliente '+customer.code} onClick={()=>setCustomerEditor(customer)}>Editar</button></td></tr>)}
 {tab==='ot'&&filteredOrders.map(order=><tr key={order.id}><td><b>{order.code}</b></td><td>{order.name}</td><td>{order.header.cliente||'Sin especificar'}</td><td>{order.bulletins?.length||0}</td><td><button className="outline" aria-label={'Editar OT '+order.code} onClick={()=>setOrderEditor(order)}>Editar</button></td></tr>)}
 {tab==='componentes'&&filteredComponents.map(component=><tr key={component.id}><td><b>{component.code}</b></td><td><b>{component.data.descripcion}</b></td><td>{[component.data.marca,component.data.modelo].filter(Boolean).join(' · ')||'Sin especificar'}</td><td>{[component.data.parte?'N/P '+component.data.parte:'',component.data.aplicacion].filter(Boolean).join(' · ')||'Sin especificar'}</td><td><button className="outline" aria-label={'Editar componente '+component.code} onClick={()=>setComponentEditor(component)}>Editar</button></td></tr>)}
 {tab==='diccionarios'&&filteredCatalog.map(entry=><tr key={entry.id}><td><b>{entry.value}</b></td><td>{entry.brand||'Sin especificar'}</td><td>{entry.origin==='manual'?'Agregado manualmente':'De informes'}{entry.sourceOts.length>0&&<small>{entry.sourceOts.length} OT de referencia</small>}</td><td><button className="outline" aria-label={'Editar valor '+entry.value} onClick={()=>setCatalogEditor(entry)}>Editar</button></td></tr>)}
 {(tab==='clientes'&&!filteredCustomers.length||tab==='ot'&&!filteredOrders.length||tab==='componentes'&&!filteredComponents.length||tab==='diccionarios'&&!filteredCatalog.length)&&<tr><td colSpan={5}><div className="management-empty"><b>{query?'No hay coincidencias':'Aún no hay registros'}</b><p>{query?'Prueba con otro código o nombre.':'Agrega un registro para reutilizar sus datos al crear informes.'}</p></div></td></tr>}
 </tbody></table></div>}</section>
 {customerEditor!==false&&<CustomerEditorDialog customer={customerEditor||undefined} onClose={()=>setCustomerEditor(false)} onSaved={saved}/>}
 {orderEditor!==false&&<WorkOrderEditorDialog order={orderEditor||undefined} onClose={()=>setOrderEditor(false)} onSaved={saved}/>}
 {componentEditor!==false&&<ComponentCatalogEditorDialog component={componentEditor||undefined} onClose={()=>setComponentEditor(false)} onSaved={saved}/>}
 {catalogEditor!==false&&<QuickCreateDialog saveLabel="Guardar cambios" title={catalogEditor?'Editar valor del diccionario':'Agregar valor · '+catalogLabels[kind]} fields={[{key:'value',label:'Valor',value:catalogEditor?.value||'',required:true},...((catalogEditor?.kind||kind).startsWith('modelo_')?[{key:'brand',label:'Marca',value:catalogEditor?.brand||''}]:[])]} onClose={()=>setCatalogEditor(false)} onSave={async values=>{if(catalogEditor)await localJson('catalog/'+catalogEditor.id,{expectedRevision:catalogEditor.revision||1,value:values.value,brand:values.brand||''},'PUT');else await localJson('catalog',{kind,value:values.value,brand:values.brand||''});saved();}}/>}
 </div>;
}
