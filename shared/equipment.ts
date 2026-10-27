import type {CustomField} from './customer';
export interface EquipmentData {
 kind:'maquina'|'componente';name:string;customerId:string|null;
 brand:string;model:string;serial:string;partNumber:string;application:string;customerTag:string;
 notes:string;customFields:CustomField[];sourceOt:string;
}
export interface Equipment {id:string;code:string;revision:number;data:EquipmentData;updatedAt:string}
export const emptyEquipment=():EquipmentData=>({kind:'maquina',name:'',customerId:null,brand:'',model:'',serial:'',partNumber:'',application:'',customerTag:'',notes:'',customFields:[],sourceOt:''});
export function equipmentPatch(equipment:Equipment){
 const d=equipment.data,snapshot=structuredClone(d);
 return d.kind==='maquina'?{machineEquipmentId:equipment.id,machineEquipmentSnapshot:snapshot,maquinaDescripcion:d.name,maquinaMarca:d.brand||'',maquinaModelo:d.model||'',maquinaSerie:d.serial||''}:{componentEquipmentId:equipment.id,componentEquipmentSnapshot:snapshot,descripcion:d.name,marca:d.brand||'',modelo:d.model||'',serie:d.serial||'',parte:d.partNumber||'',aplicacion:d.application||''};
}
