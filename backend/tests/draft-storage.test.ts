import {test} from 'node:test';
import assert from 'node:assert/strict';
import {IDBFactory,IDBObjectStore} from 'fake-indexeddb';
import {loadEvaluations,saveEvaluations} from '../../frontend/src/utils/storage.js';
import {DraftStore,DraftConflictError} from '../../frontend/src/services/draftStore.js';
import {migrateDraft} from '../../frontend/src/services/draftMigration.js';
const fixture=(id:string):any=>({id,ev:'EV-'+id,ot:'QA',cliente:'Control aislado',componentesEvaluados:[{id:'piece',tipo:'Camisa',categoria:'Principales',fotos:[{id:'photo',nombre:'Control.png',dataUrl:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l+0AAAAASUVORK5CYII='}],comentario:'Texto original.',recomendacion:'Revisión pendiente.'}],repuestos:[],trabajos:[],conclusiones:[]});

test('R140: recuperar guardado conserva una copia reabrible con fotos y revisión original',async()=>{
 const factory=new IDBFactory(),legacy={getItem:()=>null},store=new DraftStore({factory,legacy});await store.load();await store.save([fixture('one')]);
 const local={...(await store.load())[0],savedRevision:3,atencion:'Sólo local'};await store.save([local]);
 const saved={...local,atencion:'Servidor',savedAt:'2026-10-25T08:00:00Z',savedRevision:4,savedEditingStatus:'borrador' as const,documentCode:'INF-000042'};
 const recovered=await (store as any).recoverSaved(saved,local);assert.equal(recovered.atencion,'Servidor');assert.equal(recovered.savedRevision,4);store.close();
 const reader=new DraftStore({factory,legacy}),active=(await reader.load())[0],copies=await (reader as any).listRecoveries('one');assert.equal(active.atencion,'Servidor');assert.equal(copies.length,1);assert.ok(!JSON.stringify(copies).includes('data:image'));
 const copy=await (reader as any).readRecovery('one',copies[0].id);assert.equal(copy.atencion,'Sólo local');assert.equal(copy.savedRevision,3);assert.deepEqual(copy.componentesEvaluados[0].fotos,local.componentesEvaluados[0].fotos);
 const restored=await (reader as any).recoverCopy('one',copies[0].id,active,saved);assert.equal(restored.atencion,'Sólo local');assert.equal(restored.savedRevision,3,'No rebasar la revisión antigua sobre la nueva');assert.equal(restored.savedAt,undefined);assert.equal((await (reader as any).listRecoveries('one')).length,2);reader.close();
});

test('R140: recuperar es atómico ante falta de espacio y conflictos entre pestañas',async()=>{
 const factory=new IDBFactory(),legacy={getItem:()=>null},store=new DraftStore({factory,legacy});await store.load();await store.save([fixture('one')]);const local=(await store.load())[0],saved={...local,atencion:'Servidor',savedRevision:4,savedAt:'2026-10-25T08:00:00Z',savedEditingStatus:'borrador' as const};
 const put=IDBObjectStore.prototype.put;try{IDBObjectStore.prototype.put=function(...args:any[]){if(this.name==='meta'&&args[0].key.startsWith('draftRecoveryIndex:'))throw new DOMException('Sin espacio','QuotaExceededError');return (put as any).apply(this,args);};await assert.rejects(store.recoverSaved(saved,local),/copia/);}finally{IDBObjectStore.prototype.put=put;}
 const reader=new DraftStore({factory,legacy});assert.equal((await reader.load())[0].atencion,undefined);assert.deepEqual(await reader.listRecoveries('one'),[]);
 await reader.save([{...local,atencion:'Otra pestaña'}]);await assert.rejects(store.recoverSaved(saved,local),DraftConflictError);assert.deepEqual(await reader.listRecoveries('one'),[]);store.close();reader.close();
});

test('R140: copias inmutables sin duplicados, pertenencia y cierre protegidos',async()=>{
 const factory=new IDBFactory(),legacy={getItem:()=>null},store=new DraftStore({factory,legacy});await store.load();await store.save([migrateDraft({...fixture('one'),savedRevision:3,savedEditingStatus:'borrador'})]);const local=(await store.load())[0],saved={...local,atencion:'Servidor',savedRevision:4,savedAt:'2026-10-25T08:00:00Z'};
 const active=await store.recoverSaved(saved,local),first=(await store.listRecoveries('one'))[0],original=await store.readRecovery('one',first.id);original.atencion='Cambio en memoria';assert.equal((await store.readRecovery('one',first.id)).atencion,undefined);
 const restored=await store.recoverCopy('one',first.id,active,saved);await store.recoverSaved(saved,restored);assert.equal((await store.listRecoveries('one')).length,2,'Las alternancias entre los mismos snapshots no duplican las fotos');
 await assert.rejects(store.readRecovery('other',first.id),/no está disponible/);await assert.rejects(store.readRecovery('one','ausente'),/no está disponible/);
 await assert.rejects(store.recoverSaved({...saved,id:'other'},saved),/no está disponible/);await assert.rejects(store.recoverSaved({...saved,savedEditingStatus:'finalizado'},saved),/no está disponible/);
 await assert.rejects(store.recoverCopy('one',first.id,saved,{...saved,savedEditingStatus:'finalizado'}),/finalizado/);assert.equal((await store.load())[0].atencion,'Servidor');store.close();
});

test('R140: una copia dañada no se descarga ni reemplaza el borrador activo',async()=>{
 const factory=new IDBFactory(),legacy={getItem:()=>null},store=new DraftStore({factory,legacy});await store.load();await store.save([fixture('one')]);const local=(await store.load())[0],saved={...local,savedAt:'2026-10-25T08:00:00Z',savedRevision:4,savedEditingStatus:'borrador' as const};await store.recoverSaved(saved,local);const copy=(await store.listRecoveries('one'))[0];
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{const request=factory.open('hpi-worker-drafts-v1',1);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
 await new Promise<void>((resolve,reject)=>{const tx=db.transaction('meta','readwrite'),meta=tx.objectStore('meta'),request=meta.get('draftRecovery:one:'+copy.id);request.onsuccess=()=>meta.put({...request.result,data:{...request.result.data,atencion:'Corrupción controlada'}});tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);});db.close();
 await assert.rejects(store.readRecovery('one',copy.id),/huella/);await assert.rejects(store.recoverCopy('one',copy.id,(await store.load())[0],saved),/huella/);assert.equal((await store.load())[0].savedAt,saved.savedAt);assert.equal((await store.listRecoveries('one')).length,1);store.close();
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

test('R181: deleteDraft elimina el borrador y sus copias de recuperación en IndexedDB sin afectar otros informes',async()=>{
 const factory=new IDBFactory(),legacy={getItem:()=>null},store=new DraftStore({factory,legacy});
 await store.load();
 await store.save([fixture('one'),fixture('two')]);
 const local=(await store.load()).find(r=>r.id==='one')!;
 const saved={...local,atencion:'Servidor',savedAt:'2026-10-25T08:00:00Z',savedRevision:2,savedEditingStatus:'borrador' as const,documentCode:'INF-000010'};
 await store.recoverSaved(saved,local);
 assert.equal((await store.listRecoveries('one')).length,1);

 await (store as any).deleteDraft('one');
 const afterDelete=await store.load();
 assert.deepEqual(afterDelete.map(r=>r.id),['two']);
 assert.deepEqual(await store.listRecoveries('one'),[]);

 store.close();
 const reader=new DraftStore({factory,legacy});
 const reloaded=await reader.load();
 assert.deepEqual(reloaded.map(r=>r.id),['two']);
 assert.deepEqual(await reader.listRecoveries('one'),[]);
 const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=factory.open('hpi-worker-drafts-v1',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 const metaKeys=await new Promise<IDBValidKey[]>((resolve,reject)=>{const tx=db.transaction('meta','readonly'),r=tx.objectStore('meta').getAllKeys();r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
 assert.ok(!metaKeys.some(k=>String(k).includes(':one')));
 db.close();
 await reader.save([{...reloaded[0],atencion:'Sigue editable'}]);
 reader.close();
});
