export type CylinderPiece='camisa'|'vastago'|'tapa'|'piston';
export type ProfilePoint={axial:number;radius:number};
export type CylinderZone={id:string;label:string;refs:string[];from:number;to:number;surface:'inner'|'outer'|'end'};
export type PieceDefinition={name:string;dimensionPiece:string;diagram:string;color:string;profile:ProfilePoint[];zones:CylinderZone[];exploded:[number,number,number]};
const profile=(points:number[][]):ProfilePoint[]=>points.map(([axial,radius])=>({axial,radius}));
export const cylinderPieces:Record<CylinderPiece,PieceDefinition>={
 camisa:{name:'Camisa',dimensionPiece:'Camisa',diagram:'camisa',color:'#407d89',exploded:[-1,-2.2,0],profile:profile([[-3.1,1.02],[2.3,1.02],[2.3,.85],[-3.1,.85],[-3.1,1.02]]),zones:[{id:'interior',label:'Superficie interior / bruñido',refs:['A1','A2','A3','A4','B'],from:.1,to:.85,surface:'inner'},{id:'exterior',label:'Superficie exterior',refs:['C','D','E'],from:.1,to:.85,surface:'outer'},{id:'boca',label:'Boca y extremo de la camisa',refs:['B'],from:.85,to:1,surface:'end'}]},
 vastago:{name:'Vástago',dimensionPiece:'Vástago',diagram:'vastago',color:'#a4b6c5',exploded:[.6,2.1,0],profile:profile([[-2.6,.25],[-2.05,.25],[-2.05,.33],[5.8,.33],[5.8,0],[-2.6,0],[-2.6,.25]]),zones:[{id:'cromado',label:'Superficie cromada',refs:['A1','A2','A3','A4'],from:.13,to:.95,surface:'outer'},{id:'rosca',label:'Extremo de unión / rosca referencial',refs:['B1','B2','C'],from:0,to:.13,surface:'end'}]},
 tapa:{name:'Tapa principal',dimensionPiece:'Tapa principal',diagram:'tapa',color:'#637b8b',exploded:[3.1,-.5,0],profile:profile([[2.3,1.16],[2.5,1.16],[2.5,.98],[3.05,.98],[3.05,.36],[2.75,.36],[2.75,.42],[2.55,.42],[2.55,.36],[2.3,.36],[2.3,1.16]]),zones:[{id:'exterior',label:'Cuerpo y brida exterior',refs:['A','C','D'],from:0,to:1,surface:'outer'},{id:'sellos',label:'Alojamiento interior de sellos',refs:['B'],from:.2,to:.8,surface:'inner'}]},
 piston:{name:'Pistón',dimensionPiece:'Pistón',diagram:'piston',color:'#bd9258',exploded:[-3.2,1.2,0],profile:profile([[-2.6,.83],[-2.44,.83],[-2.44,.75],[-2.28,.75],[-2.28,.83],[-1.94,.83],[-1.94,.75],[-1.78,.75],[-1.78,.83],[-1.6,.83],[-1.6,.33],[-2.6,.33],[-2.6,.83]]),zones:[{id:'exterior',label:'Diámetro exterior y extremos',refs:['A','C','D'],from:0,to:1,surface:'outer'},{id:'ranuras',label:'Ranuras de sellado',refs:['A'],from:.16,to:.82,surface:'outer'},{id:'interior',label:'Alojamiento del vástago',refs:['B'],from:0,to:1,surface:'inner'}]}
};
export const cylinderPieceIds=Object.keys(cylinderPieces) as CylinderPiece[];
export function dimensionKeys(piece:CylinderPiece){return piece==='camisa'?['A1','A2','A3','A4','B','C','D','E','F','G','H','I']:piece==='vastago'?['A1','A2','A3','A4','B1','B2','C','D','E','F','G','H','I']:['A','B','C','D'];}
export function dimensionRows(piece:CylinderPiece,values:Record<string,string>={},units:Record<string,string>={}){
 return [...new Set([...dimensionKeys(piece),...Object.keys(values),...Object.keys(units)])].map(key=>({key,value:values[key]??'',unit:units[key]??''}));
}
export function clipProfile(profile:ProfilePoint[],percent:number):ProfilePoint[]{
 if(profile.length<3||!Number.isFinite(percent)||profile.some(p=>!Number.isFinite(p.axial)||!Number.isFinite(p.radius)||p.radius<0)||percent<=0)return [];
 const copy=profile.map(p=>({...p}));if(percent>=100)return copy;
 const min=Math.min(...profile.map(p=>p.axial)),max=Math.max(...profile.map(p=>p.axial)),limit=min+(max-min)*percent/100,result:ProfilePoint[]=[];
 const points=copy[0].axial===copy[copy.length-1].axial&&copy[0].radius===copy[copy.length-1].radius?copy.slice(0,-1):copy;
 let previous=points[points.length-1];for(const point of points){const inside=point.axial<=limit,wasInside=previous.axial<=limit;if(inside!==wasInside){const t=(limit-previous.axial)/(point.axial-previous.axial);result.push({axial:limit,radius:previous.radius+t*(point.radius-previous.radius)});}if(inside)result.push({...point});previous=point;}
 if(result.length>=3)result.push({...result[0]});return result;
}
export function cylinderFamily(label:string):CylinderPiece|null{
 const value=label.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
 if(['camisa','cilindro / camisa','cilindro','tubo / camisa'].includes(value))return 'camisa';
 if(value==='vastago')return 'vastago';if(['tapa principal','tapa delantera'].includes(value))return 'tapa';if(['piston','piston / embolo','embolo'].includes(value))return 'piston';return null;
}
export function profileBounds(piece:CylinderPiece){const p=cylinderPieces[piece].profile;return {min:Math.min(...p.map(p=>p.axial)),max:Math.max(...p.map(p=>p.axial)),outer:Math.max(...p.map(p=>p.radius)),inner:Math.min(...p.map(p=>p.radius))};}
export function dimensionAnchor(piece:CylinderPiece,key:string):{axial:number;radius:number;kind:'diameter'|'length'}|null{
 const bounds=profileBounds(piece),length=bounds.max-bounds.min;
 if((piece==='camisa'||piece==='vastago')&&/^A[1-4]$/.test(key))return {axial:bounds.min+length*(.18+(Number(key[1])-1)*.21),radius:piece==='camisa'?bounds.inner:bounds.outer,kind:'diameter'};
 if((piece==='tapa'||piece==='piston')&&['A','B','C','D'].includes(key))return {axial:bounds.min+length*(key==='C'?.9:key==='A'?.1:.5),radius:key==='B'?bounds.inner:bounds.outer,kind:key==='D'?'length':'diameter'};
 if(piece==='camisa'&&['B','C','D','E'].includes(key))return {axial:bounds.min+length*(key==='B'?.05:.5),radius:key==='B'?bounds.inner:bounds.outer,kind:['D','E'].includes(key)?'length':'diameter'};
 return null;
}
export function pointZone(piece:CylinderPiece,axial:number,radius:number){
 const b=profileBounds(piece),t=(axial-b.min)/(b.max-b.min),zones=cylinderPieces[piece].zones;
 if(piece==='vastago')return t<.13?'rosca':'cromado';
 if(piece==='camisa')return t>.88?'boca':radius<(b.inner+b.outer)/2?'interior':'exterior';
 if(radius<(b.inner+b.outer)/2)return piece==='tapa'?'sellos':'interior';
 return piece==='piston'&&t>.16&&t<.82?'ranuras':zones[0].id;
}

