import {defaultAssembly} from './cylinder-viewer.js';
import {resolveCylinderReference} from './cylinder-reference.js';
import {photoReferenceZones} from './inspection-photo-zones.js';
import {studioPlacement,studioProfile,studioViewDirection,studioViewUp} from './inspection-studio.js';
import type {AssemblyVector} from './cylinder-viewer.js';
export type SceneCamera={position:AssemblyVector;target:AssemblyVector;up:AssemblyVector;aspect?:number};
export type InspectionCut={enabled:boolean;axis:'longitudinal'|'transversal';amount:number;orientation:'horizontal'|'vertical'};
export type InspectionView={schemaVersion:1;geometry:string;partId:string;pointId:string;photoId:string;visible:string[];separation:number;context:boolean;cut:InspectionCut;camera:SceneCamera;offsets:Record<string,AssemblyVector>;stroke?:{enabled:boolean;position:number}};
const invalid=():never=>{throw new Error('Vista de inspección inválida o ajena al informe');};
function object(value:any,keys:string[]){if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))invalid();return value;}
function vector(value:any,limit=200):AssemblyVector{if(!Array.isArray(value)||value.length!==3||value.some(n=>typeof n!=='number'||!Number.isFinite(n)||Math.abs(n)>limit))invalid();return [...value] as AssemblyVector;}
function number(value:any,min:number,max:number){if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max)invalid();return value;}
export function validateInspectionView(report:any,raw:any):InspectionView{
 const v=object(raw,['schemaVersion','geometry','partId','pointId','photoId','visible','separation','context','cut','camera','offsets','stroke']),assembly=report.assemblyView||defaultAssembly(report.componentesEvaluados||[]),part=assembly.parts.find((p:any)=>p.id===v.partId),geometry=resolveCylinderReference(report)?.id||'generic';
 if(v.schemaVersion!==1||v.geometry!==geometry||!part||typeof v.context!=='boolean'||typeof v.pointId!=='string'||typeof v.photoId!=='string')invalid();
 const component=report.componentesEvaluados?.find((c:any)=>c.id===part.componentId),point=v.pointId?assembly.points.find((p:any)=>p.id===v.pointId&&p.partId===part.id):undefined;
 if(v.pointId&&!point||v.photoId&&!component?.fotos?.some((p:any)=>p.id===v.photoId)||point&&v.photoId&&!point.photoIds.includes(v.photoId))invalid();
 if(!Array.isArray(v.visible)||v.visible.length>assembly.parts.length||!v.visible.includes(part.id)||new Set(v.visible).size!==v.visible.length||v.visible.some((id:any)=>!assembly.parts.some((p:any)=>p.id===id)))invalid();
 const cut=object(v.cut,['enabled','axis','amount','orientation']);if(typeof cut.enabled!=='boolean'||!['longitudinal','transversal'].includes(cut.axis)||!['horizontal','vertical'].includes(cut.orientation))invalid();number(cut.amount,5,95);
 const camera=object(v.camera,['position','target','up','aspect']),position=vector(camera.position),target=vector(camera.target),up=vector(camera.up,1);if(camera.aspect!==undefined)number(camera.aspect,.1,10);const distance=Math.hypot(...position.map((n,i)=>n-target[i])),length=Math.hypot(...up),direction=position.map((n,i)=>(n-target[i])/distance);if(distance<.5||distance>150||Math.abs(length-1)>.01||Math.abs(direction.reduce((n,d,i)=>n+d*up[i],0))>.999)invalid();
 if(!v.offsets||typeof v.offsets!=='object'||Array.isArray(v.offsets)||Object.keys(v.offsets).length>assembly.parts.length)invalid();const offsets:Record<string,AssemblyVector>={};for(const [id,value] of Object.entries(v.offsets)){if(!assembly.parts.some((p:any)=>p.id===id))invalid();offsets[id]=vector(value,20);}
 const stroke=v.stroke===undefined?{enabled:false,position:0}:object(v.stroke,['enabled','position']);if(typeof stroke.enabled!=='boolean')invalid();number(stroke.position,0,100);
 return {stroke:{enabled:stroke.enabled,position:stroke.position},schemaVersion:1,geometry,partId:part.id,pointId:v.pointId,photoId:v.photoId,visible:[...v.visible],separation:number(v.separation,0,100),context:v.context,cut:{enabled:cut.enabled,axis:cut.axis,amount:cut.amount,orientation:cut.orientation},camera:{position,target,up,...(camera.aspect===undefined?{}:{aspect:camera.aspect})},offsets};
}
export function cutPlane(cut:InspectionCut,bounds:{min:AssemblyVector;max:AssemblyVector}){const axis=cut.axis==='longitudinal'?1:0,amount=Math.max(5,Math.min(95,cut.amount)),constant=bounds.max[axis]-(bounds.max[axis]-bounds.min[axis])*amount/100;return {normal:(axis===1?[0,-1,0]:[-1,0,0]) as AssemblyVector,constant};}
export function contextOpacity(enabled:boolean,selected:boolean){return enabled&&!selected?.2:1;}
export function cutCameraView(cut:InspectionCut){return cut.axis==='transversal'?'cross-cut':cut.orientation==='vertical'?'cut':'cut-horizontal';}
export function approximatePhotoCamera(report:any,partId:string,photoId:string,separation:number,cut:InspectionCut):SceneCamera|null{
 const assembly=report.assemblyView||defaultAssembly(report.componentesEvaluados||[]),part=assembly.parts.find((p:any)=>p.id===partId);if(!part)return null;const component=report.componentesEvaluados?.find((c:any)=>c.id===part.componentId);if(!component?.fotos?.some((p:any)=>p.id===photoId))return null;
 const point=assembly.points.find((p:any)=>p.partId===partId&&p.photoIds.includes(photoId)&&p.referenceZoneId),zone=photoReferenceZones(part.family,resolveCylinderReference(report)?.id).find(z=>z.id===point?.referenceZoneId),profile=studioProfile(part.family,resolveCylinderReference(report)?.id),span=Math.max(...profile.map(p=>p.axial))-Math.min(...profile.map(p=>p.axial)),base=studioPlacement(part,assembly.parts,separation,resolveCylinderReference(report)?.id),anchor=zone?.position||[0,(Math.min(...profile.map(p=>p.axial))+Math.max(...profile.map(p=>p.axial)))/2,0],target:AssemblyVector=[base[0]+anchor[1],base[1]-anchor[0],base[2]+anchor[2]];
 const direction:AssemblyVector=cut.enabled?studioViewDirection(cutCameraView(cut)):(zone?([.25,-anchor[0],Math.abs(anchor[2])>.1?anchor[2]:1.5] as AssemblyVector):[1,1,3]);if(Math.hypot(...direction)<.1)direction.splice(0,3,1,1,3);const length=Math.hypot(...direction),distance=Math.max(4,span*1.25);return {aspect:1.6,position:target.map((n,i)=>n+direction[i]/length*distance) as AssemblyVector,target,up:cut.enabled?studioViewUp(cutCameraView(cut)):[0,1,0]};
}

export function fitCameraAspect(camera:SceneCamera,currentAspect:number):SceneCamera{
 const factor=camera.aspect&&Number.isFinite(currentAspect)&&currentAspect>0&&Math.abs(camera.up[0])<.5?Math.max(1,camera.aspect/currentAspect):1;
 const delta=camera.position.map((n,i)=>n-camera.target[i]),distance=Math.hypot(...delta),scale=Math.min(factor,149/distance);
 return {...camera,position:camera.target.map((n,i)=>n+delta[i]*scale) as AssemblyVector,target:[...camera.target],up:[...camera.up],...(camera.aspect===undefined?{}:{aspect:currentAspect})};
}
