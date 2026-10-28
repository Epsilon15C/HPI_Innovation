import test from 'node:test';import assert from 'node:assert/strict';
import {studioEntryKey,studioEntryPolicy,studioEntryDuration,studioViewerSessionKey,studioSeparationLabel} from '../../shared/studio-playback.js';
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

// R181: a new client document/version starts a fresh exploratory session.
test('R181 sesión cliente cambia por documento y versión; trabajador conserva edición',()=>{
 const a={id:'entrega',revision:1,documentCode:'INF-000010',savedRevision:10,ot:'2323'};
 const b={...a,documentCode:'INF-000011',savedRevision:2,ot:'2328'};
 assert.notEqual(studioViewerSessionKey('client',a),studioViewerSessionKey('client',b));
 assert.notEqual(studioViewerSessionKey('client',a),studioViewerSessionKey('client',{...a,savedRevision:11}));
 assert.equal(studioViewerSessionKey('client',a),studioViewerSessionKey('client',{...a}));
 assert.equal(studioViewerSessionKey(undefined,a),studioViewerSessionKey(undefined,b));
 assert.equal(studioViewerSessionKey(undefined,a),studioViewerSessionKey(undefined,{...a,savedRevision:11}));
});
test('R181 separación informa estado completo y porcentajes intermedios sin unidad mecánica',()=>{
 assert.equal(studioSeparationLabel(0),'Ensamblado');
 assert.equal(studioSeparationLabel(100),'Separado');
 assert.equal(studioSeparationLabel(42),'Separación 42 %');
});
