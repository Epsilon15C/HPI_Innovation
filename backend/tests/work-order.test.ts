import {test} from 'node:test';
import assert from 'node:assert/strict';
import {workOrderPatch,filterWorkOrders,workOrderLabel} from '../../shared/work-order.js';
import {workOrderFromSource} from '../src/local/work-order-source.js';
import {localDateISO,monthCalendar,peruDateTime,calendarDayISO} from '../../shared/calendar-date.js';
const source={id:'source',metadata:{evaluation_date:'2026-10-19'},report:{ot:'2321',content:{header:{cliente:'San Martín',component_description:'Cilindro',component_model:'CAT D8T',component_hours:0,machine_brand:null}}}};
test('R32: fecha local, calendario bisiesto y selección OT conserva fecha de la evaluación',()=>{
 assert.equal(localDateISO(new Date(2026,9,19,23,59)),'2026-10-19');assert.deepEqual(monthCalendar(2028,1),{offset:1,days:29});
 const row={...workOrderFromSource({...source,metadata:{evaluation_date:'2026-09-18'}}),id:'uuid',origin:'informes_historicos' as const,reviewStatus:'pendiente_revision' as const,sourceIds:['source']};assert.equal(workOrderPatch(row,'2026-10-19').fecha,'2026-10-19');assert.equal(row.header.fecha,'2026-09-18');
});
test('R33: Perú UTC-05:00 define el cambio de día y la hora visible, sin depender del equipo',()=>{
 assert.equal(localDateISO(new Date('2026-10-20T04:59:00Z')),'2026-10-19');assert.equal(localDateISO(new Date('2026-10-20T05:00:00Z')),'2026-10-20');assert.match(peruDateTime(new Date('2026-10-20T04:59:00Z')),/23:59:00/);assert.ok(peruDateTime().endsWith('UTC−05:00'));assert.equal(calendarDayISO(2026,9,19),'2026-10-19');
 assert.equal(localDateISO(new Date('2026-11-01T04:59:59Z')),'2026-10-31');assert.equal(localDateISO(new Date('2026-11-01T05:00:00Z')),'2026-11-01');assert.equal(localDateISO(new Date('2027-01-01T04:59:59Z')),'2026-12-31');
});
test('R27: cabecera completa conserva cero y ausentes; cambiar OT limpia datos anteriores sin copiar fotos',()=>{
 const master={...workOrderFromSource(source),id:'uuid',origin:'informes_historicos' as const,reviewStatus:'pendiente_revision' as const,sourceIds:['source']};
 const patch=workOrderPatch(master);assert.equal(patch.horas,'0');assert.equal(patch.maquinaMarca,'');assert.equal(patch.guia,'');assert.equal(patch.workOrderId,'uuid');assert.equal(patch.ot,'2321');assert.ok(!('fotos' in patch));
 assert.deepEqual(source.report.content.header.component_hours,0);
});
test('R27: buscar código, nombre, cliente o equipo sin depender de tildes o mayúsculas; etiqueta OT y nombre',()=>{
 const master={...workOrderFromSource(source),id:'uuid',origin:'informes_historicos' as const,reviewStatus:'pendiente_revision' as const,sourceIds:['source']};
 for(const query of ['2321','SAN MARTIN','CILINDRO','cat d8t','san cat'])assert.equal(filterWorkOrders([master],query).length,1);
 assert.equal(filterWorkOrders([master],'inexistente').length,0);assert.equal(workOrderLabel(master),`OT 2321 · ${master.name}`);
});
test('R28: cliente y contacto vienen de sus secciones, con offsets, sin tomar el teléfono HPI del pie',()=>{
 const text='PHONE: +51 963823092\nventas@hpisac.com\n1. DATOS GENERALES\nCliente: Gestión Minera Integral OT: 2114\nAtención Sr.: ANA CUADROS/WALTER PEÑALOZA Fecha de evaluación: 03/06/2026\nRef. de cliente: SC-215 N° guía: GRR TL01-00012414\n2. DATOS DEL COMPONENTE\nDescripción: CILINDRO HIDRAULICO Marca: SANDVIK\nModelo: LEVANTE N° serie: -\nN° Parte: 56013782 Horas de trabajo: -\nAplicación: LH203\n3. DATOS DE LA MAQUINA\nDescripción: SCOOPTRAM Marca: SANDVIK\nModelo: LH203 N° serie: -\nRef. de cliente: SOLPED 1006226 UMM Horometro: -\n4. RECEPCION\n';
 const result:any=workOrderFromSource({...source,pages:[{page:1,text}]});
 assert.equal(result.header.atencion,'ANA CUADROS/WALTER PEÑALOZA');assert.equal(result.header.referencia,'SC-215');assert.equal(result.header.guia,'GRR TL01-00012414');assert.equal(result.header.marca,'SANDVIK');assert.ok(!('telefono' in result.header));
 for(const value of Object.values(result.references) as any[]){assert.equal(value.page,1);assert.equal(text.slice(value.startOffset,value.endOffset),value.text);assert.equal(value.sourceId,'source');}
 assert.ok(result.references.atencion);
});
