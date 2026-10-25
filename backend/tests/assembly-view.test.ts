import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as assembly from '../../shared/cylinder-viewer.js';

const api=()=>assembly as any;
test('R144: foco directo de punto propio, sin saltar a otra pieza ni mutar datos',()=>{
 const state=api().defaultAssembly(components);state.points=[{id:'q2',partId:state.parts[1].id,photoIds:['p3'],position:[0,0,0],observation:''}];const before=JSON.stringify(state);
 assert.deepEqual(api().assemblyInitialSelection(state,{componentId:'c2',pointId:'q2'}),{selected:state.parts[1].id,visible:[state.parts[1].id],pointId:'q2'});
 assert.equal(api().assemblyInitialSelection(state,{componentId:'c1',pointId:'q2'}).pointId,'');
 assert.equal(api().assemblyInitialSelection(state,{componentId:'c2',pointId:'absent'}).selected,state.parts[1].id);
 assert.equal(api().assemblyInitialSelection(state,{}).visible.length,2);assert.equal(JSON.stringify(state),before);
});
const components=[{id:'c1',tipo:'Camisa',fotos:[{id:'p1',dataUrl:'/1',nombre:'1'},{id:'p2',dataUrl:'/2',nombre:'2'}],comentario:'No presenta corrosión.',recomendacion:'Revisar.'},{id:'c2',tipo:'Camisa',fotos:[{id:'p3',dataUrl:'/3',nombre:'3'}],comentario:'Texto de otra pieza.',recomendacion:''}];

test('R105: dos piezas de una familia conservan identidades y posiciones al ocultar otras',()=>{
 const state=api().defaultAssembly(components),before=JSON.stringify(components);
 assert.equal(state.parts.length,2);assert.equal(new Set(state.parts.map((p:any)=>p.id)).size,2);assert.equal(state.parts[0].componentId,'c1');assert.equal(state.parts[1].componentId,'c2');
 const part=state.parts[1];assert.deepEqual(api().assemblyPlacement(part,1,0),part.offset);
 assert.notDeepEqual(api().assemblyPlacement(part,1,100),api().assemblyPlacement(state.parts[0],0,100));
 assert.equal(JSON.stringify(components),before);
});

test('R106: punto con varias fotos propias, observación literal y anclaje local inmutable',()=>{
 const state=api().defaultAssembly(components),part=state.parts[0],position=[.5,1,0],before=JSON.stringify({state,components});
 const point=api().makeAssemblyPoint(state,components,{id:'q1',partId:part.id,position,photoIds:['p1','p2'],observation:''});
 const details=api().assemblyPointDetails({...state,points:[point]},components,point);
 assert.equal(details.observation,'No presenta corrosión.');assert.deepEqual(details.photos.map((p:any)=>p.id),['p1','p2']);
 position[0]=99;assert.equal(point.position[0],.5);assert.equal(JSON.stringify({state,components}),before);
 assert.throws(()=>api().makeAssemblyPoint(state,components,{id:'q2',partId:part.id,position:[0,0,0],photoIds:['p3'],observation:'Ajena'}),/foto/i);
 assert.throws(()=>api().makeAssemblyPoint(state,components,{id:'q2',partId:part.id,position:[NaN,0,0],photoIds:['p1'],observation:''}),/posici|coorden/i);
});

test('R106: foto o componente retirado queda pendiente; no resolver contra otra pieza',()=>{
 const state=api().defaultAssembly(components),point=api().makeAssemblyPoint(state,components,{id:'q1',partId:state.parts[0].id,position:[0,0,0],photoIds:['p1'],observation:'Nota puntual'});
 const changed=[{...components[0],fotos:[]},{...components[1],fotos:[...components[1].fotos,components[0].fotos[0]]}];
 const details=api().assemblyPointDetails(state,changed,point);assert.equal(details.photos.length,0);assert.deepEqual(details.missingPhotoIds,['p1']);assert.equal(details.observation,'Nota puntual');
 assert.equal(api().assemblyPointDetails(state,[components[1]],point).component,undefined);
});
