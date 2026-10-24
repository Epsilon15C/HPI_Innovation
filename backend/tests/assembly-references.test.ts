import {test} from 'node:test';import assert from 'node:assert/strict';
import * as assembly from '../../shared/cylinder-viewer.js';
const api=assembly as any;
test('R126: sustituir una referencia de pieza por un punto no conserva etiquetas retiradas',()=>{
 const components=[{id:'c',tipo:'Camisa',fotos:[{id:'f',nombre:'Foto',dataUrl:'/foto.jpg'}],comentario:'Observación real',recomendacion:'Pulir'}],state=assembly.defaultAssembly(components),old=assembly.assemblyReferences(state,components),anchors=old.map(r=>({id:r.id,x:100,y:100}));
 state.points=[{id:'new',partId:state.parts[0].id,position:[1,0,0],photoIds:['f'],observation:''}];const current=assembly.assemblyReferences(state,components);
 const labels=api.assemblyCurrentCallouts?.(anchors,current,[state.parts[0].id],320,270)||assembly.assemblyCalloutLayout(anchors,320,270);
 assert.equal(labels.length,0,'El fotograma anterior no debe dibujar la referencia general retirada');
 const newAnchors=[...anchors,{id:current[0].id,x:120,y:120}],fresh=api.assemblyCurrentCallouts?.(newAnchors,current,[state.parts[0].id],320,270)||[];assert.deepEqual(fresh.map((l:any)=>l.id),[current[0].id]);assert.deepEqual(api.assemblyCurrentCallouts(newAnchors,current,[],320,270),[]);
});
test('R123: niveles combinados conservan herencia, franjas y rechazo de mezclas contradictorias',()=>{
 const components:any[]=[{id:'c',tipo:'Camisa',fotos:[{id:'f',nombre:'Foto',dataUrl:'data:image/png;base64,AA=='}],comentario:'Observación literal',recomendacion:'Recomendación literal',workAssessment:'good'}];
 const state=assembly.defaultAssembly(components);state.points=[{id:'p',partId:state.parts[0].id,position:[1,0,0],photoIds:['f'],observation:'Punto literal',workAssessment:'work',workAssessments:['minor','work']} as any];
 const before=JSON.stringify({state,components}),ref=api.assemblyReferences(state,components)[0];assert.deepEqual(ref.levels,['minor','work']);assert.equal(ref.status,'work');assert.deepEqual(api.assemblyPartLevels?.(state,components,state.parts[0].id),['minor','work']);
 const projected=clientProjection({componentesEvaluados:components,assemblyView:state,repuestos:[],trabajos:[],conclusiones:[]},{documentCode:'INF',revision:3});assert.deepEqual(projected.assemblyView.points[0].workAssessments,['minor','work']);
 for(const levels of [['good','work'],['work','work'],['urgent'],[]])assert.throws(()=>assembly.makeAssemblyPoint({...state,points:[]},components,{...state.points[0],workAssessments:levels} as any),/semáforo|niveles/i);
 assert.equal(JSON.stringify({state,components}),before);
});
import {clientProjection} from '../src/local/client-projection.js';
test('R121: referencias por evidencia propia, puntos conservados y apertura en mínimo',()=>{
 const components=[{id:'c1',tipo:'Camisa',fotos:[{id:'p1',nombre:'Camisa',dataUrl:'/one.jpg'}],comentario:'Rayas descritas en la fuente.',recomendacion:''},{id:'c2',tipo:'Vástago',fotos:[{id:'p2',nombre:'Vástago',dataUrl:'/two.jpg'}],comentario:'Observación de vástago.',recomendacion:''},{id:'c3',tipo:'Pistón',fotos:[],comentario:'Sin foto.',recomendacion:''}];
 const state=assembly.defaultAssembly(components),point={id:'saved',partId:state.parts[0].id,position:[.8,.2,0] as assembly.AssemblyVector,photoIds:['p1'],observation:'Punto guardado'};state.points=[point];const before=JSON.stringify({state,components});
 const refs=api.assemblyReferences?.(state,components)||[];assert.equal(refs.length,2);assert.equal(refs[0].pointId,'saved');assert.deepEqual(refs[0].position,point.position);assert.equal(refs[1].partId,state.parts[1].id);assert.equal(refs[1].kind,'component');assert.ok(!refs.some((r:any)=>r.partId===state.parts[2].id));assert.equal(JSON.stringify({state,components}),before);assert.equal(api.assemblyDefaultSeparation??35,0);
});
test('R121: etiquetas legibles dentro del visor, sin solaparse y selección conservada',()=>{
 const anchors=Array.from({length:20},(_,i)=>({id:'ref-'+i,x:150+i,y:100+i})),layout=api.assemblyCalloutLayout?.(anchors,320,270,'ref-19')||[];
 assert.ok(layout.length>=4);assert.ok(layout.some((r:any)=>r.id==='ref-19'));assert.ok(layout.length<anchors.length);
 for(const r of layout){assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=320&&r.y+r.height<=270);for(const other of layout.filter((a:any)=>a.id!==r.id)){const intersects=r.x<other.x+other.width&&r.x+r.width>other.x&&r.y<other.y+other.height&&r.y+r.height>other.y;assert.equal(intersects,false);}}
});
test('R122: semáforo manual, herencia explícita y proyección sin inferir por palabras',()=>{
 const components:any[]=[{id:'c1',tipo:'Camisa',fotos:[{id:'p1',nombre:'Foto',dataUrl:'data:image/png;base64,AA=='}],comentario:'No presenta corrosión.',recomendacion:'',workAssessment:'minor'},{id:'c2',tipo:'Pistón',fotos:[{id:'p2',nombre:'Foto',dataUrl:'data:image/png;base64,AA=='}],comentario:'Llegó en buen estado.',recomendacion:''}];
 const state=assembly.defaultAssembly(components);state.points=[{id:'p',partId:state.parts[0].id,position:[1,0,0],photoIds:['p1'],observation:'Texto propio',workAssessment:'work'} as any];
 const before=JSON.stringify({state,components}),refs=api.assemblyReferences(state,components);
 assert.equal(refs[0].status,'work');assert.equal(refs[1].status,'pending');delete (state.points[0] as any).workAssessment;assert.equal(api.assemblyReferences(state,components)[0].status,'minor');
 for(const value of ['good','minor','work','pending'])assert.ok(api.workAssessmentLabels?.[value]);
 assert.throws(()=>assembly.makeAssemblyPoint({...state,points:[]},components,{...state.points[0],workAssessment:'approved'} as any),/estado|semáforo/i);
 (state.points[0] as any).workAssessment='work';const projected=clientProjection({id:'r',cliente:'Cliente',componentesEvaluados:components,assemblyView:state,repuestos:[],trabajos:[],conclusiones:[]},{documentCode:'INF',revision:2});assert.equal(projected.componentesEvaluados[0].workAssessment,'minor');assert.equal(projected.assemblyView.points[0].workAssessment,'work');assert.equal(JSON.stringify({state,components}),before);
});
