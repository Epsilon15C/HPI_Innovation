import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reportIdentity,reportListStatus} from '../../frontend/src/services/reportIdentity.js';
test('R135: mismo EV en dos informes conserva sus identidades INF por UUID',()=>{
 const saved=[{id:'one',ev:'EV-2332',documentCode:'INF-000011'},{id:'two',ev:'EV-2332',documentCode:'INF-000030'}];
 const draft={id:'two',ev:'EV-2332',savedRevision:4,referencia:'Cambio sin guardar'},original=structuredClone(draft);
 assert.deepEqual(reportIdentity(draft,saved),{primary:'INF-000030',secondary:'EV-2332',persisted:true});
 assert.equal(reportIdentity(saved[0],saved).primary,'INF-000011');assert.deepEqual(draft,original);
});
test('R135: estado confirmado Finalizado prevalece sobre Borrador local sin modificar la revisión',()=>{
 const draft={id:'one',ev:'EV-1',estado:'Borrador',savedRevision:1},saved=[{id:'one',ev:'EV-1',documentCode:'INF-000001',editingStatus:'finalizado' as const}];
 assert.equal(reportListStatus(draft,reportIdentity(draft,saved)),'Finalizado');assert.equal(draft.savedRevision,1);assert.equal(draft.estado,'Borrador');
 assert.equal(reportListStatus({...draft,savedEditingStatus:'finalizado'}),'Finalizado');
 assert.equal(reportListStatus(draft,reportIdentity(draft,[])),'Borrador');
});
test('R135: un borrador ajeno con EV coincidente no adopta INF ni se presenta como guardado',()=>{
 const saved=[{id:'saved',ev:'EV-2332',documentCode:'INF-000030'}],draft={id:'new-uuid-abc',ev:'EV-2332'};
 const identity=reportIdentity(draft,saved);assert.equal(identity.persisted,false);assert.ok(identity.primary.includes('EV-2332'));assert.ok(identity.secondary.includes('Sin guardar'));assert.ok(identity.secondary.includes('new-uuid'));assert.ok(!identity.primary.includes('INF'));
 assert.equal(reportIdentity({id:'new',ev:'EV-2333'},saved).secondary,'Sin guardar');
 assert.equal(reportIdentity({id:'known',ev:'EV-1',documentCode:'INF-000001'}).primary,'INF-000001');
});
