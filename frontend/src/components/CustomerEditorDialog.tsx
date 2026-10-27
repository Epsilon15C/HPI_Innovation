import {useState} from 'react';
import type {Customer,CustomerData} from '../../../shared/customer';
import {saveCustomer} from '../services/customers';
import {ManagementEditor,ManagementField,CustomFieldsEditor} from './ManagementEditor';
import {QuickCreateDialog} from './QuickCreateDialog';

export function CustomerEditorDialog({customer,onClose,onSaved}:{customer?:Customer;onClose:()=>void;onSaved:(customer:Customer)=>void}){
 const [id]=useState(()=>customer?.id||crypto.randomUUID());
 const [data,setData]=useState<CustomerData>(()=>structuredClone(customer?.data||{name:'',ruc:'',address:'',contacts:[]}));
 const [addingContact,setAddingContact]=useState(false);
 return <ManagementEditor title={customer?'Editar cliente · '+(customer.code||customer.data.name):'Nuevo cliente'} onClose={onClose} onSave={async()=>onSaved(await saveCustomer(id,customer?.revision||0,data))}>
  <p>Sólo el nombre es obligatorio. Puedes agregar los datos que necesites.</p>
  <div className="grid-2"><ManagementField label="Razón social o nombre" required value={data.name} onChange={name=>setData({...data,name})}/><ManagementField label="RUC (opcional)" maxLength={11} value={data.ruc} onChange={ruc=>setData({...data,ruc})}/><ManagementField label="Dirección" maxLength={500} value={data.address} onChange={address=>setData({...data,address})}/></div>
  <h3>Contactos</h3>{!data.contacts.length&&<p className="subtle">Aún no hay contactos registrados.</p>}{data.contacts.map((contact,index)=><div className="management-contact" key={contact.id}><div className="management-contact-head"><b>Contacto {index+1}</b><button type="button" className="outline" onClick={()=>setData({...data,contacts:data.contacts.filter(row=>row.id!==contact.id)})}>Quitar contacto</button></div><div className="grid-2">{(['name','email','phone'] as const).map(key=><ManagementField key={key} label={key==='name'?'Nombre del contacto':key==='email'?'Correo':'Teléfono'} required={key==='name'} type={key==='email'?'email':key==='phone'?'tel':'text'} value={contact[key]} maxLength={key==='phone'?60:300} onChange={value=>setData({...data,contacts:data.contacts.map(row=>row.id===contact.id?{...row,[key]:value}:row)})}/>)}</div></div>)}
  <button type="button" className="outline" disabled={data.contacts.length>=30} onClick={()=>setAddingContact(true)}>Agregar contacto</button>
  <label className="field management-notes"><span>Notas</span><textarea rows={3} maxLength={4000} value={data.notes||''} onChange={e=>setData({...data,notes:e.target.value})}/></label>
  <CustomFieldsEditor fields={data.customFields||[]} onChange={customFields=>setData({...data,customFields})}/>
  {addingContact&&<QuickCreateDialog title="Agregar contacto" description="Se conservará al guardar la ficha del cliente." fields={[{key:'name',label:'Nombre del contacto',required:true},{key:'email',label:'Correo',type:'email'},{key:'phone',label:'Teléfono',type:'tel',maxLength:60}]} onClose={()=>setAddingContact(false)} onSave={values=>setData({...data,contacts:[...data.contacts,{id:crypto.randomUUID(),name:values.name,email:values.email,phone:values.phone}]})}/>}
 </ManagementEditor>;
}
