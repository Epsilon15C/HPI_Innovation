import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as assembly from '../../shared/cylinder-viewer.js';
const api=()=>assembly as any;
const point=()=>({id:'point-1',partId:'part-1',position:[0,0,0],photoIds:['photo-1','photo-2'],observation:'Nota literal'});
const recipe=(id='photo-1')=>({version:1,source:{id,name:'camisa.png',rotation:90},roi:{x:.1,y:.2,width:.4,height:.5},steps:[{tool:'edges',amount:.8}],edgeStyle:{mode:'isolated',color:'#00d9ff',background:'#101820',threshold:.25}});
test('R109: vistas por punto y foto se recuperan con orientación, zona y filtros independientes',()=>{
 const p=point(),original=JSON.stringify(p),spec=recipe(),saved=api().rememberPointPhotoView(p,'photo-1',spec),other=api().rememberPointPhotoView({...point(),id:'point-2'},'photo-1',{...recipe(),roi:{x:0,y:0,width:1,height:1}});
 assert.deepEqual(api().pointPhotoRecipe(saved,'photo-1'),spec);assert.notDeepEqual(api().pointPhotoRecipe(other,'photo-1'),spec);assert.equal(JSON.stringify(p),original);
 spec.roi.x=.3;assert.equal(api().pointPhotoRecipe(saved,'photo-1').roi.x,.1);
 const restored=api().pointPhotoRecipe(saved,'photo-1');restored.steps[0].amount=.1;assert.equal(api().pointPhotoRecipe(saved,'photo-1').steps[0].amount,.8);
 const second=api().rememberPointPhotoView(saved,'photo-2',recipe('photo-2'));assert.equal(second.photoViews.length,2);assert.equal(api().rememberPointPhotoView(second,'photo-1',recipe()).photoViews.length,2);
});
test('R109: no recordar recetas de otra foto ni de una foto no vinculada',()=>{
 assert.throws(()=>api().rememberPointPhotoView(point(),'photo-1',recipe('photo-2')),/foto|fuente/i);
 assert.throws(()=>api().rememberPointPhotoView(point(),'foreign',recipe('foreign')),/foto|vincul/i);
 assert.throws(()=>api().rememberPointPhotoView(point(),'photo-1',{...recipe(),roi:{x:2,y:0,width:.1,height:.1}}),/zona/i);
});
test('R109: editar fotos conserva sólo las vistas retenidas, sin modificar la marca anterior',()=>{
 const saved=api().rememberPointPhotoView(api().rememberPointPhotoView(point(),'photo-1',recipe()),'photo-2',recipe('photo-2')),before=JSON.stringify(saved);
 const edited=api().pointWithPhotos(saved,['photo-2']);assert.deepEqual(edited.photoIds,['photo-2']);assert.deepEqual(edited.photoViews.map((v:any)=>v.photoId),['photo-2']);assert.equal(JSON.stringify(saved),before);assert.equal(edited.observation,'Nota literal');
});
test('R109: marcas anteriores sin recetas siguen siendo legibles; restablecer guarda receta vacía',()=>{
 assert.equal(api().pointPhotoRecipe(point(),'photo-1'),undefined);
 const saved=api().rememberPointPhotoView(point(),'photo-1',{version:1,source:{id:'photo-1',rotation:0},steps:[]});assert.deepEqual(api().pointPhotoRecipe(saved,'photo-1').steps,[]);assert.equal(api().pointPhotoRecipe(saved,'photo-1').roi,undefined);
});
