import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildReportOverview,type OverviewProjection} from '../src/local/report-overview.js';
test('R144: clasificación obsoleta y captura faltante no desaparecen al cerrar; filtro sobre todos los pendientes',()=>{
 const rows:OverviewProjection[]=Array.from({length:25},(_,i)=>({id:String(i).padStart(2,'0'),documentCode:'INF-'+i,revision:3,savedAt:'2026-10-25T10:00:00Z',editingStatus:'finalizado',ev:'EV',ot:'002323',cliente:'Cliente',title:'Informe',arrivalPhotos:0,points:0,components:[{id:'c'+i,label:i===24?'Vástago único':'Camisa',photoCount:0,hasObservation:false,hasRecommendation:false,assessment:'work',levels:['minor','work'],stale:true}]}));
 const before=JSON.stringify(rows),result=buildReportOverview(rows,'now','vastago','classification');
 assert.equal(result.counts.finalized,25);assert.equal(result.counts.pendingComponents,25);assert.equal(result.pendingTotal,25);assert.equal(result.pendingMatching,1);assert.equal(result.pending[0].componentId,'c24');assert.deepEqual(result.pending[0].reasons,['photos','observation','recommendation','classification']);assert.equal(result.recent[0].id,'24');
 assert.equal(JSON.stringify(rows),before);
 const current=buildReportOverview([{...rows[0],components:[{...rows[0].components[0],photoCount:1,hasObservation:true,hasRecommendation:true,stale:false}]}],'now');assert.equal(current.counts.pendingComponents,0);assert.equal(current.counts.photos,1);
 const historical=buildReportOverview([{...rows[0],ev:'EV-2328',ot:'2321',title:'Camisa'}],'now','2328');assert.equal(historical.pendingMatching,0);assert.equal(historical.recent.length,0);
});
