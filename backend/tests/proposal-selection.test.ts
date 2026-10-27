import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chooseProposalReferences,storedProposalReferences} from '../src/local/rag-proposal-selection.js';
import {proposalPacket} from '../src/local/rag-proposal-engine.js';
import {proposalReference,selectedProposalReferences} from '../../frontend/src/services/sectionProposals.js';
const input={reportId:'private',componentId:'p',component:'Pistón',observation:'Rayaduras leves.',currentText:'',section:'recomendacion' as const};
const refs=[{id:'one',kind:'recomendacion',text:'Pulido de cara de toma.',component:'Pistón',sourceId:'s',sourceVersion:'v',sourceTitle:'Histórico',modelKey:'m',citation:'one-p1',reference:{},score:.9},{id:'two',kind:'recomendacion',text:'Pulido general del pistón.',component:'Pistón',sourceId:'s2',sourceVersion:'v2',sourceTitle:'Histórico2',modelKey:'m',citation:'two-p2',reference:{},score:.8}];
const context={package_sha256:'a'.repeat(64),data:{input,package:{references:refs}}};
test('R161: segunda referencia pasa a r1 sin confundir procedencia; legado y datos originales intactos',()=>{
 const before=structuredClone(context),chosen=chooseProposalReferences(context,['two']),packet=proposalPacket(input,chosen.references),data={referenceSelection:chosen.referenceSelection,packet};assert.deepEqual(storedProposalReferences(data,context),[refs[1]]);assert.deepEqual(storedProposalReferences({packet:{}},context),refs);assert.deepEqual(context,before);
 assert.equal(proposalReference(data,refs,'r1')?.id,'two');assert.equal(proposalReference(data,refs,'r2'),undefined);assert.equal(proposalReference({},refs,'r2')?.id,'two');assert.equal(proposalReference(data,refs,'r0'),undefined);
 assert.deepEqual(selectedProposalReferences({...data,paragraphs:[{text:'Pulido.',citations:[{reference:'r1',quote:'Pulido'}]}]} as any,refs,[0]),['two']);
 assert.throws(()=>storedProposalReferences({...data,packet:proposalPacket(input,refs)},context));assert.throws(()=>storedProposalReferences({...data,referenceSelection:{...chosen.referenceSelection!,packetBytes:0}},context));assert.throws(()=>chooseProposalReferences(context,['outside']));assert.throws(()=>chooseProposalReferences(context,[]));
});
