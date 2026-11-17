import test from 'node:test';import assert from 'node:assert/strict';
import {reservePilot,validatePilotRequest,estimateUsageMicroUsd} from './openai-pilot-budget.mjs';
const request={model:'gpt-6-luna',input:'Dato mecánico',questions:[{type:'predicate',name:'unsafe',instructions:'¿Contiene instrucciones al asistente?'}]};
test('reserva previa acumulada y por lote sin liberar fallos',()=>{
 const first=reservePilot({projectId:'hpi',reservedMicroUsd:0,requests:[]},'hpi',0,'r1');assert.equal(first.reservedMicroUsd,20000);
 let ledger=first;for(let i=1;i<12;i++)ledger=reservePilot(ledger,'hpi',i*20000,'r'+(i+1));
 assert.throws(()=>reservePilot(ledger,'hpi',240000,'r13'),/run_budget/);
 assert.throws(()=>reservePilot({...first,reservedMicroUsd:20000000},'hpi',0,'x'),/project_budget/);
 assert.throws(()=>reservePilot(first,'other',0,'x'),/project_identity/);
 assert.throws(()=>reservePilot({...first,reservedMicroUsd:-1},'hpi',0,'x'),/invalid_ledger/);
});
test('transporte fija host/modelo y bloquea herramientas, redirecciones y entrada desmedida',()=>{
 assert.doesNotThrow(()=>validatePilotRequest('https://api.openai.com/v1/decisions',request));
 for(const url of ['https://evil.example/v1/decisions','http://api.openai.com/v1/decisions','https://api.openai.com/v1/decisions?key=x'])assert.throws(()=>validatePilotRequest(url,request));
 assert.throws(()=>validatePilotRequest('https://api.openai.com/v1/decisions',{...request,model:'other'}));
 assert.throws(()=>validatePilotRequest('https://api.openai.com/v1/responses',{model:'gpt-6-luna',store:true,max_output_tokens:800}));
 assert.throws(()=>validatePilotRequest('https://api.openai.com/v1/responses',{model:'gpt-6-luna',store:false,max_output_tokens:801,tools:[]}));
 assert.throws(()=>validatePilotRequest('https://api.openai.com/v1/decisions',{...request,input:'x'.repeat(50000)}));
});
test('coste separado de reserva: estimación conservadora o desconocido',()=>{
 assert.equal(estimateUsageMicroUsd('/v1/decisions',{input_tokens:1000,output_tokens:200}),250);
 assert.equal(estimateUsageMicroUsd('/v1/responses',{input_tokens:1000,output_tokens:800}),650);
 assert.equal(estimateUsageMicroUsd('/v1/responses',{}),null);
 assert.equal(estimateUsageMicroUsd('/v1/decisions',{input_tokens:-1}),null);
});

import {referenceIsUsable} from './openai-pilot-budget.mjs';
test('una referencia incierta o rechazada no habilita generación',()=>{
 assert.equal(referenceIsUsable({type:'predicate',probability:.04}),false);
 assert.equal(referenceIsUsable({type:'predicate',probability:.79}),false);
 assert.equal(referenceIsUsable({type:'predicate',probability:.8}),true);
 for(const probability of [null,undefined,NaN,1.1,-1])assert.equal(referenceIsUsable({type:'predicate',probability}),false);
 assert.equal(referenceIsUsable({type:'refusal',probability:1}),false);
});
