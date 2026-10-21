export const workOrderFields=['cliente','fecha','atencion','referencia','guia','descripcion','marca','modelo','serie','parte','horas','aplicacion','maquinaDescripcion','maquinaMarca','maquinaModelo','maquinaSerie','horometro'] as const;
export type WorkOrderHeader=Record<typeof workOrderFields[number],string>;
export interface WorkOrder {
 id:string;code:string;name:string;nameGenerated:boolean;
 origin:'informes_historicos'|'prueba_local'|'manual_local';reviewStatus:'pendiente_revision';
 revision?:number;customerId?:string|null;bulletins?:import('./customer').Bulletin[];
 header:WorkOrderHeader;sourceIds:string[];
}
export const workOrderLabel=(row:Pick<WorkOrder,'code'|'name'>)=>`OT ${row.code} · ${row.name}`;
const searchable=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');
export function filterWorkOrders(rows:WorkOrder[],query:string){const terms=searchable(query).trim().split(/\s+/).filter(Boolean);return rows.filter(row=>{const text=searchable([row.code,row.name,...Object.values(row.header)].join(' '));return terms.every(term=>text.includes(term));});}
export function workOrderPatch(row:WorkOrder,evaluationDate?:string){
 const header=Object.fromEntries(workOrderFields.map(key=>[key,row.header[key]??''])) as WorkOrderHeader;
 return {...header,fecha:evaluationDate??header.fecha,ot:row.code,nombreOt:row.name,workOrderId:row.id,workOrderOrigin:row.origin,workOrderNameGenerated:row.nameGenerated,customerId:row.customerId||undefined,customerSnapshot:undefined,contactSnapshot:undefined,workOrderBulletins:row.bulletins||[],machineEquipmentId:undefined,componentEquipmentId:undefined,machineEquipmentSnapshot:undefined,componentEquipmentSnapshot:undefined};
}
