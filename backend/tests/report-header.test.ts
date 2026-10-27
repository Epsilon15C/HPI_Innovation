import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as viewport from '../../shared/capture-viewport.js';
import {originalReportPages} from '../../shared/original-report-layout.js';
import {createEmptyEvaluation} from '../../frontend/src/utils/hpiRules.js';

test('R95: catálogo al ancho del campo, dentro del viewport y arriba cuando falta espacio',()=>{
 const position=(viewport as any).catalogPosition;
 for(const screen of [{width:1280,height:720},{width:391,height:660},{width:320,height:240}]){
  const anchor={left:screen.width-150,width:434,top:screen.height-60,bottom:screen.height-22},p=position(anchor,screen,304);
  assert.ok(p.left>=8&&p.left+p.width<=screen.width-8);assert.ok(p.top>=8&&p.top+p.maxHeight<=screen.height-8);assert.ok(p.top<anchor.top);assert.ok(p.maxHeight>0);
 }
 assert.equal(position({left:300,width:434,top:70,bottom:110},{width:1280,height:720},304).width,434);
});

test('R96: código explícito afecta composición de todas las hojas sin confundir INF/EV/OT ni mutar informe',()=>{
 const report=createEmptyEvaluation([]),before=JSON.stringify(report),pages=originalReportPages(report);
 const changed=originalReportPages({...report,formatCode:'HPI-OP-F009'} as any);
 assert.notDeepEqual(changed[0].payload,pages[0].payload);
 assert.ok(changed.every((p:any)=>p.header?.code==='HPI-OP-F009'));
 assert.ok(changed.every((p:any)=>p.header?.dateText==='04/07/2024'));
 assert.ok(changed.every((p:any)=>p.header?.revision==='01'));
 assert.ok(originalReportPages({...report,formatDate:'2026-11-03'} as any).every((p:any)=>p.header.dateText==='03/11/2026'));
 assert.equal(JSON.stringify(report),before);
 assert.ok(originalReportPages({...report,formatCode:''} as any).every((p:any)=>p.header.code===''));
 assert.ok(pages.every((p:any)=>p.header?.code==='HPI-OP-F004'));
});
