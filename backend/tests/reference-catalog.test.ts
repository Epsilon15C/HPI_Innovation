import {test} from 'node:test';
import assert from 'node:assert/strict';
import {catalogFromOrders} from '../src/local/catalog.js';
import {referenceOptions,type CatalogEntry} from '../../shared/reference-catalog.js';
test('R36: variantes tipográficas se agrupan; CAT y CATERPILLAR, modelos y procedencia permanecen separados',()=>{
 const rows=catalogFromOrders([{code:'1',header:{marca:'CAT',modelo:'D8T',maquinaMarca:'CAT',maquinaModelo:'D8T'}},{code:'2',header:{marca:' cat ',modelo:'D8T'}},{code:'3',header:{marca:'CATERPILLAR',modelo:'D8T',aplicacion:'-'}},{code:'4',header:{marca:'-',modelo:'0'}}]);
 assert.equal(rows.filter(r=>r.kind==='marca').length,2);assert.deepEqual(rows.find(r=>r.kind==='marca'&&r.normalized==='cat')?.sourceOts,['1','2']);assert.equal(rows.filter(r=>r.kind==='modelo_componente'&&r.normalized==='d8t').length,2);assert.ok(rows.some(r=>r.value==='0'));assert.ok(!rows.some(r=>r.value==='-'));
 const entries=rows.map((r,i)=>({...r,id:String(i),origin:'informes' as const})) as CatalogEntry[];
 assert.equal(referenceOptions(entries,'modelo_componente','D8','cat').length,1);assert.equal(referenceOptions(entries,'modelo_componente','D8','komatsu').length,0);assert.equal(referenceOptions(entries,'modelo_maquina','D8','CAT').length,1);
});
