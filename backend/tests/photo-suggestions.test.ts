import test from 'node:test';
import assert from 'node:assert/strict';
import {describePhoto,rankPhotoSuggestions,validateSuggestionPool,trySuggestedFilters,undoSuggestedFilters,type SuggestionPool} from '../../shared/photo-suggestions.js';
import type {PhotoPixels,PhotoRecipe} from '../../shared/photo-inspection.js';
const image=(width:number,height:number,at:(x:number,y:number)=>number):PhotoPixels=>{const data=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){let i=(y*width+x)*4;data[i]=data[i+1]=data[i+2]=at(x,y);data[i+3]=255;}return {width,height,data};};
const source=image(90,60,(x,y)=>40+(x*7+y*13)%170),descriptor=()=>describePhoto(source);
function pool():SuggestionPool{return {version:1,selectionSha256:'a'.repeat(64),cases:[
 {id:'CASO-002',ot:'2',page:3,group:'Rayas',utility:'detalle_visible',whole:descriptor(),zone:descriptor(),recipe:{version:1,steps:[{tool:'local-contrast',amount:.25,radius:8}]}},
 {id:'CASO-001',ot:'1',page:2,group:'Textura',utility:'detalle_visible',whole:descriptor(),zone:descriptor(),recipe:{version:1,steps:[{tool:'local-contrast',amount:.45,radius:12}]}},
 {id:'CASO-003',ot:'3',page:2,group:'Marcas',utility:'detalle_visible',whole:descriptor(),zone:descriptor(),recipe:{version:1,steps:[{tool:'dark-marks',amount:.7,radius:5,minArea:12}],edgeStyle:{mode:'outline',color:'#ff3b30',background:'#101820',threshold:.18}}},
 {id:'CASO-004',ot:'4',page:2,group:'Reflejos',utility:'referencia_iluminacion',whole:descriptor(),zone:descriptor(),recipe:{version:1,steps:[{tool:'edges',amount:1}]}},
 ]};}

test('R113: descriptor acotado, determinista e inmutable; distingue luz y textura',()=>{
 const before=source.data.slice(),a=descriptor();assert.deepEqual(a,descriptor());assert.deepEqual(source.data,before);assert.equal(a.values.length,20);assert.ok(a.values.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
 assert.notDeepEqual(describePhoto(image(80,80,()=>40)),describePhoto(image(80,80,()=>200)));
 assert.notDeepEqual(describePhoto(image(80,80,()=>120)),describePhoto(image(80,80,(x,y)=>((x+y)%2)?60:180)));
 assert.doesNotThrow(()=>describePhoto(image(1600,900,(x,y)=>(x+y)%256)));
});
test('R113: zona de consulta usa sólo sus píxeles y rechaza coordenadas inválidas',()=>{
 const data=image(100,50,x=>x<50?30:220),left=describePhoto(data,{x:0,y:0,width:.5,height:1});assert.deepEqual(left,describePhoto(image(50,50,()=>30)));assert.notDeepEqual(left,describePhoto(data));
 assert.throws(()=>describePhoto(data,{x:.9,y:0,width:.5,height:1}));
});
test('R113: ranking estable, familias distintas y pool vacío sin recetas inventadas',()=>{
 const p=pool(),original=structuredClone(p),out=rankPhotoSuggestions(descriptor(),p,false);assert.deepEqual(out.map(x=>x.reference.id),['CASO-001','CASO-003']);assert.deepEqual(out,rankPhotoSuggestions(descriptor(),{...p,cases:[...p.cases].reverse()},false));assert.deepEqual(p,original);assert.equal(rankPhotoSuggestions(descriptor(),{...p,cases:[]},false).length,0);
 assert.equal(rankPhotoSuggestions(describePhoto(image(30,30,()=>120)),p,false).length,0);
});
test('R113: consulta de zona cambia las referencias; sólo tres familias y límite de utilidad',()=>{
 const p=pool(),dark=describePhoto(image(70,50,(x,y)=>10+(x+y)%20));p.cases[0].whole=dark;p.cases[0].zone=descriptor();p.cases[1].zone=dark;
 assert.equal(rankPhotoSuggestions(descriptor(),p,false)[0].reference.id,'CASO-001');assert.equal(rankPhotoSuggestions(descriptor(),p,true)[0].reference.id,'CASO-002');
 p.cases.push({...p.cases[2],id:'CASO-005',recipe:{version:1,steps:[{tool:'gamma',amount:1.3}]}},{...p.cases[2],id:'CASO-006',recipe:{version:1,steps:[{tool:'scratches',amount:.6}]}});assert.equal(rankPhotoSuggestions(descriptor(),p,false).length,3);
});
test('R113: índice inválido no se acepta como sugerencia',()=>{
 for(const mutate of [(p:any)=>p.version=2,(p:any)=>p.cases[0].whole.values[0]=NaN,(p:any)=>p.cases[0].zone.values=[1],(p:any)=>p.cases[0].recipe.steps[0].amount=20,(p:any)=>p.cases[0].id='../case',(p:any)=>p.cases[0].utility='diagnostico_confirmado']){const p=pool();mutate(p);assert.throws(()=>validateSuggestionPool(p));}
 assert.doesNotThrow(()=>validateSuggestionPool(pool()));
});
test('R113: clic copia sólo filtros; identidad, giro y zona propios conservados',()=>{
 const current:PhotoRecipe={version:1,source:{id:'foto-actual',name:'Foto.jpg',rotation:90},roi:{x:.1,y:.2,width:.4,height:.5},steps:[{tool:'gamma',amount:1.4}]};
 const suggestion=rankPhotoSuggestions(descriptor(),pool(),false)[1];suggestion.recipe.source={id:'ajena',rotation:270};suggestion.recipe.roi={x:.8,y:.8,width:.1,height:.1};const before=structuredClone(current),reference=structuredClone(suggestion);
 const trial=trySuggestedFilters(current,suggestion);assert.deepEqual(trial.recipe.source,current.source);assert.deepEqual(trial.recipe.roi,current.roi);assert.deepEqual(trial.recipe.steps,suggestion.recipe.steps);assert.deepEqual(current,before);assert.deepEqual(suggestion,reference);trial.recipe.steps[0].amount=.1;assert.equal(suggestion.recipe.steps[0].amount,.7);
});
test('R113: deshacer preserva una zona posterior y no pisa filtros editados a mano',()=>{
 const current:PhotoRecipe={version:1,source:{id:'actual',rotation:0},steps:[{tool:'contrast',amount:.2}]},trial=trySuggestedFilters(current,rankPhotoSuggestions(descriptor(),pool(),false)[0]);const moved={...trial.recipe,roi:{x:.2,y:.1,width:.5,height:.5}};
 const undone=undoSuggestedFilters(moved,trial.undo)!;assert.deepEqual(undone.steps,current.steps);assert.deepEqual(undone.roi,moved.roi);assert.equal(undoSuggestedFilters({...moved,steps:[{tool:'gamma',amount:2}]},trial.undo),null);assert.deepEqual(moved.steps,trial.recipe.steps);
});
