import test from 'node:test';import assert from 'node:assert/strict';import {selectPieceReferences,proposalDiagnostics} from './openai-piece-references.mjs';
const row=(id,scopeKey,sha)=>({id,scopeKey,heading:scopeKey,observations:['Rayas'],recommendations:['Fabricar vástago.'],source:{id,sha256:sha,page:3}});
test('referencias excluyen otra pieza, etapa, documento actual e identidad ausente',()=>{
 const selected=selectPieceReferences([row('good','vastago','other'),row('bad','tapa:principal','other'),row('same','vastago','self'),row('unknown','','other')],{scopeKey:'vastago',sourceSha256:'self',observation:'Rayas',currentText:'Fabricar vástago.'});
 assert.deepEqual(selected.map(r=>r.sourceId),['good']);
 assert.deepEqual(selectPieceReferences([row('stage3','intermedio:3','other')],{scopeKey:'intermedio:1',sourceSha256:'self',observation:'Rayas',currentText:'Bruñido mínimo.'}),[]);
});
test('diagnóstico conserva números nuevos, citas y contradicción de estado como errores',()=>{
 const packet={focus:{observation:'Rayas',currentText:'Fabricar vástago.'},references:[{id:'r1',text:'Fabricar vástago.'}]};
 assert.deepEqual(proposalDiagnostics({status:'proposal',paragraphs:[{text:'Fabricar 1 vástago.',citations:[{reference:'r1',quote:'Fabricar vástago.'}]}]},packet),['new_number']);
 assert.ok(proposalDiagnostics({status:'proposal',paragraphs:[{text:'Fabricar vástago.',citations:[{reference:'r1',quote:'Fabricar vástago.'},{reference:'r1',quote:'Fabricar vástago.'}]}]},packet).includes('duplicate_reference'));
 assert.deepEqual(proposalDiagnostics({status:'proposal',paragraphs:[]},packet),['status_paragraph_mismatch']);
 assert.ok(proposalDiagnostics({status:'proposal',paragraphs:[{text:'Fabricar vástago.',citations:[{reference:'r1',quote:'Cambiar todo'}]}]},packet).includes('non_literal_citation'));
 assert.deepEqual(proposalDiagnostics({status:'proposal',paragraphs:[{text:'Fabricar vástago.',citations:[{reference:'r1',quote:'Fabricar vástago.'}]}]},packet),[]);
});
