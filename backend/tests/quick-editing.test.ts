import {test} from 'node:test';
import assert from 'node:assert/strict';
import {movePhoto,appendPhotoObservation} from '../../shared/photo-editing.js';
const draft=()=>({title:'Borrador',components:[{id:'a',observation:'No presenta corrosión.',photos:[{evidenceId:'img',page:3,caption:'Sin rayaduras.'}]},{id:'b',observation:'',photos:[] as {evidenceId:string;page:number;caption:string}[]}]});
test('UX: mover foto conserva una sola asignación, texto y original',()=>{const c=draft();const n=movePhoto(c,'img','b','Sin rayaduras.',2);assert.equal(n.components[0].photos.length,0);assert.equal(n.components[1].photos[0].caption,'Sin rayaduras.');assert.equal(n.components[1].photos[0].page,2);assert.equal(c.components[0].photos.length,1);});
test('UX: comentario pasa a observación sólo con acción explícita',()=>{const c=draft();const n=appendPhotoObservation(c,'img');assert.equal(c.components[0].observation,'No presenta corrosión.');assert.equal(n.components[0].observation,'No presenta corrosión.\nSin rayaduras.');});
test('UX: destino inexistente y página inválida no alteran el borrador',()=>{const c=draft();assert.throws(()=>movePhoto(c,'img','desconocido','x',1));assert.throws(()=>movePhoto(c,'img','b','x',0));assert.equal(c.components[0].photos[0].page,3);});
