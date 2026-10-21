import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wordReportPlan} from '../../shared/word-report.js';
import {createEmptyEvaluation,cloneEvaluationAsTwin} from '../../frontend/src/utils/hpiRules.js';
import {localDateISO} from '../../shared/calendar-date.js';
test('R49: Word conserva todas las fotos por hojas, orientación y texto largo sin cambiar el informe',()=>{
 const report=createEmptyEvaluation([]),photos=Array.from({length:24},(_,i)=>({id:'p'+i,nombre:'p'+i,dataUrl:'data:image/png;base64,AA==',rotation:90 as const,orientationMode:'manual' as const}));
 report.componentesEvaluados=[{id:'c',tipo:'Pieza adicional',categoria:'Principales',fotos:photos,comentario:'Texto literal con negación: no presenta daño.\n'.repeat(90),recomendacion:'Conservar condición.'}];
 const before=JSON.stringify(report),pages=wordReportPlan(report);assert.deepEqual(pages.flatMap(p=>p.photos).map(p=>p.id),photos.map(p=>p.id));assert.ok(pages.every(p=>p.photos.length<=8));assert.ok(pages.flatMap(p=>p.photos).every(p=>p.rotation===90));assert.equal(JSON.stringify(report),before);
 assert.equal(pages.flatMap(p=>p.blocks).filter(b=>b.key==='comentario').flatMap(b=>b.lines).join(''),report.componentesEvaluados[0].comentario);
});
test('R48: cilindro gemelo conserva cliente, genera identidad nueva y descarta evidencias/cierre/numeración',()=>{
 const source=createEmptyEvaluation([]);source.ot='002288';source.numeroCotizacion='COT-000777';source.savedEditingStatus='finalizado';source.savedRevision=7;source.dimensiones={Camisa:{A:'10'}};source.trabajos=['Trabajo anterior'];source.conclusiones=['Conclusión anterior'];source.recepcionFoto={id:'original',nombre:'foto',dataUrl:'data:image/png;base64,AA=='};
 const twin=cloneEvaluationAsTwin(source,[source],'009999');assert.notEqual(twin.id,source.id);assert.equal(twin.ot,'009999');assert.equal(twin.fecha,localDateISO());assert.equal(twin.savedRevision,undefined);assert.equal(twin.savedEditingStatus,undefined);assert.equal(twin.numeroCotizacion||'','');assert.equal(twin.workOrderId,undefined);assert.equal(twin.recepcionFoto,null);assert.equal(twin.componentesEvaluados.flatMap(c=>c.fotos).length,0);assert.deepEqual(twin.trabajos,[]);assert.deepEqual(twin.conclusiones,[]);assert.ok(!Object.keys(twin.dimensiones||{}).length);
});
