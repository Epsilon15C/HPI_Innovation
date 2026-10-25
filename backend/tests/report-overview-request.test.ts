import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fetchReportOverview} from '../../frontend/src/services/reportOverview.js';
const input={query:' OT 2328 ',reason:'' as const,page:2,signal:new AbortController().signal};
test('R144: fallo de proxy HTML se explica en español sin exponer la respuesta ni contadores falsos',async()=>{
 await assert.rejects(fetchReportOverview(input,async()=>new Response('<html>error privado</html>',{status:502}) as any),/^Error: No se pudo consultar el resumen\./);
 await assert.rejects(fetchReportOverview(input,async()=>new Response(JSON.stringify({error:'SQL privado'}),{status:500}) as any),/^Error: No se pudo consultar el resumen\./);
 await assert.rejects(fetchReportOverview(input,async()=>{throw new DOMException('timeout detail','TimeoutError');}),/La consulta tardó demasiado/);
});
test('R144: sesión vencida y respuesta válida vacía se distinguen, URL local acotada y sin caché',async()=>{
 await assert.rejects(fetchReportOverview(input,async()=>new Response('{}',{status:401}) as any),(e:any)=>e.status===401&&e.message==='La sesión venció. Vuelve a ingresar.');
 const data={asOf:'2026-10-25T09:00:00Z',counts:{reports:0,drafts:0,finalized:0,components:0,photos:0,points:0,pendingComponents:0,withoutComponents:0},recent:[],pending:[],pendingTotal:0,pendingMatching:0,pendingPage:1,pendingPages:1,limits:{recent:8,pending:8}};
 const result=await fetchReportOverview(input,async(url,options)=>{assert.equal(String(url),'/api/local/overview?q=OT+2328&page=2');assert.equal(options?.cache,'no-store');return new Response(JSON.stringify(data));});assert.deepEqual(result,data);
 await assert.rejects(fetchReportOverview(input,async()=>new Response('{}')),/No se pudo consultar/);
});
