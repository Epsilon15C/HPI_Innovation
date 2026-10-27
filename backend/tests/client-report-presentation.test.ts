import test from 'node:test';
import assert from 'node:assert/strict';
import {clientReportPhotos,clientReportCover,selectClientPhotos} from '../../shared/client-report-presentation.js';

const photo=(id:string)=>({id,nombre:id+'.jpg',dataUrl:'data:image/jpeg;base64,/9j/2Q=='});
test('R170: Ver fotos aísla instancias con el mismo nombre y Todas recupera llegada y piezas',()=>{
 const report={recepcionFoto:photo('llegada'),componentesEvaluados:[{id:'stage1',tipo:'Cuerpo intermedio',fotos:[photo('a')]},{id:'stage2',tipo:'Cuerpo intermedio',fotos:[photo('b')]}]};
 const before=JSON.stringify(report),photos=clientReportPhotos(report);
 assert.deepEqual(selectClientPhotos(photos,'stage2').map(x=>x.photo.id),['b']);
 assert.deepEqual(selectClientPhotos(photos,'stage1').map(x=>x.photo.id),['a']);
 assert.deepEqual(selectClientPhotos(photos,'').map(x=>x.photo.id),['llegada','a','b']);
 assert.deepEqual(selectClientPhotos(photos,'missing'),[]);
 assert.equal(JSON.stringify(report),before);
});
test('R170: portada conserva llegada y su orientación; sin llegada usa primera fotografía real',()=>{
 const reception={...photo('llegada'),rotation:90},part={id:'c',tipo:'Camisa',fotos:[photo('c')]};
 assert.equal(clientReportCover(clientReportPhotos({recepcionFoto:reception,componentesEvaluados:[part]}))?.photo,reception);
 assert.equal(clientReportCover(clientReportPhotos({componentesEvaluados:[part]}))?.photo.id,'c');
 assert.equal(clientReportCover(clientReportPhotos({componentesEvaluados:[]})),null);
});
test('R170: identificadores fotográficos repetidos entre piezas no mezclan selección ni claves',()=>{
 const photos=clientReportPhotos({componentesEvaluados:[{id:'a',tipo:'Camisa',fotos:[photo('same')]},{id:'b',tipo:'Camisa',fotos:[photo('same')]}]});
 assert.equal(new Set(photos.map(p=>p.key)).size,2);
 assert.equal(selectClientPhotos(photos,'b')[0].componentId,'b');
});
