import {useState} from 'react';
import type {Contact,Customer} from '../../../shared/customer';
import {workOrderFields,type WorkOrder} from '../../../shared/work-order';
import {localJson,saveCustomer} from '../services/customers';
import {QuickCreateDialog} from './QuickCreateDialog';

export function CustomerCreateDialog({onClose,onCreated,initialName='',initialAtencion=''}:{onClose:()=>void;onCreated:(customer:Customer)=>void;initialName?:string;initialAtencion?:string}){
 const [id]=useState(()=>crypto.randomUUID());
 return <QuickCreateDialog title="Agregar cliente" onClose={onClose} description="Razón social o nombre y Atención Sr. son obligatorios." fields={[{key:'name',label:'Razón social o nombre',value:initialName,required:true,maxLength:300},{key:'atencion',label:'Atención Sr.',value:initialAtencion,required:true,maxLength:300}]} onSave={async values=>{const customer=await saveCustomer(id,0,{name:values.name,atencion:values.atencion||'',ruc:'',address:'',contacts:[]});onCreated(customer);}}/>;
}
export function ContactCreateDialog({customer,onClose,onCreated}:{customer?:Customer;onClose:()=>void;onCreated:(contact:Contact,customer?:Customer)=>void}){
 const [id]=useState(()=>crypto.randomUUID());
 return <QuickCreateDialog title="Agregar contacto" onClose={onClose} description={customer?'Se añadirá a '+customer.data.name+'.':'Se guardará sólo en este informe. Puedes vincular un cliente después.'} fields={[{key:'name',label:'Nombre del contacto',required:true,maxLength:300},{key:'email',label:'Correo',type:'email',pattern:'[^\\s@]+@[^\\s@]+\\.[^\\s@]+'},{key:'phone',label:'Teléfono',type:'tel',maxLength:60}]} onSave={async values=>{const contact={id,name:values.name,email:values.email,phone:values.phone};const saved=customer?await saveCustomer(customer.id,customer.revision,{...customer.data,contacts:[...customer.data.contacts,contact]}):undefined;onCreated(contact,saved);}} onUseLocal={values=>onCreated({id,name:values.name.trim(),email:values.email.trim(),phone:values.phone.trim()})}/>;
}
export function WorkOrderCreateDialog({onClose,onCreated,compact=false,initial={}}:{onClose:()=>void;onCreated:(order:WorkOrder)=>void;compact?:boolean;initial?:{code?:string;cliente?:string}}){
 return <QuickCreateDialog title={compact?'Nueva OT':'Agregar orden de trabajo'} onClose={onClose} saveLabel={compact?'Crear OT':'Guardar y usar'} description={compact?undefined:'Introduce el código real. Conservaremos sus ceros iniciales.'} fields={[{key:'code',label:'Código de OT',value:initial.code,required:true,maxLength:100},{key:'name',label:'Nombre de la OT',required:true,maxLength:300},{key:'cliente',label:'Nombre del cliente',value:initial.cliente},{key:'descripcion',label:'Componente'}]} onSave={async values=>{const header={...Object.fromEntries(workOrderFields.map(key=>[key,''])),cliente:values.cliente,descripcion:values.descripcion} as WorkOrder['header'];const saved=await localJson('work-orders',{code:values.code,name:values.name,header});onCreated({id:saved.id,revision:saved.revision,code:values.code,name:values.name,nameGenerated:false,origin:'manual_local',reviewStatus:'pendiente_revision',header,sourceIds:[],bulletins:[]});}}/>;
}
