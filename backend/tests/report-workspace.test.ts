import {test} from 'node:test';
import assert from 'node:assert/strict';

import {prepareSuggestionUndo,restoreSuggestion} from '../../frontend/src/services/suggestionUndo.js';
import {materializeClassification,reconcileAssessmentEdit} from '../../frontend/src/services/classificationState.js';
import {patchEvaluationComponent} from '../../frontend/src/utils/hpiRules.js';
import {ReportWorkspace,sameReportContent} from '../../frontend/src/services/reportWorkspace.js';
const fixture=():any=>({id:'r',savedRevision:14,savedAt:'2026-10-25T05:52:51-05:00',savedEditingStatus:'borrador',documentCode:'INF-000030',cliente:'Cliente',ot:'2325',componentesEvaluados:[{id:'a',tipo:'Camisa',comentario:'Rayas',recomendacion:'Pulir',fotos:[{id:'photo',dataUrl:'data:image/png;base64,AAAA',rotation:0}],workAssessment:'minor',workAssessmentSource:{type:'classification',runId:'11111111-1111-4111-8111-111111111111',status:'current'}}]});
const receipt=(revision:number):any=>({id:'r',documentCode:'INF-000030',revision,savedAt:'2026-10-25T07:30:00-05:00',editingStatus:'borrador',sha256:'a'.repeat(64)});
test('R150: aplicar y Deshacer recupera la marca del guardado si el contenido vuelve al original',()=>{
 const before=fixture(),workspace=new ReportWorkspace([before]),patch={recomendacion:'Pulir\nRevisar rótula',appliedAiSuggestions:[{id:'sug-1',target:'recomendacion' as const,beforeText:'Pulir',afterText:'Pulir\nRevisar rótula',citation:{kind:'recomendacion',referenceId:'ref',modelKey:'local'}}]} as any,token=prepareSuggestionUndo(before,'a',patch)!;
 workspace.update(latest=>latest.map(report=>{const base=materializeClassification(report);return reconcileAssessmentEdit(report,{...base,...patchEvaluationComponent(base,'a',patch)});}));
 assert.equal(workspace.records[0].savedAt,undefined);assert.equal(workspace.isDirtyId('r'),true);
 workspace.update(latest=>latest.map(report=>restoreSuggestion(report,token)!));
 assert.equal(workspace.records[0].savedAt,before.savedAt);assert.equal(workspace.isDirtyId('r'),false);assert.equal(workspace.hasUnsaved(),false);
 assert.equal(before.componentesEvaluados[0].recomendacion,'Pulir');
});
test('R150: contenido JSON completo, fotos, listas y valores ausentes sin ignorar campos futuros',()=>{
 const before=fixture(),workspace=new ReportWorkspace([before]);
 const changes=[(r:any)=>({...r,cliente:'Otro'}),(r:any)=>({...r,dimensiones:{A1:'50'}}),(r:any)=>({...r,componentesEvaluados:r.componentesEvaluados.map((c:any)=>({...c,fotos:c.fotos.map((p:any)=>({...p,rotation:90}))}))}),(r:any)=>({...r,componentesEvaluados:r.componentesEvaluados.map((c:any)=>({...c,fotos:c.fotos.map((p:any)=>({...p,dataUrl:'OTROS_BYTES'}))}))}),(r:any)=>({...r,assemblyView:{parts:[],points:[],futureRecipe:{filter:'edges'}}}),(r:any)=>({...r,futureField:{savedAt:'Dato persistible, no metadato raíz'}})];
 for(const change of changes){workspace.update([change(before)]);assert.equal(workspace.isDirtyId('r'),true);assert.equal(workspace.records[0].savedAt,undefined);workspace.update([structuredClone(before)]);assert.equal(workspace.isDirtyId('r'),false);assert.equal(workspace.records[0].savedAt,before.savedAt);}
 assert.equal(sameReportContent(before,{...before,componentes:{legacy:'derivado'},optional:undefined,savedAt:undefined} as any),true);
 assert.equal(sameReportContent({...before,items:[1,2]} as any,{...before,items:[2,1]} as any),false);
 assert.equal(sameReportContent({...before,items:[undefined]} as any,{...before,items:[]} as any),false);
 assert.equal(sameReportContent({...before,items:[,]} as any,{...before,items:[1]} as any),false);
 assert.equal(sameReportContent({...before,items:[undefined]} as any,{...before,items:[null]} as any),true);
 assert.equal(sameReportContent({...before,value:null} as any,before),false);
 assert.equal(sameReportContent({...before,future:{x:1,y:2}} as any,{future:{y:2,x:1},...before} as any),true);
});
test('R150: identidad, revisión, estado y borradores sin base siguen pendientes',()=>{
 const before=fixture(),workspace=new ReportWorkspace([before]);
 for(const patch of [{id:'copy'},{savedRevision:15},{savedEditingStatus:'finalizado'},{documentCode:'INF-000031'}]){workspace.update([{...before,...patch}]);assert.equal(workspace.hasUnsaved(),true);}
 const unsaved=new ReportWorkspace([{...before,id:'new',savedRevision:undefined,savedAt:undefined,documentCode:undefined}]);assert.equal(unsaved.hasUnsaved(),true);assert.equal(unsaved.acknowledge({...before,id:'new',savedRevision:0}),false);
 assert.equal(unsaved.isDirtyId('missing'),false);
});
test('R150: guardado tardío conserva cambios y confirma sólo el snapshot enviado',async()=>{
 const before=fixture(),workspace=new ReportWorkspace([before]);
 let finish!:(value:any)=>void;const response=new Promise(resolve=>{finish=resolve;}),snapshot=workspace.records[0];
 const save=(async()=>{const confirmed=await response;return workspace.acceptSaved(snapshot,confirmed as any);})();
 workspace.update(latest=>latest.map(r=>({...r,cliente:'Cambio mientras se guarda'})));
 workspace.update(latest=>latest.map(r=>({...r,referenciaCliente:'Segundo cambio antes del render'})));
 finish(receipt(15));await save;
 assert.equal(workspace.records[0].cliente,'Cambio mientras se guarda');assert.equal(workspace.records[0].referenciaCliente,'Segundo cambio antes del render');assert.equal(workspace.records[0].savedRevision,15);assert.equal(workspace.records[0].savedAt,undefined);assert.equal(workspace.hasUnsaved(),true);
 workspace.update([{...before,savedRevision:15,savedAt:undefined}]);assert.equal(workspace.records[0].savedAt,receipt(15).savedAt);assert.equal(workspace.hasUnsaved(),false);
});
test('R150: cambios intermedios deshechos durante un guardado no dejan pendientes falsos',()=>{
 const before=fixture(),workspace=new ReportWorkspace([before]),snapshot=workspace.records[0];
 workspace.update(latest=>latest.map(r=>({...r,cliente:'Temporal'})));workspace.update(latest=>latest.map(r=>({...r,cliente:before.cliente})));
 workspace.acceptSaved(snapshot,receipt(15));assert.equal(workspace.records[0].savedRevision,15);assert.equal(workspace.records[0].savedAt,receipt(15).savedAt);assert.equal(workspace.hasUnsaved(),false);
});
test('R150: respuesta anterior, lectura atrasada y recibo ajeno no reemplazan la base reciente',()=>{
 const before=fixture(),workspace=new ReportWorkspace([before]);workspace.acceptSaved(before,receipt(15));
 const snapshot=workspace.update(latest=>latest.map(r=>({...r,cliente:'Guardado nuevo'})))[0];workspace.acceptSaved(snapshot,receipt(16));
 const current=workspace.records;assert.equal(workspace.acceptSaved(before,receipt(15)).saved,null);assert.equal(workspace.records,current);assert.equal(workspace.records[0].savedRevision,16);assert.equal(workspace.acknowledge(before),false);
 assert.throws(()=>workspace.acceptSaved(snapshot,{...receipt(17),id:'otro'}));assert.throws(()=>workspace.acceptSaved(snapshot,{...receipt(17),revision:0}));assert.equal(workspace.records,current);assert.equal(workspace.hasUnsaved(),false);
 workspace.update(latest=>latest.map(r=>({...r,cliente:'Sin confirmar'})));workspace.acceptSaved(snapshot,receipt(16));assert.equal(workspace.records[0].cliente,'Sin confirmar');assert.equal(workspace.hasUnsaved(),true);
});
test('R150: reapertura desde servidor reconoce igualdad sin confiar en savedAt ausente ni caché vieja',()=>{
 const before=fixture(),local={...before,savedAt:undefined},workspace=new ReportWorkspace([local]);assert.equal(workspace.isDirtyId('r'),true);
 workspace.acknowledge(before);workspace.update(latest=>latest);assert.equal(workspace.records[0].savedAt,before.savedAt);assert.equal(workspace.isDirtyId('r'),false);
 workspace.acknowledge({...before,savedRevision:15});assert.equal(workspace.isDirtyId('r'),true);
 workspace.update([{...before,savedRevision:15}]);assert.equal(workspace.isDirtyId('r'),false);
});
test('R150: comparar fotos grandes no serializa ni duplica su contenido',()=>{
 const before=fixture();before.componentesEvaluados[0].fotos[0].dataUrl='data:image/png;base64,'+'A'.repeat(5*1024*1024);
 const workspace=new ReportWorkspace([before]),stringify=JSON.stringify;JSON.stringify=()=>{throw Error('No serializar fotos para calcular cambios');};
 try{workspace.update([{...before,componentesEvaluados:before.componentesEvaluados.map((c:any)=>({...c,fotos:c.fotos.map((p:any)=>({...p}))}))}]);assert.equal(workspace.hasUnsaved(),false);workspace.update(latest=>latest.map(r=>({...r,cliente:'Otro'})));assert.equal(workspace.hasUnsaved(),true);}finally{JSON.stringify=stringify;}
});

