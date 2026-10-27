import test from 'node:test';import assert from 'node:assert/strict';
import {motionBlend,motionEase} from '../../shared/report-motion.js';
test('R172: transición acotada, monotónica y final inmediato para movimiento reducido',()=>{
 assert.equal(motionEase(0,620),0);assert.equal(motionEase(620,620),1);assert.equal(motionEase(900,620),1);assert.equal(motionEase(10,620,true),1);assert.equal(motionEase(10,0),1);
 const values=Array.from({length:11},(_,i)=>motionEase(i*62,620));assert.ok(values.every((value,i)=>Number.isFinite(value)&&value>=0&&value<=1&&(i===0||value>=values[i-1])));
 assert.equal(motionBlend(.01,true),1);assert.ok(Number.isFinite(motionBlend(NaN)));assert.equal(motionBlend(-1),0);
});
test('R172: aproximación independiente de60/30cuadros sin rebote ni deriva',()=>{
 const run=(frames:number)=>{let x=0;for(let i=0;i<frames;i++)x+=(1-x)*motionBlend(1/frames);return x;};
 assert.ok(Math.abs(run(30)-run(60))<1e-10);assert.ok(run(30)>.999&&run(30)<=1);
});
import {assemblyCalloutLayout} from '../../shared/cylinder-viewer.js';
test('R172: etiqueta estable al cruzar el centro sin falsear el anclaje móvil',()=>{
 const before=assemblyCalloutLayout([{id:'point:a',x:400,y:160}],600,400,'point:a',{'point:a':'right'});
 const after=assemblyCalloutLayout([{id:'point:a',x:280,y:160}],600,400,'point:a',{'point:a':'right'});
 assert.equal(before[0].side,'right');assert.equal(after[0].side,'right');assert.equal(after[0].anchorX,280);
 assert.equal(assemblyCalloutLayout([{id:'point:a',x:280,y:160}],600,400)[0].side,'left');
});
