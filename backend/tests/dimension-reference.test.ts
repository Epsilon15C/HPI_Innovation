import * as dimensionReference from '../../shared/dimension-reference.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dimensionGroups,dimensionLabel,dimensionDiagram,diagramAnchor,intermediateControls,multistageCylinder} from '../../shared/dimension-reference.js';
import {cylinderPieceIds} from '../../shared/cylinder-viewer.js';

test('R80: nombres y símbolos proceden de la pieza, con A1–A4 juntos y ambigüedad documental conservada',()=>{
 assert.equal(dimensionLabel('camisa','A1'),'A1 — Ø interior');
 assert.equal(dimensionLabel('tapa','B'),'B — Ø apoyo de sello principal');
 assert.equal(dimensionLabel('piston','B'),'B — Ø interior');
 assert.equal(dimensionLabel('vastago','D'),'D — Longitud de cromado');
 assert.deepEqual(dimensionGroups('camisa')[0].readings.map(row=>row.key),['A1','A2','A3','A4','C','B1','B2']);
 assert.deepEqual(dimensionGroups('vastago')[0].readings.map(row=>row.key),['A1','A2','A3','A4','C','B1','B2']);
 assert.equal(dimensionLabel('vastago','A1'),'A1 — Ø de vástago','La plantilla de Darwin aclara el nombre del diámetro');
 assert.equal(diagramAnchor('camisa','B1')?.ref,'B');
 assert.equal(diagramAnchor('vastago','D'),null,'No inventar ubicación de una longitud sin rótulo en el recorte');
 assert.deepEqual(dimensionGroups('tapa').map(g=>g.id),['diametros','otras']);
 assert.deepEqual(dimensionGroups('tapa')[0].readings.map(r=>r.key),['A','B','C']);
 assert.deepEqual(dimensionGroups('tapa')[1].readings.map(r=>r.key),['D','luz_sellados']);
 assert.deepEqual(dimensionGroups('piston').map(g=>g.id),['diametros','otras']);
 assert.deepEqual(dimensionGroups('piston')[0].readings.map(r=>r.key),['A','B','C']);
 assert.deepEqual(dimensionGroups('piston')[1].readings.map(r=>r.key),['D','luz_sellados_piston']);
});

