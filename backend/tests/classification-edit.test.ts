import {test} from 'node:test';import assert from 'node:assert/strict';
import {patchEvaluationComponent} from '../../frontend/src/utils/hpiRules.js';
import {materializeClassification,reconcileAssessmentEdit,applyClassificationRun,copyWithoutClassification} from '../../frontend/src/services/classificationState.js';
import {assemblyReferences,pointAssessmentTarget,assessmentLevels} from '../../shared/cylinder-viewer.js';
import {workClassificationInput,targetClassificationSignature,classificationSignature} from '../../frontend/src/services/workClassification.js';
test('R132: editar una pieza invalida sólo propuestas automáticas dependientes',()=>{
 const source={type:'classification',runId:'11111111-1111-4111-8111-111111111111',status:'current'},manual={type:'manual'};
 const report:any={id:'r',componentesEvaluados:[{id:'a',tipo:'Camisa',comentario:'Rayas',recomendacion:'Pulido',fotos:[],workAssessment:'minor',workAssessmentSource:source},{id:'b',tipo:'Vástago',comentario:'Otra',recomendacion:'Fabricar',fotos:[],workAssessment:'work',workAssessmentSource:manual}],assemblyView:{parts:[{id:'part',componentId:'a'}],points:[{id:'p',partId:'part',observation:'Zona',workAssessment:'minor',workAssessmentSource:source},{id:'q',partId:'part',observation:'Zona manual',workAssessment:'good',workAssessmentSource:manual}]}};
 const patch=patchEvaluationComponent(report,'a',{comentario:'Nueva observación'}) as any;
 assert.equal(patch.componentesEvaluados[0].workAssessment,undefined);assert.equal(patch.componentesEvaluados[0].workAssessmentSource.status,'stale');assert.equal(patch.componentesEvaluados[1].workAssessment,'work');
 assert.equal(patch.assemblyView.points[0].workAssessment,undefined);assert.equal(patch.assemblyView.points[0].workAssessmentSource.status,'stale');assert.equal(patch.assemblyView.points[1].workAssessment,'good');
 assert.equal(report.componentesEvaluados[0].workAssessment,'minor','No mutar el estado anterior');
});
test('R132: históricos, manual y copia conservan la autoridad correcta al clasificar/editar',()=>{
 const legacy:any={id:'legacy',workClassificationRunId:'11111111-1111-4111-8111-111111111111',componentesEvaluados:[{id:'a',tipo:'Camisa',comentario:'Rayas',recomendacion:'Pulir',fotos:[],workAssessment:'minor'},{id:'b',tipo:'Vástago',comentario:'Desgaste',recomendacion:'Fabricar',fotos:[],workAssessment:'work'}]};
 const normalized=materializeClassification(legacy);assert.equal(normalized.workClassificationRunId,undefined);assert.equal(normalized.componentesEvaluados[0].workAssessmentSource?.type,'classification');assert.equal(legacy.componentesEvaluados[0].workAssessmentSource,undefined);
 const edited=reconcileAssessmentEdit(legacy,{...legacy,componentesEvaluados:legacy.componentesEvaluados.map((c:any)=>c.id==='a'?{...c,comentario:'Nuevas rayas'}:c)});assert.equal(edited.componentesEvaluados[0].workAssessment,undefined);assert.equal(edited.componentesEvaluados[1].workAssessment,'work');
 const manual:any={...normalized,componentesEvaluados:normalized.componentesEvaluados.map((c:any)=>c.id==='a'?{...c,workAssessment:'good',workAssessmentSource:{type:'manual'}}:c)};
 const run:any={id:'22222222-2222-4222-8222-222222222222',results:[{kind:'component',id:'a',levels:['work']},{kind:'component',id:'b',levels:['minor']}]};
 assert.equal(applyClassificationRun(manual,run).componentesEvaluados?.[0].workAssessment,'good');assert.equal(applyClassificationRun(manual,run,{kind:'component',id:'a'}).componentesEvaluados?.[0].workAssessment,'work');
 const copy=copyWithoutClassification(manual);assert.equal(copy.componentesEvaluados[0].workAssessment,'good');assert.equal(copy.componentesEvaluados[1].workAssessment,undefined);assert.equal(copy.componentesEvaluados[1].workAssessmentSource,undefined);
 const photoEdit=reconcileAssessmentEdit(normalized,{...normalized,dimensiones:{},componentesEvaluados:normalized.componentesEvaluados.map(c=>({...c,fotos:[{id:'photo',nombre:'foto',dataUrl:'data:image/png;base64,AA=='}]}))});assert.equal(photoEdit.componentesEvaluados[0].workAssessmentSource?.type,'classification');assert.equal(photoEdit.componentesEvaluados[0].workAssessment,'minor');
});
test('R132: punto pendiente independiente no hereda verde y revisión no cambia por otra pieza',()=>{
 const component:any={id:'a',tipo:'Camisa',comentario:'Texto',recomendacion:'Pulir',fotos:[],workAssessment:'good'},point:any={id:'p',partId:'part',position:[1,0,0],photoIds:['photo'],observation:'Zona',workAssessmentIndependent:true};
 assert.deepEqual(assessmentLevels(pointAssessmentTarget(point,component)),['pending']);
 const state:any={parts:[{id:'part',componentId:'a',family:'camisa',label:'Camisa',offset:[0,0,0]}],points:[point]};assert.deepEqual(assemblyReferences(state,[component])[0].levels,['pending']);
 const first:any={id:'r',componentesEvaluados:[component,{...component,id:'b'}],assemblyView:state},second={...first,componentesEvaluados:[component,{...component,id:'b',comentario:'Cambió sólo otra pieza'}]};
 assert.equal(targetClassificationSignature(workClassificationInput(first),'point','p'),targetClassificationSignature(workClassificationInput(second),'point','p'));
 assert.deepEqual(workClassificationInput({...first,componentesEvaluados:[]}).points,[]);
});
test('R132: una respuesta tardía no reemplaza una decisión manual posterior ni texto nuevo',()=>{
 const source:any={id:'r',componentesEvaluados:[{id:'a',tipo:'Camisa',comentario:'Rayas',recomendacion:'Pulir',fotos:[],workAssessment:'minor',workAssessmentIndependent:true,workAssessmentSource:{type:'manual'}}]},run:any={id:'22222222-2222-4222-8222-222222222222',results:[{kind:'component',id:'a',levels:['good']}]};
 const guard={inputSignature:classificationSignature(workClassificationInput(source)),manualDecision:JSON.stringify(['minor',undefined,{type:'manual'},true])},replace:any={kind:'component',id:'a'};
 const changed={...source,componentesEvaluados:[{...source.componentesEvaluados[0],workAssessment:'work'}]};
 assert.deepEqual((applyClassificationRun as any)(changed,run,replace,guard),{});
 assert.deepEqual((applyClassificationRun as any)({...source,savedEditingStatus:'finalizado'},run,replace,guard),{});
 assert.equal((applyClassificationRun as any)(source,run,replace,guard).componentesEvaluados[0].workAssessment,'good');
 assert.deepEqual((applyClassificationRun as any)({...source,componentesEvaluados:[{...source.componentesEvaluados[0],comentario:'Otro texto'}]},run,replace,guard),{});
});
