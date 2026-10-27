import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as reference from '../../shared/dimension-reference.js';
const assess=(piece:reference.DimensionFamily,values:Record<string,string>,units:Record<string,string>={})=>(reference as any).assessDimensionReadings(piece,values,units);

test('R91: el esquema hace explícita la unidad pendiente sin inferir mm histórico',()=>{
 const reading=reference.dimensionAnnotations('camisa',{A1:'4.501'},{}).readings[0];
 assert.ok(reading.lines.join(' ').includes('?'));
 assert.equal(reading.unit,'');assert.equal((reading as any).status,'pending');
});

test('R91: interior menor que exterior, en mm y pulg; corregir unidad reevalúa sin mutar',()=>{
 const values={A1:'1',A2:'2',C:'30'},units={A1:'pulg',A2:'pulg',C:'mm'},before=JSON.stringify({values,units});
 const rows=assess('camisa',values,units);
 assert.equal(rows.A1.status,'ok');assert.equal(rows.A2.status,'invalid');assert.equal(rows.C.status,'invalid');
 assert.ok(rows.A2.message.includes('A2')&&rows.A2.message.includes('C'));
 assert.equal(assess('camisa',values,{...units,A2:'mm'}).C.status,'ok');
 assert.equal(JSON.stringify({values,units}),before);
 assert.equal(assess('piston',{A:'10',B:'10'},{A:'mm',B:'mm'}).B.status,'invalid');
});

test('R91: longitudes parciales no mayores que la total, sin tolerancias ni comparar estaciones entre sí',()=>{
 for(const piece of ['camisa','vastago'] as const){
  assert.equal(assess(piece,{D:'11',E:'10'},{D:'cm',E:'cm'}).D.status,'invalid');
  assert.equal(assess(piece,{D:'254',E:'10'},{D:'mm',E:'pulg'}).D.status,'ok');
 }
 for(const piece of ['tapa','piston','intermedio'] as const){
  const rows=assess(piece,{A:'100',B:'101'},{A:'mm',B:'mm'});assert.equal(rows.A.status,'invalid');assert.equal(rows.B.status,'invalid');
 }
 assert.equal(assess('intermedio',{C:'200',D:'90',E:'100'},{C:'mm',D:'mm',E:'mm'}).C.status,'invalid');
 const rows=assess('camisa',{A1:'4.501',A2:'4.502'},{A1:'pulg',A2:'pulg'});assert.equal(rows.A1.status,'ok');assert.equal(rows.A2.status,'ok');
});

test('R91: captura inválida distinta de vacíos, pendientes y campos libres; coma y fracciones válidas',()=>{
 for(const value of ['', '-', '—'])assert.equal(assess('camisa',{A1:value}).A1.status,'empty');
 for(const value of ['Por medir','No aplica','Pendiente'])assert.equal(assess('camisa',{A1:value}).A1.status,'pending');
 for(const value of ['abc','1/0','-2','Infinity','1..2'])assert.equal(assess('camisa',{A1:value},{A1:'mm'}).A1.status,'invalid');
 for(const value of ['0','1,25','1/2','1 1/2'])assert.equal(assess('camisa',{A1:value},{A1:'pulg'}).A1.status,'ok');
 assert.equal(assess('camisa',{A1:'10',C:'1'},{C:'mm'}).A1.status,'pending');
 assert.equal(assess('camisa',{A1:'10'},{A1:'bar'}).A1.status,'invalid');
 assert.equal(assess('camisa',{A1:'10',C:'1'},{A1:'unidad local',C:'mm'}).A1.status,'pending');
 assert.equal(assess('intermedio',{Dureza:'Por medir',Personalizada:'Sin criterio'}).Personalizada.status,'ok');
});
