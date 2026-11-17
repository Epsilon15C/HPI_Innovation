import {assessmentLevels,pointAssessmentTarget,type AssessmentState,type WorkAssessmentStatus} from './cylinder-viewer.js';
import {photoReferenceLabel,validPhotoReferenceZone} from './inspection-photo-zones.js';
import type {AssemblyView,AssemblyComponent} from './cylinder-viewer.js';
export type PhotoFocusGroup={id:string;label:string;photoIds:string[];pointIds:string[];pointIdsByPhoto:Record<string,string[]>;missingPhotoIds:string[];unassigned:boolean};
export function piecePhotoFocusGroups(state:AssemblyView,components:AssemblyComponent[],partId:string):PhotoFocusGroup[]{
 const part=state.parts.find(p=>p.id===partId),component=components.find(c=>c.id===part?.componentId);if(!part||!component)return [];
 const photos=new Set(component.fotos.map(p=>p.id)),groups=new Map<string,PhotoFocusGroup>(),assigned=new Set<string>();
 for(const [index,point] of state.points.entries()){
  if(point.partId!==partId)continue;const zone=point.referenceZoneId&&validPhotoReferenceZone(part.family,point.referenceZoneId)?point.referenceZoneId:'',id=zone?'zone:'+partId+':'+zone:'point:'+point.id;
  const group=groups.get(id)||{id,label:zone?photoReferenceLabel(part.family,zone):'Punto '+(index+1),photoIds:[],pointIds:[],pointIdsByPhoto:{},missingPhotoIds:[],unassigned:false};
  group.pointIds.push(point.id);
  for(const id of new Set(point.photoIds)){if(!photos.has(id)){if(!group.missingPhotoIds.includes(id))group.missingPhotoIds.push(id);continue;}assigned.add(id);(group.pointIdsByPhoto[id]??=[]).push(point.id);}
  groups.set(id,group);
 }
 for(const group of groups.values())group.photoIds=component.fotos.filter(p=>group.pointIdsByPhoto[p.id]).map(p=>p.id);
 const remaining=component.fotos.filter(p=>!assigned.has(p.id)).map(p=>p.id);
 if(remaining.length)groups.set('unassigned:'+partId,{id:'unassigned:'+partId,label:'Sin zona',photoIds:remaining,pointIds:[],pointIdsByPhoto:Object.fromEntries(remaining.map(id=>[id,[]])),missingPhotoIds:[],unassigned:true});
 return [...groups.values()];
}
export function resolvePhotoFocus(groups:PhotoFocusGroup[],groupId:string,photoId?:string,preferredPointId?:string):{groupId:string;pointId:string;photoId:string}|null{
 const group=groups.find(g=>g.id===groupId);if(!group?.photoIds.length)return null;
 const id=photoId===undefined?group.photoIds[0]:photoId;if(!group.photoIds.includes(id))return null;
 const owners=group.pointIdsByPhoto[id]||[];return {groupId:group.id,pointId:preferredPointId&&owners.includes(preferredPointId)?preferredPointId:owners[0]||'',photoId:id};
}

export function photoFocusLevels(state:AssemblyView,components:AssemblyComponent[],partId:string,group:PhotoFocusGroup,photoId?:string):WorkAssessmentStatus[]{
 const part=state.parts.find(p=>p.id===partId),component=components.find(c=>c.id===part?.componentId);
 if(!part||!component||photoId!==undefined&&!group.photoIds.includes(photoId))return ['pending'];
 const ids=photoId?group.pointIdsByPhoto[photoId]||[]:group.pointIds,points=state.points.filter(p=>p.partId===partId&&ids.includes(p.id)&&group.pointIds.includes(p.id));
 const levels=new Set<WorkAssessmentStatus>(points.length?points.flatMap(p=>assessmentLevels(pointAssessmentTarget<AssessmentState>(p,component))):group.unassigned?assessmentLevels(component):['pending']);
 const work=(['minor','work'] as const).filter(level=>levels.has(level));return work.length?work:levels.has('good')?['good']:['pending'];
}
