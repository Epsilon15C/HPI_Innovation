import {test} from 'node:test';
import assert from 'node:assert/strict';
const applySug=(component:any,item:any)=>{const afterText=(component.recomendacion?component.recomendacion+'\n':'')+item.text;return {recomendacion:afterText,appliedAiSuggestions:[...(component.appliedAiSuggestions||[]),{id:'sug-'+(component.appliedAiSuggestions?.length||0),target:'recomendacion',beforeText:component.recomendacion||'',afterText,citation:{contextId:'ctx',referenceId:item.id,kind:item.kind,modelKey:item.modelKey}}]};};
const applyProp=(component:any,_reportId:string,proposal:any)=>{const afterText=(component.recomendacion?component.recomendacion+'\n':'')+proposal.text;return {recomendacion:afterText,appliedAiSuggestions:[...(component.appliedAiSuggestions||[]),{id:'prop-'+proposal.proposalId,target:'recomendacion',beforeText:component.recomendacion||'',afterText,citation:{contextId:proposal.contextId,proposalId:proposal.proposalId}}]};};
import {patchEvaluationComponent} from '../../frontend/src/utils/hpiRules.js';
import {materializeClassification,reconcileAssessmentEdit} from '../../frontend/src/services/classificationState.js';
import {prepareSuggestionUndo,canUndoSuggestion,restoreSuggestion} from '../../frontend/src/services/suggestionUndo.js';
const decision={type:'classification',runId:'11111111-1111-4111-8111-111111111111',status:'current'};
function fixture():any{return {id:'report',sourceId:'source',savedRevision:14,savedEditingStatus:'borrador',componentesEvaluados:[{id:'a',tipo:'Camisa',comentario:'Rayas',recomendacion:'Pulir',fotos:[],workAssessment:'work',workAssessments:['minor','work'],workAssessmentSource:decision},{id:'b',tipo:'Vástago',comentario:'Desgaste',recomendacion:'Fabricar',fotos:[],workAssessment:'work',workAssessmentSource:{type:'manual'}}],assemblyView:{parts:[{id:'part',componentId:'a'}],points:[{id:'p',partId:'part',observation:'Zona',workAssessment:'minor',workAssessmentSource:decision},{id:'manual',partId:'part',observation:'Otra',workAssessment:'good',workAssessmentSource:{type:'manual'}}]}};}
const literal:any={id:'reference',kind:'recomendacion',text:'Cambiar sellos',modelKey:'local',citation:'Fuente p. 2',sourceId:'different-source',sourceVersion:1,reference:{pages:[2]}};
function applyNormal(before:any,patch:any){const base=materializeClassification(before);return reconcileAssessmentEdit(before,{...base,...patchEvaluationComponent(base,'a',patch)});}
function appliedCase(before=fixture(),patch=applySug(before.componentesEvaluados[0],literal)){
 const token=prepareSuggestionUndo(before,'a',patch)!;assert.ok(token);return {before,token,applied:applyNormal(before,patch)};
}
const json=(value:any)=>JSON.parse(JSON.stringify(value));
test('R148: Deshacer recupera texto y decisiones dependientes sin reclasificar',()=>{
 const {before,token,applied}=appliedCase(),original=json(before);
 assert.equal(applied.componentesEvaluados[0].workAssessmentSource.status,'stale');
 assert.equal(applied.assemblyView.points[0].workAssessmentSource.status,'stale');
 const restored=restoreSuggestion(applied,token)!;assert.ok(restored);
 assert.deepEqual(json(restored.componentesEvaluados),original.componentesEvaluados);
 assert.deepEqual(json(restored.assemblyView),original.assemblyView);
 assert.equal(restored.componentesEvaluados[0].appliedAiSuggestions,undefined);
 assert.deepEqual(json(before),original,'No mutar la fuente');
 assert.equal(canUndoSuggestion(restored,token),false,'No repetir una restauración consumida');
 assert.equal(restoreSuggestion(applied,{...token}),null,'Un objeto deserializado no autoriza restaurar');
 assert.deepEqual(Object.keys(token).sort(),['componentId','suggestionId']);
});
test('R148: no recuperar decisiones sobre texto, estructura o autoridad posteriores',()=>{
 const {applied,token}=appliedCase();
 const edits=[
  (r:any)=>r.id='otro',(r:any)=>r.sourceId='otro',(r:any)=>r.savedRevision++,
  (r:any)=>r.savedEditingStatus='finalizado',(r:any)=>r.workClassificationRunId='otra-ejecucion',
  (r:any)=>r.componentesEvaluados[0].comentario+=' distinto',
  (r:any)=>r.componentesEvaluados[0].recomendacion+=' manual',
  (r:any)=>r.componentesEvaluados[1].recomendacion+=' distinto',
  (r:any)=>r.componentesEvaluados[0].workAssessmentSource={type:'manual'},
  (r:any)=>r.assemblyView.points[0].workAssessmentSource={...decision,runId:'otra'},
  (r:any)=>r.assemblyView.parts[0].componentId='b',
  (r:any)=>r.assemblyView.points[0].partId='otra',
  (r:any)=>r.assemblyView.points[0].observation+=' distinto',
  (r:any)=>r.assemblyView.points.pop(),(r:any)=>r.componentesEvaluados.pop(),
  (r:any)=>r.componentesEvaluados[0].appliedAiSuggestions[0].citation.contextId='otro',
 ];
 for(const edit of edits){const later=structuredClone(applied);edit(later);const unchanged=json(later);assert.equal(canUndoSuggestion(later,token),false);assert.equal(restoreSuggestion(later,token),null);assert.deepEqual(json(later),unchanged);}
});
test('R148: fotos, cotas y cabecera posteriores se conservan sin entrar en el registro reversible',()=>{
 const {applied,token}=appliedCase();
 const later={...applied,fecha:'2026-10-25',dimensiones:{camisa:{A1:'50 mm'}},componentesEvaluados:applied.componentesEvaluados.map((c:any)=>({...c,fotos:[{id:'photo',dataUrl:'PRIVATE_PHOTO'}]}))};
 const restored=restoreSuggestion(later,token)!;assert.ok(restored);
 assert.equal(restored.fecha,later.fecha);assert.deepEqual(restored.dimensiones,later.dimensiones);
 assert.deepEqual(restored.componentesEvaluados[0].fotos,later.componentesEvaluados[0].fotos);
 assert.equal(restored.componentesEvaluados[0].workAssessment,'work');
});
test('R148: dos aplicaciones y propuesta permiten deshacer en orden con procedencia exacta',()=>{
 const first=appliedCase(),component=first.applied.componentesEvaluados[0];
 const proposal:any={proposalId:'proposal',contextId:'context',reportId:'report',componentId:'a',component:'Camisa',observation:'Rayas',beforeText:component.recomendacion,section:'recomendacion',text:'Revisar rótula',model:'references',indices:[0],referenceIds:['other'],sourceRefs:['Fuente p. 3']};
 const patch=applyProp(component,'report',proposal),second=appliedCase(first.applied,patch);
 const once=restoreSuggestion(second.applied,second.token)!;assert.ok(once);assert.deepEqual(json(once.componentesEvaluados),json(first.applied.componentesEvaluados));
 const twice=restoreSuggestion(once,first.token)!;assert.ok(twice);assert.deepEqual(json(twice.componentesEvaluados),json(first.before.componentesEvaluados));
 assert.equal(prepareSuggestionUndo(first.before,'a',{}),null);
 assert.equal(prepareSuggestionUndo({...first.before,savedEditingStatus:'finalizado'},'a',patch),null);
});
test('R148: legado y ausencia de clasificación conservan su procedencia sin inferir colores',()=>{
 const legacy=fixture();legacy.workClassificationRunId=decision.runId;delete legacy.componentesEvaluados[0].workAssessmentSource;delete legacy.assemblyView.points[0].workAssessmentSource;
 const {applied,token}=appliedCase(legacy),restored=restoreSuggestion(applied,token)!;
 assert.equal(restored.workClassificationRunId,undefined);assert.equal(restored.componentesEvaluados[0].workAssessmentSource?.runId,decision.runId);assert.equal(restored.assemblyView.points[0].workAssessmentSource?.status,'current');assert.equal(restored.componentesEvaluados[1].workAssessmentSource?.type,'manual');
 const empty=fixture();for(const c of empty.componentesEvaluados){delete c.workAssessment;delete c.workAssessments;delete c.workAssessmentSource;}delete empty.assemblyView;
 const plain=appliedCase(empty),back=restoreSuggestion(plain.applied,plain.token)!;
 assert.equal(back.componentesEvaluados[0].workAssessment,undefined);assert.equal(back.componentesEvaluados[0].workAssessmentSource,undefined);assert.equal(back.assemblyView,undefined);
});
