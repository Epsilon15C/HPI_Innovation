import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bestPhotoRotation,photoImageFrame,normalizeRotation,photoDisplayRotation} from '../../shared/photo-presentation.js';
import {appendQuickText,appendQuickList} from '../../shared/quick-text.js';
import {buildTextLibrary} from '../src/local/text-library.js';

test('R44: giro de un cuarto de vuelta sólo cuando aumenta área; cuadrada y horizontal estables',()=>{
 assert.equal(bestPhotoRotation(360,612),90);
 assert.equal(bestPhotoRotation(360,612,180),270);
 assert.equal(bestPhotoRotation(813,367),0);
 assert.equal(bestPhotoRotation(432,432),0);
 assert.equal(bestPhotoRotation(0,300,180),180);
 assert.equal(normalizeRotation(360),0);
 const original={x:36.6,y:129,width:244,height:134},rotated=photoImageFrame(original,90);
 assert.equal(rotated.width,134);assert.equal(rotated.height,244);
 assert.equal(rotated.x+rotated.width/2,original.x+original.width/2);
 assert.equal(rotated.y+rotated.height/2,original.y+original.height/2);
 assert.deepEqual(original,{x:36.6,y:129,width:244,height:134});
});
test('R46: orientación automática por defecto y elección manual conservada',()=>{
 assert.equal(photoDisplayRotation({naturalWidth:360,naturalHeight:612}),90);
 assert.equal(photoDisplayRotation({naturalWidth:360,naturalHeight:612,rotation:0,orientationMode:'manual'}),0);
 assert.equal(photoDisplayRotation({naturalWidth:432,naturalHeight:433}),90);
});
test('R45: añadir con clic conserva texto previo, negación/unidad, no duplica ni modifica listas',()=>{
 const value='Texto manual.\nNo reparar sin confirmar 0 mm.',text='No reparar sin confirmar 0 mm.';
 assert.equal(appendQuickText('Texto manual.',text),'Texto manual.\n'+text);
 assert.equal(appendQuickText(value,text),value);
 const list=['Trabajo manual.'];assert.deepEqual(appendQuickList(list,text),['Trabajo manual.',text]);assert.deepEqual(list,['Trabajo manual.']);
 assert.deepEqual(appendQuickList([text],text),[text]);
});
test('R45: biblioteca literal desde bloques, frecuencia y procedencia sin convertir condiciones en diagnóstico',()=>{
 const chunk={id:'c1',source_id:'s1',page:2,payload:{heading:'RECOMENDACIONES',text:'RECOMENDACIONES:\n• No reparar sin confirmar 0 mm.\n• Limpieza general.\nACCESORIOS:\n• Conservar -1 mm.',startOffset:10,endOffset:90}};
 const entries=buildTextLibrary([chunk,{...chunk,id:'c2',source_id:'s2'}]);
 const item=entries.find(e=>e.text==='No reparar sin confirmar 0 mm.');assert.ok(item);assert.equal(item.kind,'recomendacion');assert.equal(item.occurrences,2);assert.equal(item.sources.length,2);
 assert.ok(!entries.some(e=>e.text.includes('RECOMENDACIONES:')));
 assert.ok(!entries.some(e=>e.text.includes('ACCESORIOS:')));assert.ok(entries.some(e=>e.text==='Conservar -1 mm.'));
});
test('R45: separar trabajos y conclusiones dentro del bloque, sin encabezados ni firmas',()=>{
 const entries=buildTextLibrary([{id:'mixed',source_id:'s',page:6,payload:{heading:'MAQUINADOS Y RECUPERACIONES',text:'Texto anterior ajeno.\n8. MAQUINADOS Y RECUPERACIONES\n• Armado y prueba hidráulica.\n9. CONCLUCIONES\n• Verificar antes de intervenir.\nIng. Nombre Apellido\nJefe de Operaciones'}}]);
 assert.ok(entries.some(e=>e.kind==='trabajo'&&e.text==='Armado y prueba hidráulica.'));
 assert.ok(entries.some(e=>e.kind==='conclusion'&&e.text==='Verificar antes de intervenir.'));
 assert.ok(entries.every(e=>!e.text.includes('MAQUINADOS')&&!e.text.includes('Ing.')&&!e.text.includes('Texto anterior')));
});
