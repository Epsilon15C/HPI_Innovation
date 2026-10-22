import {useEffect,useState} from 'react';
import {X,Plus,Trash2} from 'lucide-react';
import type {Supplier,SupplierData} from '../../../shared/supplier-offer';
import {localJson} from '../services/customers';
import {DialogFrame} from './DialogFrame';
import './supplier-offers.css';

export function SupplierEditor({supplier,onClose,onSaved}:{supplier?:Supplier;onClose:()=>void;onSaved:(supplier:Supplier)=>void}){
 const [id]=useState(()=>supplier?.id||crypto.randomUUID());
 const [data,setData]=useState<SupplierData>(()=>supplier?structuredClone(supplier.data):{name:'',kind:'proveedor',ruc:'',website:'',contacts:[],families:'',notes:'',sourceReference:'',active:true});
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const field=(key:keyof SupplierData,value:unknown)=>setData(previous=>({...previous,[key]:value}));
 const save=async()=>{setBusy(true);setError('');try{onSaved(await localJson('suppliers/'+id,{expectedRevision:supplier?.revision||0,data},'PUT'));}catch(e){setError((e as Error).message);}finally{setBusy(false);}};
 return <DialogFrame label={supplier?'Editar proveedor':'Agregar proveedor'} onClose={()=>{if(!busy)onClose();}}><div className="modal-content supplier-editor">
  <header className="purchase-dialog-head"><h2>{supplier?'Editar proveedor':'Agregar proveedor'}</h2><button type="button" className="outline" disabled={busy} aria-label="Cerrar proveedor" onClick={onClose}><X size={16}/></button></header>
  <fieldset disabled={busy}><div className="supplier-fields">
   <label className="field supplier-wide"><span>Nombre / Razón social *</span><input aria-label="Nombre del proveedor" maxLength={300} value={data.name} onChange={e=>field('name',e.target.value)}/></label>
   <label className="field"><span>Tipo</span><select value={data.kind} onChange={e=>field('kind',e.target.value)}><option value="proveedor">Proveedor</option><option value="fabricante">Fabricante</option><option value="otro">Otro / Sin especificar</option></select></label>
   <label className="field"><span>RUC · opcional</span><input aria-label="RUC del proveedor" inputMode="numeric" maxLength={11} value={data.ruc} onChange={e=>field('ruc',e.target.value)}/></label>
   <label className="field supplier-wide"><span>Web · opcional</span><input aria-label="Web del proveedor" maxLength={1000} value={data.website} placeholder="https://…" onChange={e=>field('website',e.target.value)}/></label>
   <label className="field supplier-wide"><span>Familias / especialidad</span><input maxLength={1000} value={data.families} onChange={e=>field('families',e.target.value)}/></label>
   <label className="field supplier-wide"><span>Procedencia de los datos *</span><textarea aria-label="Procedencia del proveedor" rows={2} maxLength={2000} placeholder="Archivo y página, sitio oficial o referencia del contacto" value={data.sourceReference} onChange={e=>field('sourceReference',e.target.value)}/></label>
  </div>
  <h3>Contactos</h3>{data.contacts.map((contact,index)=><div className="supplier-contact" key={index}>{(['name','email','phone'] as const).map((key,i)=><label className="field" key={key}><span>{['Nombre','Correo','Teléfono'][i]}</span><input aria-label={['Nombre','Correo','Teléfono'][i]+' contacto '+(index+1)} value={contact[key]} maxLength={key==='phone'?60:300} onChange={e=>field('contacts',data.contacts.map((c,j)=>index===j?{...c,[key]:e.target.value}:c))}/></label>)}<button type="button" className="outline" aria-label={'Quitar contacto '+(index+1)} onClick={()=>field('contacts',data.contacts.filter((_,i)=>i!==index))}><Trash2 size={14}/></button></div>)}
  <button type="button" className="outline" disabled={data.contacts.length>=20} onClick={()=>field('contacts',[...data.contacts,{name:'',email:'',phone:''}])}><Plus size={14}/> Añadir contacto</button>
  <label className="field purchase-notes"><span>Notas</span><textarea rows={2} maxLength={4000} value={data.notes} onChange={e=>field('notes',e.target.value)}/></label>
  <label className="supplier-active"><input type="checkbox" checked={data.active} onChange={e=>field('active',e.target.checked)}/> Disponible para nuevas ofertas</label></fieldset>
  <p className="subtle">Los datos de contacto y la capacidad de suministro requieren revisión. Editar este registro conserva las ofertas anteriores.</p>
  {error&&<p role="alert" className="saved-report-error">{error}</p>}
  <footer className="purchase-dialog-actions"><button type="button" className="outline" disabled={busy} onClick={onClose}>Cancelar</button><button type="button" className="primary" disabled={busy||!data.name.trim()||!data.sourceReference.trim()} onClick={()=>void save()}>{busy?'Guardando…':'Guardar proveedor'}</button></footer>
 </div></DialogFrame>;
}
export function SuppliersView(){
 const [rows,setRows]=useState<Supplier[]>([]),[query,setQuery]=useState(''),[loading,setLoading]=useState(true),[error,setError]=useState(''),[editor,setEditor]=useState<Supplier|null|false>(false);
 const refresh=async()=>{setLoading(true);setError('');try{setRows(await localJson('suppliers'));}catch(e){setError((e as Error).message);}finally{setLoading(false);}};
 useEffect(()=>{void refresh();},[]);
 const visible=rows.filter(row=>[row.data.name,row.data.ruc,row.data.families].join(' ').toLocaleLowerCase('es').includes(query.toLocaleLowerCase('es')));
 return <><div className="page-head"><div><h1>Proveedores</h1><p>Directorio de empresas y contactos con su procedencia.</p></div><button className="primary" onClick={()=>setEditor(null)}><Plus size={16}/> Agregar proveedor</button></div><section className="section">
  <div className="purchase-list-tools"><input type="search" aria-label="Buscar proveedores" placeholder="Buscar nombre, RUC o especialidad…" value={query} onChange={e=>setQuery(e.target.value)}/><button className="outline" disabled={loading} onClick={()=>void refresh()}>Actualizar</button></div>
  {error&&<p role="alert" className="saved-report-error">{error}</p>}{loading?<p>Cargando proveedores…</p>:<div className="table-wrap"><table><thead><tr><th>EMPRESA</th><th>ESPECIALIDAD</th><th>CONTACTO</th><th>ESTADO</th><th/></tr></thead><tbody>{visible.map(row=><tr key={row.id}><td><b>{row.data.name}</b><small className="supplier-sub">{row.data.kind} · V{row.revision} · {row.data.ruc||'RUC sin indicar'}</small></td><td>{row.data.families||'Sin especificar'}</td><td>{row.data.contacts[0]?.name||'Sin contacto'}<small className="supplier-sub">{row.data.contacts[0]?.email||row.data.contacts[0]?.phone||''}</small></td><td>{row.data.active?'Activo':'Inactivo'}</td><td><button className="outline" onClick={()=>setEditor(row)}>Editar</button></td></tr>)}{!visible.length&&<tr><td colSpan={5}>No hay proveedores registrados con esa búsqueda.</td></tr>}</tbody></table></div>}
 </section>{editor!==false&&<SupplierEditor supplier={editor||undefined} onClose={()=>setEditor(false)} onSaved={()=>{setEditor(false);void refresh();}}/>}</>;
}
