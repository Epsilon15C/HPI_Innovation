import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reportIdentity,reportListStatus} from '../../frontend/src/services/reportIdentity.js';

test('R135: informes conservan sus identidades INF por UUID',()=>{
 const saved=[{id:'one',documentCode:'INF-000011'},{id:'two',documentCode:'INF-000030'}];
 const draft={id:'two',savedRevision:4,referencia:'Cambio sin guardar'},original=structuredClone(draft);
 assert.deepEqual(reportIdentity(draft,saved),{primary:'INF-000030',secondary:'',persisted:true});
 assert.equal(reportIdentity(saved[0],saved).primary,'INF-000011');assert.deepEqual(draft,original);
});

test('R135: estado confirmado Finalizado prevalece sobre Borrador local sin modificar la revisión',()=>{
 const draft={id:'one',estado:'Borrador',savedRevision:1},saved=[{id:'one',documentCode:'INF-000001',editingStatus:'finalizado' as const}];
 assert.equal(reportListStatus(draft,reportIdentity(draft,saved)),'Finalizado');assert.equal(draft.savedRevision,1);assert.equal(draft.estado,'Borrador');
 assert.equal(reportListStatus({...draft,savedEditingStatus:'finalizado'}),'Finalizado');
 assert.equal(reportListStatus(draft,reportIdentity(draft,[])),'Borrador');
});

test('R135: un borrador ajeno sin guardar no adopta INF ni se presenta como guardado',()=>{
 const saved=[{id:'saved',documentCode:'INF-000030'}],draft={id:'new-uuid-abc'};
 const identity=reportIdentity(draft,saved);assert.equal(identity.persisted,false);assert.equal(identity.primary,'Borrador');assert.ok(identity.secondary.includes('Sin guardar'));assert.ok(!identity.primary.includes('INF'));
 assert.equal(reportIdentity({id:'new'},saved).secondary,'Sin guardar');
 assert.equal(reportIdentity({id:'known',documentCode:'INF-000001'}).primary,'INF-000001');
});
