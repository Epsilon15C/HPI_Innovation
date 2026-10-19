import {test} from 'node:test';
import assert from 'node:assert/strict';
import {workOrderName} from '../../shared/work-order-name.js';
test('Nombre OT: conservar nombre informado',()=>assert.deepEqual(workOrderName({name:'Evaluación del cilindro',ot:'123',component:'Camisa'}),{value:'Evaluación del cilindro',generated:false}));
test('Nombre OT: sugerencia trazable a datos existentes',()=>assert.deepEqual(workOrderName({ot:'OT-123',component:'Cilindro',model:'CAT D8T'}),{value:'OT 123 · Cilindro · CAT D8T',generated:true}));
test('Nombre OT: identidad ausente explícita sin equipo inventado',()=>assert.deepEqual(workOrderName({ot:''}),{value:'OT sin número · Informe por identificar',generated:true}));
