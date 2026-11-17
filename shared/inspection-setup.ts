import {basicFamilies,defaultAssembly,makeAssemblyPoint,type AssemblyView,type AssemblyComponent,type BasicPiece} from './cylinder-viewer.js';
import {photoReferenceZones} from './inspection-photo-zones.js';
import {resolveCylinderReference} from './cylinder-reference.js';
export type InspectionMapping={schemaVersion:1;parts:{partId:string;componentId:string;family:BasicPiece|null;label?:string;groups:{zoneId:string;photoIds:string[]}[]}[]};
function fail(message:string):never{throw new Error(message);}
function object(value:any,keys:string[]){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))fail('Campos de preparación no válidos');}
function id(value:any){if(typeof value!=='string'||!value.trim()||value.length>200)fail('Identificador de preparación no válido');return value as string;}
function components(report:any):AssemblyComponent[]{
 if(!report||!Array.isArray(report.componentesEvaluados)||report.componentesEvaluados.length>100)fail('Se requiere un snapshot Evaluation con componentesEvaluados');
 const seen=new Set<string>(),photos=new Set<string>();for(const c of report.componentesEvaluados){id(c.id);if(seen.has(c.id)||typeof c.tipo!=='string'||!Array.isArray(c.fotos))fail('Componentes incompletos o duplicados');seen.add(c.id);for(const p of c.fotos){id(p.id);if(photos.has(p.id))fail('Identificadores de foto duplicados');photos.add(p.id);}}
 return report.componentesEvaluados;
}
function assembly(report:any):AssemblyView{
 const result=structuredClone(report.assemblyView||defaultAssembly(components(report)));
 if(result.schemaVersion!==1||result.modelVersion!=='basic-v1'||!Array.isArray(result.parts)||!Array.isArray(result.points)||result.parts.length>32||result.points.length>2000)fail('Conjunto de piezas no válido');
 const ids=new Set<string>();for(const p of result.parts){id(p.id);if(ids.has(p.id)||!basicFamilies.includes(p.family))fail('Instancias de pieza duplicadas o no compatibles');ids.add(p.id);}
 return result;
}
export function inspectionInventory(report:any){
 const list=components(report),state=assembly(report),defaults=defaultAssembly(list),parts:InspectionMapping['parts']=state.parts.map(p=>({partId:p.id,componentId:p.componentId||'',family:p.family,label:p.label,groups:[]}));
 for(const c of list)if(!parts.some(p=>p.componentId===c.id)){const p=defaults.parts.find(p=>p.componentId===c.id);parts.push({partId:'part:'+c.id,componentId:c.id,family:p?.family||null,label:p?.label||c.tipo,groups:[]});}
 return {schemaVersion:1,geometry:resolveCylinderReference(report)?.id||'generic',mapping:{schemaVersion:1 as const,parts},components:list.map(c=>({id:c.id,label:c.tipo,photos:c.fotos.map(p=>({id:p.id,name:p.nombre})),partIds:parts.filter(p=>p.componentId===c.id).map(p=>p.partId)})),families:basicFamilies.map(family=>({family,zones:photoReferenceZones(family,resolveCylinderReference(report)?.id)}))};
}
/** Pure preparation: associations only. Never infer findings, units, assessments or access. */
type InspectionSource = {marca?:string;parte?:string;modelo?:string;ot?:string;componentesEvaluados:AssemblyComponent[];assemblyView?:AssemblyView};
export function prepareInspectionAssembly(report:InspectionSource,mapping:InspectionMapping){
 const list=components(report),state=assembly(report);object(mapping,['schemaVersion','parts']);if(mapping.schemaVersion!==1||!Array.isArray(mapping.parts)||mapping.parts.length>32)fail('Mapa de inspección no válido');
 const seen=new Set<string>();for(const row of mapping.parts){object(row,['partId','componentId','family','label','groups']);id(row.partId);id(row.componentId);if(seen.has(row.partId))fail('Instancia de pieza duplicada');seen.add(row.partId);const c=list.find(c=>c.id===row.componentId);if(!c)fail('Componente ajeno al informe');if(!Array.isArray(row.groups))fail('Grupos no válidos');if(row.family===null){if(row.groups.length)fail('Selecciona una familia antes de asignar zonas');continue;}if(!basicFamilies.includes(row.family))fail('Familia no compatible');
  let part=state.parts.find(p=>p.id===row.partId);if(part&&(part.componentId!==c.id||part.family!==row.family))fail('La instancia existente pertenece a otro componente o familia');
  if(!part){if(state.parts.length>=32)fail('Máximo de 32 piezas');const count=state.parts.filter(p=>p.family===row.family).length;part={id:row.partId,componentId:c.id,family:row.family,label:row.label||c.tipo,offset:[count*.5,0,0]};state.parts.push(part);}
  if(row.label!==undefined&&(typeof row.label!=='string'||!row.label.trim()||row.label.length>200))fail('Nombre de pieza no válido');if(row.label)part.label=row.label;
  const zones=new Set<string>();for(const group of row.groups){object(group,['zoneId','photoIds']);const zone=photoReferenceZones(part.family,resolveCylinderReference(report)?.id).find(z=>z.id===group.zoneId);if(!zone||zones.has(zone.id))fail('Zona ajena o duplicada');zones.add(zone.id);if(!Array.isArray(group.photoIds)||!group.photoIds.length||group.photoIds.length>200||new Set(group.photoIds).size!==group.photoIds.length||group.photoIds.some(p=>!c.fotos.some(own=>own.id===p)))fail('Selecciona fotos propias de esta pieza');
   const pointId=id('setup:'+part.id+':'+zone.id),previous=state.points.find(p=>p.id===pointId);
   if(previous){if(previous.partId!==part.id||previous.referenceZoneId!==zone.id||JSON.stringify(previous.photoIds)!==JSON.stringify(group.photoIds))fail('El punto preparado ya existe con otras fotos; revísalo en el editor');continue;}
   if(state.points.length>=2000)fail('Máximo de 2000 puntos');const point=makeAssemblyPoint(state,list,{id:pointId,partId:part.id,referenceZoneId:zone.id,position:zone.position,photoIds:group.photoIds,observation:''});state.points.push(point);
  }
 }
 const linked=new Set(state.points.flatMap(p=>p.photoIds)),pendingComponents=list.filter(c=>!state.parts.some(p=>p.componentId===c.id)).map(c=>c.id),unassignedPhotoIds=list.flatMap(c=>c.fotos.map(p=>p.id)).filter(p=>!linked.has(p));
 return {assemblyView:state,checklist:{parts:state.parts.length,photoGroups:state.points.length,pendingComponents,unassignedPhotoIds,componentsWithoutPhotos:list.filter(c=>!c.fotos.length).map(c=>c.id),geometry:resolveCylinderReference(report)?.id||'generic',reviewRequired:true}};
}

export function prepareInspection<T extends InspectionSource>(report:T,mapping:InspectionMapping){
 const {assemblyView,checklist}=prepareInspectionAssembly(report,mapping);
 return {content:{...structuredClone(report),assemblyView},checklist};
}