test('R82: cuerpo intermedio conserva referencias A–E y campos sin letra de la plantilla, con lecturas independientes',()=>{
 const values={A:'0',B:'152.40','Dureza':'Por medir','Personalizada':'Sin criterio'},units={A:'mm','Espesor de Cr':'µm'};
 const before=JSON.stringify({values,units}),groups=dimensionGroups('intermedio' as any,values,units),rows=groups.flatMap(g=>g.readings);
 assert.deepEqual(groups[0].readings.map(r=>r.key),['A','B','Sellado para tapa','Diámetro de sellado']);
 assert.equal(dimensionLabel('intermedio' as any,'A'),'A — Ø exterior cromado');
 assert.equal(dimensionLabel('intermedio' as any,'D'),'D — Longitud bruñida');
 assert.equal(rows.find(r=>r.key==='A')?.value,'0');
 assert.equal(rows.find(r=>r.key==='Espesor de Cr')?.unit,'µm');
 assert.ok(rows.some(r=>r.key==='Diámetro de sellado'));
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

test('R83: alta sólo en multietapa, hasta N menos uno, con recuperación de números libres sin mutar datos',()=>{
 const values={'Cuerpo intermedio':{A:'0'},'Cuerpo intermedio 3':{A:'102'}},units={'Cuerpo intermedio 2':{A:'mm'}};
 const before=JSON.stringify({values,units}),report={tipoCilindro:multistageCylinder,numeroEtapas:3,dimensiones:values,dimensionUnits:units};
 assert.deepEqual(intermediateControls(report).names,['Cuerpo intermedio','Cuerpo intermedio 2']);assert.equal(intermediateControls(report).nextName,null);
 assert.deepEqual(intermediateControls(report).hidden,['Cuerpo intermedio 3']);
 assert.equal(intermediateControls({...report,numeroEtapas:4}).capacity,3);
 assert.equal(intermediateControls({...report,dimensionUnits:{},numeroEtapas:4}).nextName,'Cuerpo intermedio 2','Reutiliza la tabla libre, no salta a la cuarta');
 for(const tipoCilindro of ['Cilindro hidráulico simple','Cilindro neumático','Otro','']){const s=intermediateControls({...report,tipoCilindro});assert.equal(s.enabled,false);assert.equal(s.capacity,0);assert.equal(s.nextName,null);assert.deepEqual(s.names,[]);}
 assert.equal(intermediateControls({...report,numeroEtapas:NaN}).capacity,1);
 assert.equal(intermediateControls({...report,numeroEtapas:99}).capacity,7);
 assert.equal(JSON.stringify({values,units}),before);
});

test('R90: cotas directamente en el recorte, próximas a la referencia, con cero y unidades literales',()=>{
 const values={A1:'0',A2:'4.502',A3:'4.501',A4:'4.501',B:'LEGADO',B1:'4.720',C:'105',D:'62.250',E:'67.750',F:'-',G:'-',H:'-',I:'-','Extra':'No aplica'},units={A1:'mm',A2:'pulg'},before=JSON.stringify({values,units});
 const result=dimensionReference.dimensionAnnotations('camisa',values,units);
 assert.equal(result.height,183,'No añadir bandas de etiquetas fuera del dibujo');assert.equal(result.width,684);
 const rows=(result as any).readings;
 assert.equal(rows.find((r:any)=>r.key==='A1').value,'0');assert.equal(rows.find((r:any)=>r.key==='A1').unit,'mm');
 assert.equal(rows.find((r:any)=>r.key==='A2').unit,'pulg');assert.equal(rows.find((r:any)=>r.key==='B').value,'LEGADO');assert.equal(rows.find((r:any)=>r.key==='B1').value,'4.720');
 assert.ok(!rows.some((r:any)=>r.key==='Extra'||r.value==='-'));
 for(const row of rows){assert.ok(Math.hypot(row.x-row.anchor.x,row.y-row.anchor.y)<70,'Lectura junto a su referencia, no en un panel exterior');assert.ok(row.x>=0&&row.x<=684&&row.y>=0&&row.y<=183);}
 assert.equal((dimensionReference.dimensionAnnotations('vastago',{D:'10'},{}) as any).readings.length,0);
 for(const piece of ['camisa','vastago','tapa','piston','intermedio'] as const){const data=Object.fromEntries(dimensionDiagram[piece].labels.map(label=>[label.ref,'0']));const layout=dimensionReference.dimensionAnnotations(piece,data,{});assert.equal(layout.height,dimensionDiagram[piece].height);for(const row of (layout as any).readings){assert.ok(row.x>=0&&row.x<=layout.width&&row.y>=0&&row.y<=layout.height);}}
 assert.equal(JSON.stringify({values,units}),before);
});
test('R90: volver a componer tras editar la tabla actualiza valor/unidad sin convertir ni dejar un snapshot anterior',()=>{
 const values={A1:'4.501'},units={A1:'pulg'},before=dimensionReference.dimensionAnnotations('camisa',values,units);
 values.A1='0';units.A1='mm';const after=dimensionReference.dimensionAnnotations('camisa',values,units);
 assert.equal((before as any).readings[0].value,'4.501');assert.equal((after as any).readings[0].value,'0');assert.equal((after as any).readings[0].unit,'mm');
 assert.ok((after as any).readings[0].lines.join('').includes('0 mm'));
 const literal='1234567890 '.repeat(15);const long=(dimensionReference.dimensionAnnotations('camisa',{A1:literal},{A1:'pulg'}) as any).readings[0];assert.equal(long.value,literal);assert.equal(long.unit,'pulg');assert.ok(long.lines.length<=2);assert.ok(long.lines.join('').includes('…'),'Abreviación visible y literal conservado, sin achicar la tipografía');
});

test('R89: mm sólo para primer valor nuevo; conservar unidades explícitas e históricas sin convertir el número',()=>{
 const edit=(dimensionReference as any).updateDimensionReading;
 assert.equal(edit({}, {}, 'A1','4.501').units.A1,'mm');
 assert.equal(edit({}, {A1:'pulg'},'A1','4.501').units.A1,'pulg');
 assert.equal(edit({}, {A1:''},'A1','0').units.A1,'');
 assert.equal(edit({A1:'4.501'}, {},'A1','4.502').units.A1,undefined);
 assert.equal(edit({}, {},'A1','').units.A1,undefined);
 const values={A1:'1',A2:'2'},units={A1:'pulg'};const next=edit(values,units,'A2','0');
 assert.equal(next.values.A2,'0');assert.equal(next.values.A1,'1');assert.equal(next.units.A1,'pulg');assert.equal(units.A2,undefined);assert.equal(values.A2,'2');
});
