import 'fake-indexeddb/auto';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory,IDBObjectStore} from 'fake-indexeddb';
import {loadEvaluations,saveEvaluations} from '../../frontend/src/utils/storage.js';
import {DraftStore,DraftConflictError} from '../../frontend/src/services/draftStore.js';
const fixture=(id:string):any=>({id,ev:'EV-'+id,ot:'QA',cliente:'Control aislado',componentesEvaluados:[{id:'piece',tipo:'Camisa',categoria:'Principales',fotos:[{id:'photo',nombre:'Control.png',dataUrl:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l+0AAAAASUVORK5CYII='}],comentario:'Texto original.',recomendacion:'Revisión pendiente.'}],repuestos:[],trabajos:[],conclusiones:[]});

test('R140: recoverSaved carga la versión del servidor en el borrador activo sin crear copias residuales',async()=>{
 const factory=new IDBFactory(),legacy={getItem:()=>null},store=new DraftStore({factory,legacy});await store.load();await store.save([fixture('one')]);
 const local={...(await store.load())[0],savedRevision:3,atencion:'Sólo local'};await store.save([local]);
 const saved={...local,atencion:'Servidor',savedAt:'2026-10-25T08:00:00Z',savedRevision:4,savedEditingStatus:'borrador' as const,documentCode:'INF-000042'};
 const recovered=await store.recoverSaved(saved,local);assert.equal(recovered.atencion,'Servidor');assert.equal(recovered.savedRevision,4);store.close();
 const reader=new DraftStore({factory,legacy}),active=(await reader.load())[0];assert.equal(active.atencion,'Servidor');assert.equal(active.savedRevision,4);reader.close();
});

test('R133: fallo de almacenamiento visible y lista vacía sin informes de demostración',async t=>{
 const originalStorage=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),originalDb=Object.getOwnPropertyDescriptor(globalThis,'indexedDB');
 try{
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>null,setItem:()=>{throw new DOMException('Sin espacio','QuotaExceededError');}}});
  Object.defineProperty(globalThis,'indexedDB',{configurable:true,value:{open:()=>{throw new DOMException('Denegado','SecurityError');}}});
  await t.test('no confirma una escritura que fue denegada',async()=>{await assert.rejects(Promise.resolve().then(()=>saveEvaluations([])),/navegador|copia|almacenamiento/i);});
  Object.defineProperty(globalThis,'indexedDB',{configurable:true,value:new IDBFactory()});
  await t.test('sin copia previa conserva una lista vacía',async()=>{assert.deepEqual(await loadEvaluations(),[]);});
 }finally{for(const [key,descriptor] of [['localStorage',originalStorage],['indexedDB',originalDb]] as const){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete (globalThis as any)[key];}}
});

test('R133: migra sin modificar localStorage y reabre fotos/textos sin guardar en servidor',async()=>{
 const factory=new IDBFactory(),original=JSON.stringify([fixture('one'),fixture('two')]),legacy={getItem:(key:string)=>key.endsWith('v02')?original:null},first=new DraftStore({factory,legacy});
 const rows=await first.load();assert.equal(rows.length,2);const changed={...rows[0],atencion:'Edición sólo del navegador'};await first.save([changed,rows[1]]);first.close();
 const second=new DraftStore({factory,legacy});const restored=await second.load();assert.equal(restored.find(r=>r.id==='one')?.atencion,changed.atencion);assert.deepEqual(restored[0].componentesEvaluados[0].fotos,rows[0].componentesEvaluados[0].fotos);assert.equal(legacy.getItem('hpi_evaluations_data_v02'),original);second.close();
 const empty=new DraftStore({factory:new IDBFactory(),legacy:{getItem:key=>key.endsWith('v02')?'[]':original}});assert.deepEqual(await empty.load(),[]);empty.close();
});

test('R133: conflicto entre pestañas no sobrescribe ni elimina registros ajenos',async()=>{
 const factory=new IDBFactory(),legacy={getItem:()=>null},a=new DraftStore({factory,legacy}),b=new DraftStore({factory,legacy});await a.load();await a.save([fixture('one')]);a.close();
 const one=new DraftStore({factory,legacy});const first=await one.load(),second=await b.load();await one.save([{...first[0],atencion:'Pestaña A'}]);
 await assert.rejects(b.save([{...second[0],atencion:'Pestaña B'},fixture('must-rollback')]),DraftConflictError);
 await b.save([...second,fixture('independent')]);await one.save([{...first[0],atencion:'Pestaña A, segunda edición'}]);
 const reader=new DraftStore({factory,legacy}),restored=await reader.load();assert.deepEqual(restored.map(r=>r.id).sort(),['independent','one']);assert.equal(restored.find(r=>r.id==='one')?.atencion,'Pestaña A, segunda edición');for(const store of [one,b,reader])store.close();
});

test('R133: fallo de escritura revierte todos los registros y permite reintentar',async()=>{
 const factory=new IDBFactory(),legacy={getItem:()=>null},store=new DraftStore({factory,legacy});await store.load();await store.save([fixture('one'),fixture('two')]);const rows=await store.load(),changed=rows.map(r=>({...r,atencion:'Cambio'})),put=IDBObjectStore.prototype.put;let writes=0;
 try{IDBObjectStore.prototype.put=function(...args:any[]){if(this.name==='drafts'&&++writes===2)throw new DOMException('Sin espacio','QuotaExceededError');return (put as any).apply(this,args);};await assert.rejects(store.save(changed),/copia/);}
 finally{IDBObjectStore.prototype.put=put;}
 const reader=new DraftStore({factory,legacy}),before=await reader.load();assert.ok(before.every(r=>r.atencion===undefined));reader.close();await store.save(changed);store.close();
 const after=new DraftStore({factory,legacy});assert.ok((await after.load()).every(r=>r.atencion==='Cambio'));after.close();
});

test('R133: migración fallida no marca importada una copia parcial ni inventa datos',async()=>{
 const factory=new IDBFactory(),original=JSON.stringify([fixture('one'),fixture('two')]),legacy={getItem:()=>original},store=new DraftStore({factory,legacy}),add=IDBObjectStore.prototype.add;let writes=0;
 try{IDBObjectStore.prototype.add=function(...args:any[]){if(this.name==='drafts'&&++writes===2)throw new DOMException('Interrupción','AbortError');return (add as any).apply(this,args);};await assert.rejects(store.load(),/copia/);}
 finally{IDBObjectStore.prototype.add=add;store.close();}
 const reader=new DraftStore({factory,legacy});assert.equal((await reader.load()).length,2);assert.equal(legacy.getItem(),original);reader.close();
 const broken=new DraftStore({factory:new IDBFactory(),legacy:{getItem:()=>'{no es JSON'}});await assert.rejects(broken.load(),/copia anterior/);broken.close();
});

test('R133: escribir una edición no vuelve a escribir los demás informes ni usa localStorage',async()=>{
 const store=new DraftStore({factory:new IDBFactory(),legacy:{getItem:()=>null}});await store.load();await store.save([fixture('one'),fixture('two')]);const rows=await store.load(),put=IDBObjectStore.prototype.put;const writes:string[]=[];
 try{IDBObjectStore.prototype.put=function(...args:any[]){if(this.name==='drafts')writes.push(args[0].id);return (put as any).apply(this,args);};await store.save(rows.map(r=>structuredClone(r)));assert.deepEqual(writes,[],'Abrir sin editar no genera una revisión');await store.save([{...rows[0],atencion:'Edición breve'},rows[1]]);await store.save(await store.load());assert.deepEqual(writes,[rows[0].id]);}
 finally{IDBObjectStore.prototype.put=put;store.close();}
});

test('R181: deleteDraft elimina el borrador activo en IndexedDB sin afectar otros informes',async()=>{
 const factory=new IDBFactory(),legacy={getItem:()=>null},store=new DraftStore({factory,legacy});
 await store.load();
 await store.save([fixture('one'),fixture('two')]);
 const local=(await store.load()).find(r=>r.id==='one')!;
 const saved={...local,atencion:'Servidor',savedAt:'2026-10-25T08:00:00Z',savedRevision:2,savedEditingStatus:'borrador' as const,documentCode:'INF-000010'};
 await store.recoverSaved(saved,local);

 await store.deleteDraft('one');
 const afterDelete=await store.load();
 assert.deepEqual(afterDelete.map(r=>r.id),['two']);

 store.close();
 const reader=new DraftStore({factory,legacy});
 const reloaded=await reader.load();
 assert.deepEqual(reloaded.map(r=>r.id),['two']);
 await reader.save([{...reloaded[0],atencion:'Sigue editable'}]);
 reader.close();
});
