import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as overview from '../src/local/report-overview.js';
const api=()=>overview as any;
const row={id:'r',documentCode:'INF-1',revision:3,savedAt:'2026-10-25T10:00:00Z',editingStatus:'finalizado',ev:'EV',ot:'2328',cliente:'Cliente',title:'Informe',arrivalPhotos:0,points:3,components:[{id:'a',label:'Vástago · Vástago',photoCount:2,hasObservation:true,hasRecommendation:true,assessment:'work',levels:['minor','work'],stale:false,source:{type:'manual'}},{id:'b',label:'Cuerpo intermedio · Etapa 2',photoCount:1,hasObservation:true,hasRecommendation:true,assessment:'good',stale:false}],pointDetails:[{id:'p1',number:1,componentId:'a',photoCount:1},{id:'p2',number:2,componentId:'a',photoCount:1,assessment:'good',source:{type:'manual'}},{id:'p3',number:3,componentId:'a',photoCount:1,independent:true}]};
test('R145: mezcla exclusiva, procedencia e independencia sin convertir cobertura en precisión',()=>{
 const before=JSON.stringify(row),pieces=api().buildAssessmentOverview([row],'now',{kind:'component'}),points=api().buildAssessmentOverview([row],'now',{kind:'point'});
 assert.deepEqual(pieces.summary,{total:2,current:2,stale:0,unclassified:0,coverage:1,levels:{good:1,minor:0,work:0,mixed:1},origins:{manual:1,classification:0,legacy:1,none:0}});
 assert.equal(pieces.rows[0].label,'Vástago');assert.equal(pieces.rows[1].label,'Cuerpo intermedio · Etapa 2');
 assert.equal(points.summary.total,3);assert.equal(points.summary.current,2);assert.equal(points.summary.unclassified,1);assert.equal(points.summary.coverage,2/3);assert.equal(points.rows[0].inherited,true);assert.equal(points.rows[0].bucket,'mixed');assert.equal(points.rows[1].inherited,false);assert.equal(points.rows[1].bucket,'good');assert.equal(points.rows[2].state,'unclassified');assert.equal(JSON.stringify(row),before);
 const absent=api().buildAssessmentOverview([{...row,components:[{...row.components[0],assessment:undefined,levels:undefined,source:undefined}],pointDetails:[row.pointDetails[0]]}],'now',{kind:'point'});assert.equal(absent.rows[0].state,'unclassified');assert.equal(absent.rows[0].origin,'none');assert.equal(absent.rows[0].inherited,false);
});
test('R145: obsoleto fuera de colores vigentes, origen legado y ausencia null, filtros antes de páginas',()=>{
 const rows=Array.from({length:19},(_,i)=>({...row,id:String(i).padStart(2,'0'),legacyRunId:'run-old',components:[{...row.components[0],source:{type:'classification',status:i===18?'stale':'current',runId:'run'},stale:i===18}],pointDetails:[row.pointDetails[0]]}));
 const result=api().buildAssessmentOverview(rows,'now',{kind:'component',state:'stale',page:99});assert.equal(result.summary.current,18);assert.equal(result.summary.stale,1);assert.equal(result.summary.levels.mixed,18);assert.equal(result.matching,1);assert.equal(result.page,1);assert.equal(result.rows[0].id,'18');assert.deepEqual(result.rows[0].levels,[]);
 const second=api().buildAssessmentOverview(rows,'now',{kind:'component',page:2});assert.equal(second.rows.length,8);assert.equal(second.pages,3);assert.equal(second.summary.total,19);
 const noData=api().buildAssessmentOverview(rows,'now',{kind:'point',query:'sin coincidencias'});assert.equal(noData.summary.coverage,null);assert.equal(noData.rows.length,0);
 const legacy=api().buildAssessmentOverview([{...row,legacyRunId:'root-run'}],'now',{kind:'point'});assert.equal(legacy.rows[0].inherited,false);assert.equal(legacy.rows[0].state,'unclassified');assert.equal(legacy.rows[0].origin,'classification');assert.equal(legacy.rows[0].runId,'root-run');
});
test('R145: rótulos compactos sin perder etapas y proyección interna excluida de Resumen',()=>{
 assert.equal(api().compactPieceLabel('Cilindro / camisa · Camisa'),'Cilindro / camisa');assert.equal(api().compactPieceLabel('VÁSTAGO · vástago'),'VÁSTAGO');assert.equal(api().compactPieceLabel('Cuerpo intermedio · Etapa 1'),'Cuerpo intermedio · Etapa 1');
 const result=overview.buildReportOverview([row as any],'now');assert.equal(result.pending.length,0);assert.ok(!JSON.stringify(result).includes('pointDetails'));assert.ok(!JSON.stringify(result).includes('componentId'));
});
