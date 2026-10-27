import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ragRequest} from '../../frontend/src/services/rag.js';

test('R75: fallo de red se explica en español sin repetir escrituras y permite reintento explícito',async()=>{
 const original=globalThis.fetch;let calls=0;
 try{globalThis.fetch=async()=>{calls++;throw new TypeError('Failed to fetch');};await assert.rejects(ragRequest('admin/jobs','clave-qa',{kind:'index'}),/No se pudo conectar/);assert.equal(calls,1);globalThis.fetch=async()=>new Response(JSON.stringify({ok:true}),{status:200});assert.deepEqual(await ragRequest('admin/summary','clave-qa'),{ok:true});}finally{globalThis.fetch=original;}
});
test('R75: tiempo máximo explícito y errores de credencial conservan su significado',async()=>{
 const original=globalThis.fetch;
 try{let signal:AbortSignal|undefined;globalThis.fetch=async(_url,options)=>{signal=options?.signal as AbortSignal;return new Response(JSON.stringify({error:'Clave de administración incorrecta'}),{status:401});};await assert.rejects(ragRequest('admin/summary','clave-qa'),/Clave de administración incorrecta/);assert.ok(signal instanceof AbortSignal);globalThis.fetch=async()=>{throw new DOMException('Timed out','TimeoutError');};await assert.rejects(ragRequest('admin/summary'),/tardó demasiado/);}finally{globalThis.fetch=original;}
});
