import Ajv from 'ajv';
import {clientProjection} from '../src/local/client-projection.js';
import {test} from 'node:test';import assert from 'node:assert/strict';
import {photoReferenceZones,validPhotoReferenceZone} from '../../shared/inspection-photo-zones.js';
import {defaultAssembly,makeAssemblyPoint,assemblyPointDetails,assemblyReferences} from '../../shared/cylinder-viewer.js';
import {assemblyViewSchema,validateAssemblyReferences} from '../src/local/assembly-view.js';
test('F1 stable zones by family, isolated anchors and empty invalid lookup',()=>{
 for(const family of ['camisa','vastago','tapa','piston','intermedio'] as const){const zones=photoReferenceZones(family);assert.ok(zones.length>=3);assert.equal(new Set(zones.map(z=>z.id)).size,zones.length);for(const zone of zones){assert.ok(validPhotoReferenceZone(family,zone.id));assert.ok(zone.position.every(Number.isFinite));assert.ok(zone.shot.length>5);}const first=zones[0].position[0];zones[0].position[0]=99;assert.equal(photoReferenceZones(family)[0].position[0],first);}
 assert.equal(validPhotoReferenceZone('tapa','v1:vastago:cromado'),false);
});
test('F2 reference selection preserves own photos through JSON and rejects foreign zone/photos',()=>{
 const components=[{id:'c',tipo:'Vástago',comentario:'Nota literal',recomendacion:'Acción literal',fotos:[{id:'p',nombre:'Foto propia',dataUrl:'data:image/jpeg;base64,AA=='}]}],state=defaultAssembly(components),zone=photoReferenceZones('vastago').find(z=>z.id==='v1:vastago:cromado');assert.ok(zone);
 const point=makeAssemblyPoint(state,components,{id:'q',partId:state.parts[0].id,position:zone.position,photoIds:['p'],observation:'',referenceZoneId:zone.id});
 const saved=JSON.parse(JSON.stringify({...state,points:[point]}));validateAssemblyReferences({assemblyView:saved,componentesEvaluados:components});
 assert.equal(saved.points[0].referenceZoneId,zone.id);assert.equal(assemblyPointDetails(saved,components,saved.points[0]).photos[0].id,'p');assert.match(assemblyReferences(saved,components)[0].label,/cromad/i);
 assert.throws(()=>makeAssemblyPoint(state,components,{...point,id:'x',referenceZoneId:'v1:tapa:taladros'}),/referencia|zona/i);
 assert.throws(()=>validateAssemblyReferences({assemblyView:{...saved,points:[{...point,referenceZoneId:'unknown'}]},componentesEvaluados:components}),/referencia|zona/i);
 assert.throws(()=>makeAssemblyPoint(state,components,{...point,id:'x',photoIds:['foreign']}),/foto/i);
 assert.ok((assemblyViewSchema as any).properties.points.items.properties.referenceZoneId);
});

test('F4 client projection retains zone identity without exposing internal fields',()=>{const components=[{id:'c',tipo:'Vástago',comentario:'Nota',recomendacion:'Acción',fotos:[{id:'p',nombre:'Foto',dataUrl:'data:image/jpeg;base64,AA=='}]}],state=defaultAssembly(components),zone=photoReferenceZones('vastago')[0],point=makeAssemblyPoint(state,components,{id:'q',partId:state.parts[0].id,position:zone.position,photoIds:['p'],observation:'',referenceZoneId:zone.id}),projected=clientProjection({componentesEvaluados:components,assemblyView:{...state,points:[{...point,internalNote:'private'}]},privateKey:'hidden'}, {documentCode:'INF',revision:1});assert.equal(projected.assemblyView.points[0].referenceZoneId,zone.id);assert.equal(projected.privateKey,undefined);assert.equal(projected.assemblyView.points[0].internalNote,undefined);});

test('F2 AJV accepts versioned optional zone and rejects unknown identifiers',()=>{const state={schemaVersion:1,modelVersion:'basic-v1',parts:[{id:'a',componentId:'c',family:'vastago',label:'Vástago',offset:[0,0,0]}],points:[{id:'p',partId:'a',position:[.3,1,0],photoIds:['photo'],observation:'',referenceZoneId:'v1:vastago:cromado'}]},validate=new Ajv({strict:false}).compile(assemblyViewSchema);assert.equal(validate(state),true);assert.equal(validate({...state,points:[{...state.points[0],referenceZoneId:'unknown'}]}),false);const legacy=structuredClone(state);delete (legacy.points[0] as any).referenceZoneId;assert.equal(validate(legacy),true);});
