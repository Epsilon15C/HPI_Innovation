import {test} from 'node:test';
import assert from 'node:assert/strict';
import Fastify from 'fastify';
import {aiRoutes} from '../src/routes/aiRoutes.js';
test('Gemini: rutas heredadas desactivadas sin inferencia ni fallback',async()=>{
 const app=Fastify();await app.register(aiRoutes);
 try{for(const url of ['/api/ai/suggest-recommendations','/api/ai/classify-photos']){const r=await app.inject({method:'POST',url,payload:{}});assert.equal(r.statusCode,503);assert.equal(r.json().code,'AI_DISABLED');}}finally{await app.close();}
});
