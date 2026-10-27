import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fetchReportOverview} from '../../frontend/src/services/reportOverview.js';
import * as requests from '../../frontend/src/services/reportOverview.js';
const input={query:' OT 2328 ',reason:'' as const,page:2,signal:new AbortController().signal};
test('R144: fallo de proxy HTML se explica en español sin exponer la respuesta ni contadores falsos',async()=>{
 await assert.rejects(fetchReportOverview(input,async()=>new Response('<html>error privado</html>',{status:502}) as any),/^Error: No se pudo consultar el resumen\./);
 await assert.rejects(fetchReportOverview(input,async()=>new Response(JSON.stringify({error:'SQL privado'}),{status:500}) as any),/^Error: No se pudo consultar el resumen\./);
 await assert.rejects(fetchReportOverview(input,async()=>{throw new DOMException('timeout detail','TimeoutError');}),/La consulta tardó demasiado/);
});
test('R145: consulta analítica local con cobertura vacía null, error seguro y respuesta inconsistente rechazada',async()=>{
 const read=(requests as any).fetchAssessmentOverview,data={asOf:'2026-10-25T09:00:00Z',kind:'point',totals:{components:0,points:0},summary:{total:0,current:0,stale:0,unclassified:0,coverage:null,levels:{good:0,minor:0,work:0,mixed:0},origins:{manual:0,classification:0,legacy:0,none:0}},rows:[],matching:0,page:1,pages:1,pageSize:8};
 const options={kind:'point',query:'2328',page:2,origin:'classification',signal:input.signal};
 assert.deepEqual(await read(options,async(url:any)=>{assert.equal(String(url),'/api/local/overview/assessments?q=2328&page=2&kind=point&origin=classification');return new Response(JSON.stringify(data));}),data);
 await assert.rejects(read(options,async()=>new Response('<html>proxy detail</html>',{status:502})),/No se pudo consultar el semáforo/);
 await assert.rejects(read(options,async()=>new Response(JSON.stringify({...data,summary:{...data.summary,coverage:1}}))),/No se pudo consultar/);
});
test('R144: sesión vencida y respuesta válida vacía se distinguen, URL local acotada y sin caché',async()=>{
 await assert.rejects(fetchReportOverview(input,async()=>new Response('{}',{status:401}) as any),(e:any)=>e.status===401&&e.message==='La sesión venció. Vuelve a ingresar.');
 const data={asOf:'2026-10-25T09:00:00Z',counts:{reports:0,drafts:0,finalized:0,components:0,photos:0,points:0,pendingComponents:0,withoutComponents:0},recent:[],pending:[],pendingTotal:0,pendingMatching:0,pendingPage:1,pendingPages:1,limits:{recent:8,pending:8}};
 const result=await fetchReportOverview(input,async(url,options)=>{assert.equal(String(url),'/api/local/overview?q=OT+2328&page=2');assert.equal(options?.cache,'no-store');return new Response(JSON.stringify(data));});assert.deepEqual(result,data);
 await assert.rejects(fetchReportOverview(input,async()=>new Response('{}')),/No se pudo consultar/);
});
