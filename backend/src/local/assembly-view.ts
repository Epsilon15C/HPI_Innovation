const id={type:'string',minLength:1,maxLength:200},vector={type:'array',minItems:3,maxItems:3,items:{type:'number',minimum:-100,maximum:100}};
// Before AJV coercion: null/string coordinates must never silently become zero/numbers.
export function validateRawAssemblyVectors(content:any){
 const state=content?.assemblyView;if(!state||typeof state!=='object')return;
 const vectors=[...(Array.isArray(state.parts)?state.parts.map((part:any)=>part?.offset):[]),...(Array.isArray(state.points)?state.points.map((point:any)=>point?.position):[])];
 if(vectors.some(value=>!Array.isArray(value)||value.length!==3||value.some(coordinate=>typeof coordinate!=='number'||!Number.isFinite(coordinate)||Math.abs(coordinate)>100)))throw Object.assign(new Error('Coordenadas 3D inválidas'),{statusCode:400});
}
export const assemblyViewSchema={type:'object',additionalProperties:false,required:['schemaVersion','modelVersion','parts','points'],properties:{
 schemaVersion:{const:1},modelVersion:{const:'basic-v1'},
 parts:{type:'array',maxItems:32,items:{type:'object',additionalProperties:false,required:['id','family','label','offset'],properties:{id,componentId:id,family:{enum:['camisa','vastago','tapa','piston','intermedio']},label:{type:'string',maxLength:200},offset:vector}}},
 points:{type:'array',maxItems:2000,items:{type:'object',additionalProperties:false,required:['id','partId','position','photoIds','observation'],properties:{id,partId:id,position:vector,photoIds:{type:'array',minItems:1,maxItems:200,uniqueItems:true,items:id},observation:{type:'string',maxLength:20000}}}}
}};
export function validateAssemblyReferences(content:any){
 const state=content.assemblyView;if(!state)return;
 const reject=(message:string):never=>{throw Object.assign(new Error(message),{statusCode:400});};
 if(new Set(state.parts.map((part:any)=>part.id)).size!==state.parts.length||new Set(state.points.map((point:any)=>point.id)).size!==state.points.length)reject('Identificadores 3D duplicados');
 const allPhotos=new Set(content.componentesEvaluados.flatMap((component:any)=>component.fotos.map((photo:any)=>photo.id)));
 for(const point of state.points){
  const part=state.parts.find((part:any)=>part.id===point.partId);if(!part)reject('La pieza del punto no existe');
  if(!part.componentId)reject('El punto requiere un componente del informe');
  const component=content.componentesEvaluados.find((component:any)=>component.id===part.componentId);
  // A removed component/photo stays pending. Never resolve it against another piece.
  if(component&&point.photoIds.some((id:string)=>allPhotos.has(id)&&!component.fotos.some((photo:any)=>photo.id===id)))reject('La foto del punto pertenece a otra pieza');
 }
}
