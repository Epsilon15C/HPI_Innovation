import test from 'node:test';import assert from 'node:assert/strict';
import {inspectionNavigation} from '../../shared/inspection-navigation.js';
test('R171: recorrer puntos y referencias generales conserva identidad y límites',()=>{
 const references=[{id:'a',partId:'s1',pointId:'p1'},{id:'b',partId:'s1',pointId:'p2'},{id:'c',partId:'s2'}],before=JSON.stringify(references);
 const first=inspectionNavigation(references,'s1','p1');assert.equal(first.index,0);assert.equal(first.previous,null);assert.equal(first.next,references[1]);
 const second=inspectionNavigation(references,'s1','p2');assert.equal(second.previous,references[0]);assert.equal(second.next,references[2]);
 const general=inspectionNavigation(references,'s2','');assert.equal(general.index,2);assert.equal(general.total,3);assert.equal(general.next,null);
 assert.equal(JSON.stringify(references),before);
});
test('R171: no confundir punto ajeno ni inventar referencia de una pieza sin hallazgos visuales',()=>{
 const refs=[{id:'a',partId:'s1',pointId:'p'},{id:'b',partId:'s2',pointId:'q'}];
 assert.equal(inspectionNavigation(refs,'s2','p').index,1);
 assert.equal(inspectionNavigation(refs,'s3','').index,-1);
 assert.equal(inspectionNavigation(refs,'s3','').next,refs[0]);
 assert.deepEqual(inspectionNavigation([],'',''),{index:-1,total:0,previous:null,next:null});
});
