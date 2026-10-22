import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dimensionGroups,dimensionLabel,dimensionDiagram,diagramAnchor} from '../../shared/dimension-reference.js';
import {cylinderPieceIds} from '../../shared/cylinder-viewer.js';

test('R80: nombres y símbolos proceden de la pieza, con A1–A4 juntos y ambigüedad documental conservada',()=>{
 assert.equal(dimensionLabel('camisa','A1'),'A1 — Ø interior');
 assert.equal(dimensionLabel('tapa','B'),'B — Ø apoyo de sello principal');
 assert.equal(dimensionLabel('piston','B'),'B — Ø interior');
 assert.equal(dimensionLabel('vastago','D'),'D — Longitud de cromado');
 for(const piece of ['camisa','vastago'] as const)assert.deepEqual(dimensionGroups(piece)[0].readings.map(row=>row.key),['A1','A2','A3','A4']);
 assert.equal(dimensionLabel('vastago','A1'),'A1 — Ø de vástago','La plantilla de Darwin aclara el nombre del diámetro');
 assert.equal(diagramAnchor('camisa','B1')?.ref,'B');
 assert.equal(diagramAnchor('vastago','D'),null,'No inventar ubicación de una longitud sin rótulo en el recorte');
});

test('R82: cuerpo intermedio conserva referencias A–E y campos sin letra de la plantilla, con lecturas independientes',()=>{
 const values={A:'0',B:'152.40','Dureza':'Por medir','Personalizada':'Sin criterio'},units={A:'mm','Espesor de Cr':'µm'};
 const before=JSON.stringify({values,units}),groups=dimensionGroups('intermedio' as any,values,units),rows=groups.flatMap(g=>g.readings);
 assert.deepEqual(groups[0].readings.map(r=>r.key),['A','B']);
 assert.equal(dimensionLabel('intermedio' as any,'A'),'A — Ø exterior cromado');
 assert.equal(dimensionLabel('intermedio' as any,'D'),'D — Longitud bruñida');
 assert.equal(rows.find(r=>r.key==='A')?.value,'0');
 assert.equal(rows.find(r=>r.key==='Espesor de Cr')?.unit,'µm');
 assert.ok(rows.some(r=>r.key==='Pestaña de apoyo del sello principal'));
 assert.ok(rows.some(r=>r.key==='Sellado para tapa'));
 assert.equal(rows.find(r=>r.key==='Personalizada')?.additional,true);
 assert.equal(JSON.stringify({values,units}),before);
});

test('R80: agrupar no fusiona referencias, pierde ceros/textos ni impone unidades',()=>{
 const values={A1:'0',B:'LEGADO',B1:'4.720',D:'62.250','Holgura adicional':'No medida'},units={A1:'',B:'mm','Unidad sin valor':'pulg'},before=JSON.stringify({values,units});
 const rows=dimensionGroups('camisa',values,units).flatMap(group=>group.readings);
 assert.equal(new Set(rows.map(row=>row.key)).size,rows.length);
 for(const [key,value] of Object.entries(values))assert.equal(rows.find(row=>row.key===key)?.value,value);
 assert.equal(rows.find(row=>row.key==='B')?.additional,true);
 assert.equal(rows.find(row=>row.key==='B1')?.additional,false);
 assert.equal(rows.find(row=>row.key==='Unidad sin valor')?.unit,'pulg');
 assert.equal(rows.find(row=>row.key==='A1')?.unit,'');assert.equal(JSON.stringify({values,units}),before);
});

test('R80: rótulos 2D respetan los límites/proporción del recorte original y no se confunden con medidas',()=>{
 for(const piece of cylinderPieceIds){const diagram=dimensionDiagram[piece];assert.ok(diagram.width>0&&diagram.height>0);for(const label of diagram.labels){assert.ok(label.x>=0&&label.x<=diagram.width);assert.ok(label.y>=0&&label.y<=diagram.height);assert.equal(diagramAnchor(piece,label.ref)?.ref,label.ref);}}
 assert.equal(diagramAnchor('piston','Holgura adicional'),null);
});
