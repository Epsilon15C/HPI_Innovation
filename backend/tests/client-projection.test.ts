import test from 'node:test';import assert from 'node:assert/strict';
import {clientProjection} from '../src/local/client-projection.js';
test('R114/R115: cliente recibe sólo campos permitidos, sin fuentes/maestros/citas/Word',()=>{
 const photo={id:'p',nombre:'foto.jpg',dataUrl:'data:image/jpeg;base64,/9j/2Q==',rotation:90,internal:'SECRET'};
 const report={id:'private',ev:'EV-1',ot:'123',cliente:'Cliente',fecha:'2026-10-24',customerId:'SECRET',contactSnapshot:{email:'SECRET'},sourceDocument:{filename:'SECRET'},docx:'SECRET',motivo:'SECRET',galeriaFotos:[{private:'SECRET'}],componentesEvaluados:[{id:'c',tipo:'Camisa',fotos:[photo],comentario:'Marca visible',recomendacion:'Revisar',aiSuggestions:['SECRET'],appliedAiSuggestions:['SECRET']}],repuestos:[],trabajos:[],conclusiones:['Revisar'],dimensiones:{Camisa:{A1:'80'}},assemblyView:{schemaVersion:1,modelVersion:'basic-v1',parts:[{id:'a',componentId:'c',family:'camisa',label:'Camisa',offset:[0,0,0],secret:'SECRET'}],points:[]}};
 (report.assemblyView.points as any[]).push({id:'p1',partId:'a',position:[0,0,0],photoIds:['p'],observation:'Marca visible',photoViews:[{photoId:'p',recipe:{version:1,source:{id:'p',name:'foto.jpg',rotation:90,internal:'SECRET'},roi:{x:0,y:0,width:1,height:1,internal:'SECRET'},steps:[{tool:'contrast',amount:.2,internal:'SECRET'}],edgeStyle:{mode:'outline',color:'#ffffff',background:'#000000',threshold:.2,internal:'SECRET'}}}]});
 (report as any).revision=7;
 const before=JSON.stringify(report),out=clientProjection(report,{documentCode:'INF-1',revision:2});assert.ok(!JSON.stringify(out).includes('SECRET'));assert.equal(out.componentesEvaluados[0].fotos[0].dataUrl,photo.dataUrl);assert.equal(out.savedRevision,2);assert.equal(out.revision,7);assert.equal(JSON.stringify(report),before);assert.notEqual(out.componentesEvaluados[0].fotos[0],photo);assert.equal(out.id,'entrega');
});
test('R115: no entregar imágenes externas ni SVG activo',()=>{
 const report={componentesEvaluados:[],repuestos:[],trabajos:[],conclusiones:[]};for(const dataUrl of ['https://outside/foto.jpg','data:image/svg+xml;base64,PHN2Zy8+'])assert.throws(()=>clientProjection({...report,recepcionFoto:{id:'p',nombre:'p',dataUrl}},{revision:1,documentCode:'INF'}),/fotograf/i);
});
