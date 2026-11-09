import type {Evaluation} from '../types/hpi';
import {migrateDraft,readLegacyDrafts,validateDraftList} from './draftMigration';
type Row={id:string;revision:number;createdAt:number;data:Omit<Evaluation,'componentes'>};
type Options={factory?:IDBFactory;legacy?:Pick<Storage,'getItem'>;name?:string};
export type DraftRecoveryInfo={id:string;reportId:string;capturedAt:string;basedOnRevision:number|null;reason:'saved'|'copy';targetRevision:number|null;snapshotHash:string};
const recoveryIndex=(value:unknown,reportId:string):DraftRecoveryInfo[]=>{
 const copies=value??[];if(!Array.isArray(copies)||copies.some(c=>!c||typeof c.id!=='string'||c.reportId!==reportId||!Number.isFinite(Date.parse(c.capturedAt))||!['saved','copy'].includes(c.reason)||!/^[0-9a-f]{64}$/.test(c.snapshotHash)))throw Error('No se pudo leer el índice de copias del navegador.');return copies;
};
const digestSnapshot=async(value:unknown)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)))),b=>b.toString(16).padStart(2,'0')).join('');
export class DraftConflictError extends Error{constructor(){super('Este borrador cambió en otra pestaña. Guarda el avance o descarga una copia antes de recargar.');}}
const record=(value:Evaluation)=>{const {componentes,...data}=value;return data;};
// Compare strings directly: photos need no repeated JSON serialization when a view rebuilds objects.
const sameValue=(a:unknown,b:unknown):boolean=>{
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const left=a as Record<string,unknown>,right=b as Record<string,unknown>,keys=Object.keys(left).filter(key=>left[key]!==undefined),other=Object.keys(right).filter(key=>right[key]!==undefined);
 return keys.length===other.length&&keys.every(key=>Object.prototype.hasOwnProperty.call(right,key)&&sameValue(left[key],right[key]));
};
const storageError=(cause:unknown)=>cause instanceof DraftConflictError?cause:new Error(cause instanceof Error&&/copia|anterior|identidades|componente/i.test(cause.message)?cause.message:'No se pudo guardar la copia en este navegador. Guarda el avance o descarga una copia.');
export class DraftStore{
 private connection?:Promise<IDBDatabase>;private initializing?:Promise<void>;private initialized=false;
 private baseline=new Map<string,Evaluation>();private rows=new Map<string,Row>();private queue:Promise<void>=Promise.resolve();
 constructor(private options:Options={}){}
 private db():Promise<IDBDatabase>{
  if(this.connection)return this.connection;
  this.connection=new Promise<IDBDatabase>((resolve,reject)=>{
   let request:IDBOpenDBRequest;try{const factory=this.options.factory??globalThis.indexedDB;if(!factory)throw Error('Almacenamiento no disponible');request=factory.open(this.options.name||'hpi-worker-drafts-v1',1);}catch(e){reject(storageError(e));return;}
   let expired=false;const timer=setTimeout(()=>{expired=true;reject(Error('La copia del navegador está ocupada. Cierra otras ventanas de la app y reintenta.'));},8000);
   const fail=(e:unknown)=>{expired=true;clearTimeout(timer);reject(storageError(e));};
   request.onupgradeneeded=()=>{request.result.createObjectStore('drafts',{keyPath:'id'});request.result.createObjectStore('meta',{keyPath:'key'});};
   request.onerror=()=>fail(request.error);request.onblocked=()=>fail(Error('La copia del navegador está ocupada.'));
   request.onsuccess=()=>{clearTimeout(timer);if(expired){request.result.close();return;}const db=request.result;db.onversionchange=()=>{db.close();this.connection=undefined;};db.onclose=()=>{this.connection=undefined;};resolve(db);};
  }).catch(e=>{this.connection=undefined;throw e;});return this.connection;
 }
 private async initialize(){
  if(this.initialized)return;if(this.initializing)return this.initializing;
  this.initializing=(async()=>{
   const db=await this.db();
   const imported=await new Promise<boolean>((resolve,reject)=>{const tx=db.transaction('meta','readonly'),r=tx.objectStore('meta').get('legacyImported');r.onsuccess=()=>resolve(!!r.result);r.onerror=()=>reject(r.error);});
   if(!imported){
    const legacy=readLegacyDrafts(this.options.legacy??globalThis.localStorage);
    await new Promise<void>((resolve,reject)=>{
     const tx=db.transaction(['drafts','meta'],'readwrite'),meta=tx.objectStore('meta'),check=meta.get('legacyImported');let failure:unknown;
     tx.oncomplete=()=>resolve();tx.onabort=()=>reject(storageError(failure||tx.error));tx.onerror=()=>{};
     check.onsuccess=()=>{if(check.result)return;try{const now=Date.now();for(const [index,value] of legacy.entries())tx.objectStore('drafts').add({id:value.id,revision:1,createdAt:now-index,data:record(value)} satisfies Row);meta.add({key:'legacyImported',version:1,count:legacy.length});}catch(e){failure=e;tx.abort();}};
    });
   }
   const rows=await new Promise<Row[]>((resolve,reject)=>{const tx=db.transaction('drafts','readonly'),request=tx.objectStore('drafts').getAll();request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});
   const stored=new Map<string,Row>(),values=new Map<string,Evaluation>();
   for(const row of rows.sort((a,b)=>b.createdAt-a.createdAt||a.id.localeCompare(b.id))){if(row.id!==row.data?.id||!Number.isInteger(row.revision)||row.revision<1)throw Error('La copia del navegador es ilegible. No se reemplazó.');stored.set(row.id,row);values.set(row.id,migrateDraft(row.data));}
   this.rows=stored;this.baseline=values;this.initialized=true;
  })().catch(e=>{this.initializing=undefined;throw storageError(e);});return this.initializing;
 }
 async load():Promise<Evaluation[]>{await this.initialize();return [...this.baseline.values()];}
 save(values:Evaluation[]):Promise<void>{
  const operation=this.queue.catch(()=>{}).then(async()=>{
   await this.initialize();validateDraftList(values);const changed=values.filter(value=>{const previous=this.baseline.get(value.id);return previous!==value&&(!previous||!sameValue(record(previous),record(value)));});if(!changed.length)return;
   const db=await this.db(),written=new Map<string,Row>();
   await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction('drafts','readwrite'),store=tx.objectStore('drafts');let failure:unknown;
    tx.oncomplete=()=>resolve();tx.onabort=()=>reject(storageError(failure||tx.error));tx.onerror=()=>{};
    for(const value of changed){
     const request=store.get(value.id);
     request.onsuccess=()=>{
      try{
       const previous=request.result as Row|undefined,expected=this.rows.get(value.id)?.revision||0;
       if((previous?.revision||0)!==expected)throw new DraftConflictError();
       const row:Row={id:value.id,revision:expected+1,createdAt:previous?.createdAt??Date.now(),data:record(value)};
       store.put(row);written.set(value.id,row);
      }catch(e){failure=e;try{tx.abort();}catch{/* Another request already aborted the transaction. */}}
     };
    }
   });
   for(const value of changed){this.baseline.set(value.id,value);this.rows.set(value.id,written.get(value.id)!);}
  });this.queue=operation;return operation;
 }
 async listRecoveries(reportId:string):Promise<DraftRecoveryInfo[]>{
  await this.initialize();await this.queue.catch(()=>{});const db=await this.db();
  return new Promise((resolve,reject)=>{const tx=db.transaction('meta','readonly'),request=tx.objectStore('meta').get('draftRecoveryIndex:'+reportId);request.onsuccess=()=>{try{resolve(recoveryIndex(request.result?.copies,reportId).map(c=>({id:c.id,reportId:c.reportId,capturedAt:c.capturedAt,basedOnRevision:c.basedOnRevision,reason:c.reason,targetRevision:c.targetRevision,snapshotHash:c.snapshotHash})));}catch(e){reject(e);}};request.onerror=()=>reject(storageError(request.error));});
 }
 async readRecovery(reportId:string,copyId:string):Promise<Evaluation>{
  await this.initialize();await this.queue.catch(()=>{});const db=await this.db();
  const row:any=await new Promise((resolve,reject)=>{const tx=db.transaction('meta','readonly'),request=tx.objectStore('meta').get('draftRecovery:'+reportId+':'+copyId);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(storageError(request.error));});
  if(!row||row.info?.id!==copyId||row.info.reportId!==reportId||row.data?.id!==reportId)throw Error('La copia del navegador no está disponible para este informe.');
  if(await digestSnapshot(row.data)!==row.info.snapshotHash)throw Error('La copia del navegador no coincide con su huella. No se reemplazó el borrador.');
  return migrateDraft(row.data);
 }
 async recoverSaved(saved:Evaluation,expected:Evaluation):Promise<Evaluation>{
  if(saved.id!==expected.id||!saved.savedAt||!Number.isInteger(saved.savedRevision)||(saved.savedRevision||0)<1||saved.savedEditingStatus!=='borrador')throw Error('La versión guardada no está disponible para recuperar en edición.');
  return this.replaceWithRecovery(saved,expected,'saved',saved.savedRevision!);
 }
 async recoverCopy(reportId:string,copyId:string,expected:Evaluation,server:Evaluation):Promise<Evaluation>{
  if(expected.id!==reportId||server.id!==reportId||server.savedEditingStatus!=='borrador'||!server.savedAt)throw Error('El informe está finalizado o no está disponible para recuperar una copia.');
  const copy=await this.readRecovery(reportId,copyId);
  return this.replaceWithRecovery({...copy,savedAt:undefined,savedEditingStatus:'borrador'},expected,'copy',copy.savedRevision||null);
 }
 private replaceWithRecovery(value:Evaluation,expected:Evaluation,reason:DraftRecoveryInfo['reason'],targetRevision:number|null):Promise<Evaluation>{
  const operation=this.queue.catch(()=>{}).then(async()=>{
   await this.initialize();validateDraftList([value]);const data=structuredClone(record(value)),previousData=structuredClone(record(expected)),stored=this.rows.get(value.id);
   if(!stored)throw new DraftConflictError();const previousStored=structuredClone(stored.data),snapshotHash=await digestSnapshot(previousStored);
   const info:DraftRecoveryInfo={id:crypto.randomUUID(),reportId:value.id,capturedAt:new Date().toISOString(),basedOnRevision:expected.savedRevision||null,reason,targetRevision,snapshotHash},db=await this.db();let written:Row|undefined;
   await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction(['drafts','meta'],'readwrite'),drafts=tx.objectStore('drafts'),meta=tx.objectStore('meta'),request=drafts.get(value.id);let failure:unknown;
    tx.oncomplete=()=>resolve();tx.onabort=()=>reject(storageError(failure||tx.error));tx.onerror=()=>{};
    const abort=(e:unknown)=>{failure=e;try{tx.abort();}catch{/* Already aborted. */}};
    request.onsuccess=()=>{try{
     const previous=request.result as Row|undefined,revision=this.rows.get(value.id)?.revision||0;
     if(!previous||previous.revision!==revision||!sameValue(previous.data,previousStored)||!sameValue(record(migrateDraft(previous.data)),record(migrateDraft(previousData)))||expected.id!==value.id)throw new DraftConflictError();
     const index=meta.get('draftRecoveryIndex:'+value.id);
     index.onsuccess=()=>{try{
      const copies=recoveryIndex(index.result?.copies,value.id),duplicate=copies.find(copy=>copy.snapshotHash===snapshotHash);
      const write=()=>{written={id:value.id,revision:revision+1,createdAt:previous.createdAt,data};drafts.put(written);};
      if(!duplicate){
       meta.add({key:'draftRecovery:'+value.id+':'+info.id,info,data:previous.data});
       meta.put({key:'draftRecoveryIndex:'+value.id,copies:[info,...copies]});
       write();
      }else{
       const old=meta.get('draftRecovery:'+value.id+':'+duplicate.id);old.onsuccess=()=>{try{if(old.result?.info?.snapshotHash!==snapshotHash||!sameValue(old.result?.data,previous.data))throw Error('La copia anterior del navegador no se puede verificar. No se reemplazó.');write();}catch(e){abort(e);}};
      }
     }catch(e){abort(e);}};
    }catch(e){abort(e);}};
   });
   const result=migrateDraft(data);this.rows.set(value.id,written!);this.baseline.set(value.id,result);return result;
  });this.queue=operation.then(()=>{},()=>{});return operation;
 }
 deleteDraft(id:string):Promise<void>{
  const operation=this.queue.catch(()=>{}).then(async()=>{
   await this.initialize();
   const db=await this.db();
   await new Promise<void>((resolve,reject)=>{
    const tx=db.transaction(['drafts','meta'],'readwrite'),drafts=tx.objectStore('drafts'),meta=tx.objectStore('meta');let failure:unknown;
    const abort=(e:unknown)=>{failure=e;try{tx.abort();}catch{/* Already aborted. */}};
    tx.oncomplete=()=>resolve();tx.onabort=()=>reject(storageError(failure||tx.error));tx.onerror=()=>{};
    try{
     drafts.delete(id);
     const indexKey='draftRecoveryIndex:'+id,prefix='draftRecovery:'+id+':';
     const indexReq=meta.get(indexKey);
     indexReq.onsuccess=()=>{
      try{
       for(const copy of Array.isArray(indexReq.result?.copies)?indexReq.result.copies:[]){
        if(copy&&typeof copy.id==='string')meta.delete(prefix+copy.id);
       }
       meta.delete(indexKey);
      }catch(e){abort(e);}
     };
     const keysReq=meta.getAllKeys();
     keysReq.onsuccess=()=>{
      try{for(const key of keysReq.result)if(typeof key==='string'&&key.startsWith(prefix))meta.delete(key);}catch(e){abort(e);}
     };
    }catch(e){abort(e);}
   });
   this.rows.delete(id);this.baseline.delete(id);
  });
  this.queue=operation.then(()=>{},()=>{});
  return operation;
 }
 close(){this.connection?.then(db=>db.close()).catch(()=>{});this.connection=undefined;}
}
