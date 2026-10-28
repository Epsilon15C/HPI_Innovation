import test from 'node:test';import assert from 'node:assert/strict';
import {studioEntryKey,studioEntryPolicy,studioEntryDuration} from '../../shared/studio-playback.js';
test('R178 las entregas con id genérico mantienen entradas propias por documento y versión',()=>{
 const a={id:'entrega',revision:1,documentCode:'INF-000010',savedRevision:10,ot:'2323'};
 const b={...a,documentCode:'INF-000011',ot:'2328'};
 assert.notEqual(studioEntryKey(a),studioEntryKey(b));
 assert.notEqual(studioEntryKey(a),studioEntryKey({...a,savedRevision:11}));
 assert.equal(studioEntryKey(a),studioEntryKey({...a}));
});
test('R178 primera entrada y repetición explícita; reducido/oculto no fuerza movimiento',()=>{
 assert.equal(studioEntryPolicy({seen:false,replay:0,reduced:false,active:true}),true);
 assert.equal(studioEntryPolicy({seen:true,replay:0,reduced:false,active:true}),false);
 assert.equal(studioEntryPolicy({seen:true,replay:2,reduced:false,active:true}),true);
 assert.equal(studioEntryPolicy({seen:false,replay:2,reduced:true,active:true}),false);
 assert.equal(studioEntryPolicy({seen:false,replay:2,reduced:false,active:false}),false);
 assert.ok(studioEntryDuration>=1200&&studioEntryDuration<=2500);
});