test('R181: remove limpia fila y baseline sin ensuciar los demás informes',()=>{
 const first=fixture(),second={...fixture(),id:'r2',documentCode:'INF-000031'},workspace=new ReportWorkspace([first,second]);
 workspace.update([{...first,cliente:'Editado'},second]);
 assert.equal(workspace.isDirtyId('r'),true);
 assert.equal(workspace.isDirtyId('r2'),false);
 const next=(workspace as any).remove('r');
 assert.deepEqual(next.map((r:any)=>r.id),['r2']);
 assert.equal(workspace.hasUnsaved(),false);
 assert.equal(workspace.isDirtyId('r'),false);
 assert.equal(workspace.records[0].savedAt,second.savedAt);
});

test('R191: guardar avance sucesivo en borrador conserva misma revisión y limpia cambios pendientes',()=>{
 const before={...fixture(),savedRevision:1},workspace=new ReportWorkspace([before]);
 workspace.acceptSaved(before,receipt(1));
 assert.equal(workspace.isDirtyId('r'),false);
 const edited=workspace.update(latest=>latest.map(r=>({...r,cliente:'Cliente Editado'})))[0];
 assert.equal(workspace.isDirtyId('r'),true);
 const accepted=workspace.acceptSaved(edited,{...receipt(1),savedAt:new Date(Date.now()+1000).toISOString()});
 assert.ok(accepted.saved);
 assert.equal(workspace.records[0].savedRevision,1);
 assert.equal(workspace.isDirtyId('r'),false);
 assert.equal(workspace.hasUnsaved(),false);
});
