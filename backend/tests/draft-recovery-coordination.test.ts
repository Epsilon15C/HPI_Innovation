import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DraftPersistence} from '../../frontend/src/services/draftPersistence.js';

test('R140: un auto-guardado pendiente no repone el borrador antiguo después de recuperar',async()=>{
 const initial:any[]=[{id:'one',atencion:'Inicial'}],changed:any[]=[{id:'one',atencion:'Local'}],writes:string[]=[],server:any={id:'one',atencion:'Servidor'};let release!:()=>void,started!:()=>void,committed:any[]=[];
 const waiting=new Promise<void>(resolve=>{release=resolve;}),entered=new Promise<void>(resolve=>{started=resolve;}),session=new DraftPersistence(initial,async rows=>{writes.push(rows[0].atencion);});
 session.accept(changed);const recovering=session.recover(async()=>{started();await waiting;return server;},rows=>{committed=rows;});await entered;
 session.accept(changed);const pending=session.flush();release();await Promise.all([recovering,pending]);assert.deepEqual(writes,['Local']);assert.equal(committed[0].atencion,'Servidor');assert.equal(session.isDurable(),true);
 session.accept(committed);await session.flush();assert.deepEqual(writes,['Local']);
 session.accept([{...server,atencion:'Nueva edición'}]);await session.flush();assert.deepEqual(writes,['Local','Nueva edición']);
});

test('R140: fallos de persistencia o recuperación conservan el borrador y no confirman sustitución',async()=>{
 const initial:any[]=[{id:'one',atencion:'Inicial'}],changed:any[]=[{id:'one',atencion:'Local'}];let writes=0,operations=0,commits=0,fail=true;
 const session=new DraftPersistence(initial,async()=>{writes++;if(fail)throw Error('Sin espacio');});session.accept(changed);
 await assert.rejects(session.recover(async()=>{operations++;return {id:'one'} as any;},()=>{commits++;}),/Sin espacio/);assert.equal(operations,0);assert.equal(commits,0);assert.equal(session.isDurable(),false);
 fail=false;await assert.rejects(session.recover(async()=>{operations++;throw Error('Conflicto');},()=>{commits++;}),/Conflicto/);assert.equal(writes,2);assert.equal(commits,0);assert.equal(session.isDurable(),true);await session.flush();assert.equal(writes,2);
});

test('R181: remove serializa con flush pendiente, limpia el registro y no repone el borrador eliminado',async()=>{
 const initial:any[]=[{id:'one',atencion:'A1'},{id:'two',atencion:'B1'}];
 const dirtyOne:any[]=[{id:'one',atencion:'A2'},{id:'two',atencion:'B1'}];
 const dirtyBoth:any[]=[{id:'one',atencion:'A2'},{id:'two',atencion:'B2'}];
 const writes:string[][]=[],deleted:string[]=[];
 let releaseFlush!:()=>void,enteredFlush!:()=>void;
 let blockFirst=true;
 const flushBlocked=new Promise<void>(resolve=>{releaseFlush=resolve;});
 const flushEntered=new Promise<void>(resolve=>{enteredFlush=resolve;});

 let committed:any[]=[];
 const session=new DraftPersistence(initial,async rows=>{
  if(blockFirst){blockFirst=false;enteredFlush();await flushBlocked;}
  writes.push(rows.map(r=>r.id+':'+r.atencion));
 });

 session.accept(dirtyOne);
 const pendingFlush=session.flush();
 await flushEntered;
 const removing=(session as any).remove('one',async()=>{deleted.push('one');},rows=>{committed=rows;});
 releaseFlush();
 await Promise.all([pendingFlush,removing]);

 assert.deepEqual(deleted,['one']);
 assert.deepEqual(committed.map(r=>r.id),['two']);
 assert.equal(session.isDurable(),true);
 assert.deepEqual(writes,[['one:A2','two:B1']]);

 session.accept(dirtyBoth);
 let committedTwo:any[]=[];
 await (session as any).remove('one',async()=>{deleted.push('one-again');},rows=>{committedTwo=rows;});
 assert.deepEqual(committedTwo.map(r=>r.id),['two']);
 assert.equal(session.isDurable(),true);
 assert.deepEqual(writes[1],['two:B2']);
});
