import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {buildApp} from '../src/local/app.js';
import {pool} from '../src/local/store.js';
import {clientProjection} from '../src/local/client-projection.js';

export async function classificationEditChecks(t:any){
 await t.test('R132: origen por objetivo valida texto/niveles y guarda pendientes sin inferir',async()=>{
  const id='edit-'+randomUUID(),profile={key:'edit-'+randomUUID(),model:'fixture',revision:'1',dimensions:384,dtype:'test',pooling:'mean',normalize:true,runtime:'test',prefixes:'test'};
  let calls=0;const client={status:async()=>({ready:true,profile}),embed:async(texts:string[])=>{calls++;return {profile,vectors:texts.map(()=>Array.from({length:384},(_,i)=>i===0?1:0))};}};
  const app=buildApp({rag:{embeddingClient:client}}),input={reportId:id,components:[{id:'c',observation:'Rayas internas.',recommendation:'Pulido general.'},{id:'other',observation:'Desgaste.',recommendation:'Limpieza general.'},{id:'steady',observation:'Sin cambio.',recommendation:'Limpieza general.'}],points:[{id:'p',componentId:'c',observation:'Rayas en zona seleccionada.'}]};
  try{
   const response=await app.inject({method:'POST',url:'/api/local/work-classification/runs',payload:input});assert.equal(response.statusCode,200);const run=response.json();
   const state=(kind:string,key:string)=>{const r=run.results.find((r:any)=>r.kind===kind&&r.id===key);return {workAssessment:r.primary,workAssessments:r.levels.length>1?r.levels:undefined,workAssessmentIndependent:true,workAssessmentSource:{type:'classification',runId:run.id,status:'current'}};};
   const content:any={id,ev:'QA edición',ot:'QA EDIT',cliente:'Cliente aislado',componentesEvaluados:input.components.map(c=>({id:c.id,tipo:'Camisa',categoria:'Principales',comentario:c.observation,recomendacion:c.recommendation,fotos:[],...state('component',c.id)})),assemblyView:{schemaVersion:1,modelVersion:'basic-v1',parts:[{id:'part',componentId:'c',family:'camisa',label:'Camisa',offset:[0,0,0]}],points:[{id:'p',partId:'part',position:[1,0,0],photoIds:['retired'],observation:input.points[0].observation,...state('point','p')}]},repuestos:[],trabajos:[],conclusiones:[]};
   const put=(value:any,expectedRevision:number)=>app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+id,payload:{expectedRevision,content:value}});
   const invalid=structuredClone(content);invalid.componentesEvaluados[0].recomendacion='Texto distinto al clasificado';assert.equal((await put(invalid,0)).statusCode,409);
   assert.equal((await put(content,0)).statusCode,200);
   const forged=structuredClone(content);forged.componentesEvaluados[1].workAssessment='good';assert.equal((await put(forged,1)).statusCode,409);assert.equal((await pool.query('SELECT count(*)::int n FROM local_hpi.work_classification_target_links WHERE report_id=$1 AND revision=2',[id])).rows[0].n,0,'El fallo revierte los vínculos anteriores de la misma transacción');
   const foreign=structuredClone(content);foreign.id='foreign-'+id;assert.equal((await app.inject({method:'PUT',url:'/api/local/saved-evaluations/'+foreign.id,payload:{expectedRevision:0,content:foreign}})).statusCode,409);
   const levelsBefore=calls,changed=structuredClone(content);changed.componentesEvaluados[0].comentario='Nueva observación.';
   for(const target of [changed.componentesEvaluados[0],changed.assemblyView.points[0]]){delete target.workAssessment;delete target.workAssessments;target.workAssessmentSource.status='stale';}
   changed.componentesEvaluados[1]={...changed.componentesEvaluados[1],workAssessment:'good',workAssessments:undefined,workAssessmentSource:{type:'manual'}};
   assert.equal((await put(changed,1)).statusCode,200);assert.equal(calls,levelsBefore,'Guardar un pendiente no debe llamar al modelo');
   const saved=(await app.inject('/api/local/saved-evaluations/'+id)).json();assert.equal(saved.content.assemblyView.points[0].workAssessmentSource.status,'stale');assert.equal(saved.content.componentesEvaluados[1].workAssessmentSource.type,'manual');
   const links=(await pool.query('SELECT status,kind,target_id FROM local_hpi.work_classification_target_links WHERE report_id=$1 AND revision=2 ORDER BY kind,target_id',[id])).rows;assert.equal(links.length,3);assert.equal(links.filter(r=>r.status==='stale').length,2);assert.equal(links.find(r=>r.target_id==='steady').status,'current');
   await assert.rejects(pool.query('UPDATE local_hpi.work_classification_target_links SET status=$1 WHERE report_id=$2',['current',id]),/inmutables/i);
   const bad=structuredClone(changed);bad.componentesEvaluados[0].workAssessment='work';assert.equal((await put(bad,2)).statusCode,409);
   for(const origin of [{type:'manual',runId:run.id},{type:'classification',runId:run.id,status:'approved'},{type:'classification',runId:'not-a-uuid',status:'current'}]){const invalid=structuredClone(changed);invalid.componentesEvaluados[0].workAssessmentSource=origin;assert.equal((await put(invalid,2)).statusCode,400);}
   const projection=clientProjection(saved.content,{documentCode:saved.documentCode,revision:saved.revision});assert.equal(projection.assemblyView.points[0].workAssessmentIndependent,true);assert.ok(!JSON.stringify(projection).includes('workAssessmentSource'));assert.ok(!JSON.stringify(projection).includes(run.id));
   const secondInput={reportId:id,components:[{...input.components[0],observation:'Nueva observación.'}],points:input.points},second=(await app.inject({method:'POST',url:'/api/local/work-classification/runs',payload:secondInput})).json(),mixed=structuredClone(changed);
   for(const target of [mixed.componentesEvaluados[0],mixed.assemblyView.points[0]]){target.workAssessmentSource={type:'classification',runId:second.id,status:'current'};}
   assert.equal((await put(mixed,2)).statusCode,200);assert.equal((await pool.query('SELECT count(DISTINCT run_id)::int n FROM local_hpi.work_classification_target_links WHERE report_id=$1 AND revision=3',[id])).rows[0].n,2);
  }finally{await app.close();}
 });
}
