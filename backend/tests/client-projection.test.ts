import test from 'node:test';import assert from 'node:assert/strict';
import {clientProjection} from '../src/local/client-projection.js';
test('R114/R115: cliente recibe sólo campos permitidos, sin fuentes/maestros/citas/Word',()=>{
 const photo={id:'p',nombre:'foto.jpg',dataUrl:'data:image/jpeg;base64,/9j/2Q==',rotation:90,internal:'SECRET'};
 const report={id:'private',ev:'EV-1',ot:'123',cliente:'Cliente',fecha:'2026-10-24',customerId:'SECRET',contactSnapshot:{email:'SECRET'},sourceDocument:{filename:'SECRET'},docx:'SECRET',motivo:'SECRET',galeriaFotos:[{private:'SECRET'}],componentesEvaluados:[{id:'c',tipo:'Camisa',fotos:[photo],comentario:'Marca visible',recomendacion:'Revisar',aiSuggestions:['SECRET'],appliedAiSuggestions:['SECRET']}],repuestos:[],trabajos:[],conclusiones:['Revisar'],dimensiones:{Camisa:{A1:'80'}},assemblyView:{schemaVersion:1,modelVersion:'basic-v1',parts:[{id:'a',componentId:'c',family:'camisa',label:'Camisa',offset:[0,0,0],secret:'SECRET'}],points:[]}};
 (report.assemblyView.points as any[]).push({id:'p1',partId:'a',position:[0,0,0],photoIds:['p'],observation:'Marca visible',photoViews:[{photoId:'p',recipe:{version:1,source:{id:'p',name:'foto.jpg',rotation:90,internal:'SECRET'},roi:{x:0,y:0,width:1,height:1,internal:'SECRET'},steps:[{tool:'contrast',amount:.2,internal:'SECRET'}],edgeStyle:{mode:'outline',color:'#ffffff',background:'#000000',threshold:.2,internal:'SECRET'}}}]});
 (report as any).revision=7;
 const before=JSON.stringify(report),out=clientProjection(report,{documentCode:'INF-1',revision:2});assert.ok(!JSON.stringify(out).includes('SECRET'));assert.equal(out.assemblyView.points[0].photoViews,undefined);assert.equal(out.componentesEvaluados[0].fotos[0].dataUrl,photo.dataUrl);assert.equal(out.savedRevision,2);assert.equal(out.revision,7);assert.equal(JSON.stringify(report),before);assert.notEqual(out.componentesEvaluados[0].fotos[0],photo);assert.equal(out.id,'entrega');
});
test('R115: no entregar imágenes externas ni SVG activo',()=>{
 const report={componentesEvaluados:[],repuestos:[],trabajos:[],conclusiones:[]};for(const dataUrl of ['https://outside/foto.jpg','data:image/svg+xml;base64,PHN2Zy8+'])assert.throws(()=>clientProjection({...report,recepcionFoto:{id:'p',nombre:'p',dataUrl}},{revision:1,documentCode:'INF'}),/fotograf/i);
});

test('R-CAD-01: Proyección de entrega al cliente incluye gemelo digital CAD 3D de Inventor si está disponible',()=>{
 const report={
  id: 'ev-cad',
  ot: 'OT-4022',
  cliente: 'Minera HPI',
  fecha: '2026-11-23',
  componentesEvaluados: [],
  repuestos: [],
  trabajos: [],
  conclusiones: ['Evaluación conforme'],
  cadModel: {
   filename: 'Cilindro_Telescopico_Komatsu_HPI.glb',
   sha256: 'a'.repeat(64),
   size: 4500000,
   dataUrl: 'data:model/gltf-binary;base64,AAA=',
   uploadedAt: '2026-11-23T08:30:00Z',
   software: 'Autodesk Inventor',
   designer: 'Ing. Bryan C.',
   drawingCode: 'PL-HPI-4022',
   notes: 'Ensamble de 3 etapas',
   secretInternalHash: 'DO_NOT_LEAK'
  }
 };

 const out = clientProjection(report, { documentCode: 'INF-4022', revision: 1 });
 assert.ok(out.cadModel, 'cadModel debe estar proyectado');
 assert.equal(out.cadModel.filename, 'Cilindro_Telescopico_Komatsu_HPI.glb');
 assert.equal(out.cadModel.software, 'Autodesk Inventor');
 assert.equal(out.cadModel.designer, 'Ing. Bryan C.');
 assert.equal(out.cadModel.drawingCode, 'PL-HPI-4022');
 assert.equal(out.cadModel.notes, 'Ensamble de 3 etapas');
 assert.equal(out.cadModel.secretInternalHash, undefined, 'campos no autorizados no se deben filtrar');
});

test('R-CAD-02: Proyección de entrega no incluye cadModel cuando no se ha cargado ensamble CAD',()=>{
 const report={
  id: 'ev-sin-cad',
  ot: 'OT-4023',
  cliente: 'Minera HPI',
  fecha: '2026-11-23',
  componentesEvaluados: [],
  repuestos: [],
  trabajos: [],
  conclusiones: ['Evaluación conforme']
 };

 const out = clientProjection(report, { documentCode: 'INF-4023', revision: 1 });
 assert.equal(out.cadModel, undefined, 'cadModel debe ser undefined cuando no existe');
});
