import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calendarPosition,wheelPreviewZoom} from '../../shared/capture-viewport.js';
test('R87: calendario queda dentro de la ventana, abre arriba y admite altura pequeña',()=>{
 for(const viewport of [{width:1280,height:720},{width:391,height:660},{width:320,height:240}]){
  for(const top of [30,viewport.height-60]){
   const anchor={left:viewport.width-110,top,bottom:top+38},p=calendarPosition(anchor,viewport,340);
   assert.ok(p.left>=8&&p.left+p.width<=viewport.width-8);
   assert.ok(p.top>=8&&p.top+p.maxHeight<=viewport.height-8);
   assert.ok(p.maxHeight>0);if(top>viewport.height/2)assert.ok(p.top<top);
  }
 }
});
test('R86: rueda acerca y aleja con límites sin alterar la escala con delta cero',()=>{
 assert.equal(wheelPreviewZoom(100,-120),110);assert.equal(wheelPreviewZoom(100,120),90);
 assert.equal(wheelPreviewZoom(200,-1),200);assert.equal(wheelPreviewZoom(25,1),25);assert.equal(wheelPreviewZoom(100,0),100);
});
