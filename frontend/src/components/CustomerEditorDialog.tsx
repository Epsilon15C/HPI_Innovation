import {useState} from 'react';
import type {Customer,CustomerData} from '../../../shared/customer';
import {saveCustomer} from '../services/customers';
import {ManagementEditor,ManagementField,CustomFieldsEditor} from './ManagementEditor';

export function CustomerEditorDialog({customer,onClose,onSaved}:{customer?:Customer;onClose:()=>void;onSaved:(customer:Customer)=>void}){
 const [id]=useState(()=>customer?.id||crypto.randomUUID());
 const [data,setData]=useState<CustomerData>(()=>{
  const base=structuredClone(customer?.data||{name:'',ruc:'',address:'',atencion:'',contacts:[]});
  return {...base,atencion:base.atencion||base.contacts?.[0]?.name||''};
 });
 return <ManagementEditor title={customer?'Editar cliente · '+(customer.code||customer.data.name):'Nuevo cliente'} onClose={onClose} onSave={async()=>onSaved(await saveCustomer(id,customer?.revision||0,data))}>
  <p>Razón social o nombre y Atención Sr. son obligatorios. El campo Atención Sr. se autorrellena al seleccionar el cliente.</p>
  <div className="grid-2"><ManagementField label="Razón social o nombre" required value={data.name} onChange={name=>setData({...data,name})}/><ManagementField label="Atención Sr." required maxLength={300} value={data.atencion||''} onChange={atencion=>setData({...data,atencion})}/></div>
  <label className="field management-notes"><span>Notas</span><textarea rows={3} maxLength={4000} value={data.notes||''} onChange={e=>setData({...data,notes:e.target.value})}/></label>
  <CustomFieldsEditor fields={data.customFields||[]} onChange={customFields=>setData({...data,customFields})}/>
 </ManagementEditor>;
}