import {clonePhotoRecipe,type PhotoRecipe} from './photo-inspection.js';
export type BasicPiece=CylinderPiece|'intermedio';
export type AssemblyVector=[number,number,number];
export type AssemblyPart={id:string;componentId?:string;family:BasicPiece;label:string;offset:AssemblyVector};
export type AssemblyPoint={id:string;partId:string;position:AssemblyVector;photoIds:string[];observation:string;photoViews?:{photoId:string;recipe:PhotoRecipe}[]};
export type AssemblyView={schemaVersion:1;modelVersion:'basic-v1';parts:AssemblyPart[];points:AssemblyPoint[]};
export type AssemblyComponent={id:string;tipo:string;posicion?:string;fotos:{id:string;nombre:string;dataUrl:string;rotation?:0|90|180|270;orientationMode?:'auto'|'manual';naturalWidth?:number;naturalHeight?:number}[];comentario:string;recomendacion:string};
export const basicPieceNames:Record<BasicPiece,string>={camisa:'Camisa',vastago:'Vástago',tapa:'Tapa principal',piston:'Pistón',intermedio:'Cuerpo intermedio'};
export const basicFamilies=Object.keys(basicPieceNames) as BasicPiece[];
export function defaultAssembly(components:AssemblyComponent[]):AssemblyView{
 const counts:Partial<Record<BasicPiece,number>>={};
 const parts=components.flatMap(component=>{
  const family:BasicPiece|null=cylinderFamily(component.tipo)||(/cuerpo intermedio/i.test(component.tipo)?'intermedio':null);if(!family)return [];
  const count=counts[family]||0;counts[family]=count+1;
  return [{id:'part:'+component.id,componentId:component.id,family,label:component.tipo+(component.posicion?' · '+component.posicion:''),offset:[count*.5,0,0] as AssemblyVector}];
 });
 return {schemaVersion:1,modelVersion:'basic-v1',parts,points:[]};
}
export function assemblyPlacement(part:AssemblyPart,index:number,separation:number):AssemblyVector{
 const base=part.family==='intermedio'?[0,-2.5,1.5]:cylinderPieces[part.family].exploded;
 return part.offset.map((value,i)=>value+(base[i]+(i===1?index*.35:0))*Math.max(0,Math.min(100,separation))/100) as AssemblyVector;
}
export function makeAssemblyPoint(state:AssemblyView,components:AssemblyComponent[],input:AssemblyPoint):AssemblyPoint{
 const part=state.parts.find(part=>part.id===input.partId),component=components.find(component=>component.id===part?.componentId);
 if(!part||!component)throw new Error('Vincula la pieza con un componente del informe.');
 if(state.points.some(point=>point.id===input.id))throw new Error('El punto ya existe.');
 if(input.position.length!==3||input.position.some(value=>!Number.isFinite(value)||Math.abs(value)>100))throw new Error('Posición del punto no válida.');
 if(!input.photoIds.length||input.photoIds.some(id=>!component.fotos.some(photo=>photo.id===id)))throw new Error('Selecciona fotos de esta pieza.');
 validatePointPhotoViews(input);
 return {...input,position:[...input.position],photoIds:[...new Set(input.photoIds)]};
}
export function validatePointPhotoViews(point:AssemblyPoint){
 if(point.photoViews===undefined)return;
 if(!Array.isArray(point.photoViews)||point.photoViews.length>200)throw new Error('Vistas de fotografía inválidas');
 const seen=new Set<string>();
 for(const view of point.photoViews){if(!view||typeof view.photoId!=='string'||!point.photoIds.includes(view.photoId)||seen.has(view.photoId)||view.recipe?.source?.id!==view.photoId)throw new Error('La vista requiere una foto propia del punto y una fuente coincidente');seen.add(view.photoId);clonePhotoRecipe(view.recipe);}
}
export function pointPhotoRecipe(point:AssemblyPoint,photoId:string){const view=point.photoViews?.find(view=>view.photoId===photoId);return view?clonePhotoRecipe(view.recipe):undefined;}
export function rememberPointPhotoView(point:AssemblyPoint,photoId:string,recipe:PhotoRecipe):AssemblyPoint{
 const views=point.photoViews?.filter(view=>view.photoId!==photoId).map(view=>({photoId:view.photoId,recipe:clonePhotoRecipe(view.recipe)}))||[];
 const next={...point,photoViews:[...views,{photoId,recipe:clonePhotoRecipe(recipe)}]};validatePointPhotoViews(next);return next;
}
export function pointWithPhotos(point:AssemblyPoint,photoIds:string[]):AssemblyPoint{
 const next={...point,photoIds:[...new Set(photoIds)],...(point.photoViews?{photoViews:point.photoViews.filter(view=>photoIds.includes(view.photoId)).map(view=>({photoId:view.photoId,recipe:clonePhotoRecipe(view.recipe)}))}:{})};validatePointPhotoViews(next);return next;
}
export function assemblyPointDetails(state:AssemblyView,components:AssemblyComponent[],point:AssemblyPoint){
 const part=state.parts.find(part=>part.id===point.partId),component=components.find(component=>component.id===part?.componentId);
 const photos=(component?.fotos||[]).filter(photo=>point.photoIds.includes(photo.id));
 return {part,component,photos,observation:point.observation.trim()?point.observation:component?.comentario||'',recommendation:component?.recomendacion||'',missingPhotoIds:point.photoIds.filter(id=>!photos.some(photo=>photo.id===id))};
}
