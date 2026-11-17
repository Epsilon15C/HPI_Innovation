import test from 'node:test';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {applyReviewedMethods} from './openai-reviewed-methods.mjs';
const text='Rectificar rosca de agujeros roscados.',sha=value=>createHash('sha256').update(value).digest('hex');
const item={id:'block',scopeKey:'camisa',source:{sha256:'source',page:2},observation:'Cara con corrosión.',recommendation:'Bruñido mínimo.\n'+text};
const review={status:'confirmed_method',blockId:'block',sourceSha256:'source',page:2,scopeKey:'camisa',clauseSha256:sha(text),clauseText:text,method:'repasado_con_macho',providedBy:'Bryan'};
test('método confirmado se adjunta como contexto sin reescribir la fuente o asignar color',()=>{
 const result=applyReviewedMethods(item,[review]);assert.equal(result.recommendation,item.recommendation);assert.equal(result.sourceObservation,item.observation);assert.ok(result.observation.includes('repasado con macho'));assert.equal(result.methodEvidence.length,1);assert.equal(result.classificationRecommendation,'Bruñido mínimo.\nRectificar rosca de agujeros roscados (método confirmado: repasado con macho).');assert.equal(item.observation,'Cara con corrosión.');assert.equal(result.level,undefined);const probe=applyReviewedMethods({...result,id:'block:probe',probeOf:'block',recommendation:text},[review]);assert.ok(!probe.classificationRecommendation.includes('Bruñido'));assert.equal(probe.methodEvidence.length,1);
});
test('otro informe, pieza o cláusula no hereda la aclaración',()=>{
 for(const patch of [{source:{sha256:'another',page:2}},{id:'other'},{scopeKey:'vastago'},{recommendation:'Pulido general.'}])assert.equal(applyReviewedMethods({...item,...patch},[review]).methodEvidence,undefined);
 assert.equal(applyReviewedMethods(item,[{...review,method:'clasificar_todo_verde'}]).methodEvidence,undefined);
});
