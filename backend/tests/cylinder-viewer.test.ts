import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dimensionRows,clipProfile,cylinderFamily,cylinderPieceIds,cylinderPieces,dimensionAnchor,pointZone} from '../../shared/cylinder-viewer.js';
test('R64: cotas conservan cero, texto, unidades ausentes y claves adicionales sin renombrar B1',()=>{
 const values={A1:'0',A2:'125,00 ±0,02',B1:'Dato anterior',Extra:'Sin medir'},units={A2:'mm'},before=JSON.stringify({values,units});
 const rows=dimensionRows('camisa',values,units);assert.equal(rows.find(r=>r.key==='A1')?.value,'0');assert.equal(rows.find(r=>r.key==='A2')?.value,'125,00 ±0,02');assert.equal(rows.find(r=>r.key==='A1')?.unit,'');assert.equal(rows.find(r=>r.key==='B1')?.value,'Dato anterior');assert.equal(rows.find(r=>r.key==='Extra')?.value,'Sin medir');assert.ok(rows.some(r=>r.key==='B'));assert.ok(dimensionRows('vastago').some(r=>r.key==='B2'));assert.equal(JSON.stringify({values,units}),before);
});
test('R64: corte transversal recorta el perfil, conserva el hueco y no muta la fuente',()=>{
 const profile=[{axial:0,radius:2},{axial:10,radius:2},{axial:10,radius:1},{axial:0,radius:1},{axial:0,radius:2}],before=JSON.stringify(profile);const cut=clipProfile(profile,50);
 assert.equal(Math.max(...cut.map(p=>p.axial)),5);assert.equal(Math.min(...cut.map(p=>p.radius)),1);assert.ok(cut.some(p=>p.axial===5&&p.radius===2));assert.ok(cut.some(p=>p.axial===5&&p.radius===1));assert.equal(JSON.stringify(profile),before);assert.ok(clipProfile(profile,-10).length===0);assert.equal(Math.max(...clipProfile(profile,150).map(p=>p.axial)),10);
});
test('R65: familias conocidas sin convertir una pieza desconocida en camisa',()=>{
 assert.equal(cylinderFamily('Cilindro / camisa'),'camisa');assert.equal(cylinderFamily('Vástago'),'vastago');assert.equal(cylinderFamily('Tapa principal'),'tapa');assert.equal(cylinderFamily('Pistón / émbolo'),'piston');assert.equal(cylinderFamily('Cuerpo intermedio'),null);assert.equal(cylinderFamily('Otros'),null);
});
test('R64: perfiles de las cuatro piezas siguen cerrados y finitos al cortar escalones',()=>{
 for(const piece of cylinderPieceIds){const original=cylinderPieces[piece].profile,before=JSON.stringify(original);for(const percent of [1,25,50,75,99,100]){const cut=clipProfile(original,percent);assert.ok(cut.length>=4);assert.deepEqual(cut[0],cut[cut.length-1]);assert.ok(cut.every(p=>Number.isFinite(p.axial)&&Number.isFinite(p.radius)&&p.radius>=0));const limit=Math.min(...original.map(p=>p.axial))+(Math.max(...original.map(p=>p.axial))-Math.min(...original.map(p=>p.axial)))*percent/100;assert.ok(Math.max(...cut.map(p=>p.axial))<=limit+1e-8);}assert.equal(JSON.stringify(original),before);}
});
test('R64/R65: estaciones ordenadas, referencias desconocidas pendientes y zona interior diferenciada',()=>{
 const stations=['A1','A2','A3','A4'].map(key=>dimensionAnchor('camisa',key)!.axial);assert.ok(stations.every((x,i)=>i===0||x>stations[i-1]));assert.equal(dimensionAnchor('camisa','B1'),null);assert.equal(dimensionAnchor('vastago','Extra'),null);assert.equal(pointZone('camisa',0,.85),'interior');assert.equal(pointZone('camisa',0,1.02),'exterior');assert.equal(pointZone('vastago',-2.5,.25),'rosca');
});
