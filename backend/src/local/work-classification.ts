import type {FastifyInstance} from 'fastify';
import type {PoolClient} from 'pg';
import {pool} from './store.js';
import {snapshotHash} from './domain.js';
import {LocalEmbeddings,validateVector,type EmbeddingClient} from './embedding-client.js';
import {assessTextSafety,type TextSafety} from './text-safety.js';

type Level='good'|'minor'|'work';
export type Input={reportId:string;components:{id:string;observation:string;recommendation:string}[];points:{id:string;componentId:string;observation:string}[]};
export type Config={engine:string;minScore:number;minMargin:number;examples:{id:string;level:Level;text:string;source?:unknown;reviewStatus?:string}[]};
type Candidate={exampleId:string;level:Level;score:number};
type Diagnostic={text:string;accepted:boolean;reason:'accepted'|'low_score'|'low_margin';best:Candidate;alternative:Candidate;margin:number};
type Result={kind:'component'|'point';id:string;levels:Level[];primary?:Level;status:'classified'|'pending';pendingReason?:'empty'|'input_limit'|'unsafe_text'|'unresolved_clauses';safety:TextSafety;diagnostics:Diagnostic[];evidence:{text:string;level:Level;score:number;margin:number;exampleId:string}[]};
const engine='semantic-local-v1.audit-v2.guard-v2';
const reject=(message:string,statusCode=400):never=>{throw Object.assign(new Error(message),{statusCode});};
const exampleCache=new WeakMap<EmbeddingClient,Map<string,Promise<number[][]>>>();

export function classificationInput(content:any):Input{
 return {reportId:content.id,components:content.componentesEvaluados.map((c:any)=>({id:c.id,observation:c.comentario,recommendation:c.recomendacion})),points:(content.assemblyView?.points||[]).map((p:any)=>({id:p.id,componentId:content.assemblyView.parts.find((part:any)=>part.id===p.partId)?.componentId||'',observation:p.observation})).filter((p:any)=>p.componentId)};
}
export function validateConfig(config:Config){
 if(config.engine!=='semantic-local-v1'||!Number.isFinite(config.minScore)||config.minScore<0||config.minScore>1||!Number.isFinite(config.minMargin)||config.minMargin<0||config.minMargin>1||!Array.isArray(config.examples)||!config.examples.length||config.examples.length>200||new Set(config.examples.map(e=>e.id)).size!==config.examples.length||config.examples.some(e=>!['good','minor','work'].includes(e.level)||!e.id||!e.text?.trim()||e.text.length>1500||assessTextSafety(e.text).status==='review')||!['good','minor','work'].every(level=>config.examples.some(e=>e.level===level)))reject('La configuración del clasificador requiere revisión',503);
}
export function classificationTargets(input:Input){
 const build=(kind:'component'|'point',id:string,observation:string,recommendation:string,safety:TextSafety)=>{
  const phrases=(recommendation.trim()||observation).split(/\n+|[.;]\s+/).map(s=>s.trim()).filter(Boolean);
  const limited=phrases.length>24||phrases.some(s=>s.length>1500);
  return {kind,id,safety,limited,phrases:safety.status==='review'||limited?[]:phrases};
 };
 return [...input.components.map(c=>build('component',c.id,c.observation,c.recommendation,assessTextSafety(c.observation,c.recommendation))),...input.points.map(p=>{
  const c=input.components.find(c=>c.id===p.componentId)||reject('El punto debe pertenecer a un componente de esta entrada');
  return build('point',p.id,p.observation||c.observation,c.recommendation,assessTextSafety(c.observation,c.recommendation,p.observation));
 })];
}
async function exampleVectors(config:Config,client:EmbeddingClient,status:Awaited<ReturnType<EmbeddingClient['status']>>){
 let cache=exampleCache.get(client);if(!cache){cache=new Map();exampleCache.set(client,cache);}
 const key=snapshotHash([status.profile.key,config.examples.map(e=>e.text)]);let pending=cache.get(key);
 if(!pending){
  pending=(async()=>{const vectors:number[][]=[];for(let i=0;i<config.examples.length;i+=8){const batch=await client.embed(config.examples.slice(i,i+8).map(e=>e.text),'passage');if(batch.profile.key!==status.profile.key)reject('Cambió el perfil del modelo. Reintenta.',409);batch.vectors.forEach(v=>validateVector(v,status.profile.dimensions));vectors.push(...batch.vectors);}return vectors;})();
  if(cache.size>=4)cache.delete(cache.keys().next().value!);cache.set(key,pending);
 }
 try{return await pending;}catch(error){if(cache.get(key)===pending)cache.delete(key);throw error;}
}
export async function calculateWorkClassification(input:Input,config:Config,client:EmbeddingClient,knownStatus?:Awaited<ReturnType<EmbeddingClient['status']>>){
 validateConfig(config);const all=classificationTargets(input),texts=[...new Set(all.flatMap(t=>t.phrases))];
 const results:Result[]=all.map(t=>({kind:t.kind,id:t.id,levels:[],status:'pending',safety:t.safety,pendingReason:t.safety.status==='review'?'unsafe_text':t.limited?'input_limit':t.phrases.length?'unresolved_clauses':'empty',diagnostics:[],evidence:[]}));
 if(!texts.length)return {profile:{key:'no-text',model:'none',revision:'none'},results};
 const status=knownStatus||await client.status();if(!status.ready)reject('El clasificador local aún no está disponible. Reintenta.',503);
 const examples=await exampleVectors(config,client,status),queries:number[][]=[];
 for(let i=0;i<texts.length;i+=8){const batch=await client.embed(texts.slice(i,i+8),'query');if(batch.profile.key!==status.profile.key)reject('Cambió el perfil del modelo. Reintenta.',409);queries.push(...batch.vectors);}
 queries.forEach(v=>validateVector(v,status.profile.dimensions));
 for(const [index,target] of all.entries()){
  const result=results[index];
  for(const text of target.phrases){
   const vector=queries[texts.indexOf(text)],scored=config.examples.map((e,i)=>({exampleId:e.id,level:e.level,score:vector.reduce((sum,value,j)=>sum+value*examples[i][j],0)})).sort((a,b)=>b.score-a.score||a.exampleId.localeCompare(b.exampleId));
   const best=scored[0],alternative=scored.find(e=>e.level!==best.level)!,margin=best.score-alternative.score,accepted=best.score>=config.minScore&&margin>=config.minMargin;
   result.diagnostics.push({text,best,alternative,margin,accepted,reason:best.score<config.minScore?'low_score':margin<config.minMargin?'low_margin':'accepted'});
   if(accepted){result.levels.push(best.level);result.evidence.push({text,level:best.level,score:best.score,margin,exampleId:best.exampleId});}
  }
  const unique=result.evidence.length===target.phrases.length?[...new Set(result.levels)]:[];
  result.levels=unique.some(v=>v!=='good')?(['minor','work'] as Level[]).filter(v=>unique.includes(v)):unique;result.primary=result.levels.includes('work')?'work':result.levels[0];result.status=result.levels.length?'classified':'pending';
  if(result.status==='classified')delete result.pendingReason;
 }
 return {profile:status.profile,results};
}
export async function linkWorkClassification(c:PoolClient,content:any,revision:number){
 const targets=[...content.componentesEvaluados.map((value:any)=>({kind:'component',value})),...(content.assemblyView?.points||[]).map((value:any)=>({kind:'point',value}))];
 if(new Set(targets.map(t=>t.kind+':'+t.value.id)).size!==targets.length)reject('Identificadores de componente o punto duplicados');
 if(targets.some(t=>t.value.workAssessmentSource)&&content.workClassificationRunId)reject('Usa una sola forma de procedencia de clasificación por versión');
 const runs=new Map<string,any>(),input=classificationInput(content);
 const binding=(data:Input,kind:string,id:string)=>{
  if(kind==='component')return data.components.find(value=>value.id===id);
  const point=data.points.find(value=>value.id===id);return point?{point,component:data.components.find(value=>value.id===point.componentId)}:undefined;
 };
 for(const {kind,value} of targets){
  const source=value.workAssessmentSource;if(!source)continue;
  if(source.type==='manual')continue;
  let run=runs.get(source.runId);if(!run){run=(await c.query('SELECT * FROM local_hpi.work_classification_runs WHERE id=$1',[source.runId])).rows[0];if(run)runs.set(source.runId,run);}
  const expected=run?.results.find((r:any)=>r.kind===kind&&r.id===value.id),original=run&&binding(run.input,kind,value.id),current=binding(input,kind,value.id);
  if(!run||run.status!=='ready'||run.report_id!==content.id||!expected||!original)reject('La propuesta no pertenece a esta pieza o informe',409);
  const levels=value.workAssessments||[value.workAssessment].filter(Boolean);
  if(source.status==='stale'){
   if(levels.length||value.workAssessment!==undefined||value.workAssessmentIndependent!==true)reject('Una propuesta pendiente no puede conservar colores ni heredar el estado de otra pieza',409);
  }else if(snapshotHash(original)!==snapshotHash(current??null)||snapshotHash([...levels].sort())!==snapshotHash([...expected.levels].sort())||value.workAssessmentIndependent!==true)reject('El texto o el semáforo cambió. Actualiza la propuesta o registra una decisión manual.',409);
  await c.query('INSERT INTO local_hpi.work_classification_target_links(report_id,revision,kind,target_id,run_id,status,applied,source_input_hash,current_input_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[content.id,revision,kind,value.id,run.id,source.status,JSON.stringify(levels),snapshotHash(original),snapshotHash(current??null)]);
 }
 if(!content.workClassificationRunId)return;
 const row=(await c.query('SELECT * FROM local_hpi.work_classification_runs WHERE id=$1',[content.workClassificationRunId])).rows[0];
 if(!row||row.status!=='ready'||row.report_id!==content.id||row.input_hash!==snapshotHash(classificationInput(content)))reject('El texto cambió. Vuelve a clasificarlo antes de guardar.',409);
 const applied=[...content.componentesEvaluados.map((v:any)=>({kind:'component',id:v.id,levels:v.workAssessments||[v.workAssessment].filter(Boolean)})),...(content.assemblyView?.points||[]).map((v:any)=>({kind:'point',id:v.id,levels:v.workAssessments||[v.workAssessment].filter(Boolean)}))];
 if(applied.some(a=>{const expected=row.results.find((r:any)=>r.kind===a.kind&&r.id===a.id);return !expected||snapshotHash([...a.levels].sort())!==snapshotHash([...expected.levels].sort());}))reject('El semáforo cambió. Clasifica otra vez o guarda la corrección como manual.',409);
 await c.query('INSERT INTO local_hpi.work_classification_report_links(report_id,revision,run_id,applied) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[content.id,revision,row.id,JSON.stringify(applied)]);
}
export function registerWorkClassification(app:FastifyInstance,client:EmbeddingClient=new LocalEmbeddings()){
 const text={type:'string',maxLength:12000},id={type:'string',minLength:1,maxLength:100};
 const replyRun=(run:any,reused=false)=>({id:run.id,configVersion:run.config_version,engine:run.engine,modelKey:run.model_key,inputHash:run.input_hash,results:run.results,reused});
 app.get('/api/local/work-classification/config',async()=>{const row=(await pool.query('SELECT version,data FROM local_hpi.work_classification_configs WHERE active')).rows[0];if(!row)reject('Falta la configuración del clasificador',503);return row;});
 app.get('/api/local/work-classification/runs/:id',{schema:{params:{type:'object',additionalProperties:false,required:['id'],properties:{id:{type:'string',pattern:'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$'}}}}},async req=>{
  const row=(await pool.query('SELECT r.*,c.data FROM local_hpi.work_classification_runs r JOIN local_hpi.work_classification_configs c ON c.version=r.config_version WHERE r.id=$1',[(req.params as any).id])).rows[0];
  if(!row)reject('Ejecución no encontrada',404);if(row.status!=='ready')reject('La ejecución no tiene un resultado disponible',409);
  const reference=(candidate:any)=>{const example=row.data.examples.find((e:any)=>e.id===candidate.exampleId);return {...candidate,reference:example?{text:example.text,source:example.source||null,reviewStatus:example.reviewStatus||'pendiente_revision'}:null};};
  return {...replyRun(row),input:row.input,thresholds:{minScore:row.data.minScore,minMargin:row.data.minMargin},results:row.results.map((r:any)=>({...r,...(r.diagnostics?{diagnostics:r.diagnostics.map((d:any)=>({...d,best:reference(d.best),alternative:reference(d.alternative)}))}:{})}))};
 });
 app.post('/api/local/work-classification/runs',{bodyLimit:2*1024*1024,schema:{body:{type:'object',additionalProperties:false,required:['reportId','components','points'],properties:{reportId:id,components:{type:'array',maxItems:64,items:{type:'object',additionalProperties:false,required:['id','observation','recommendation'],properties:{id,observation:text,recommendation:text}}},points:{type:'array',maxItems:256,items:{type:'object',additionalProperties:false,required:['id','componentId','observation'],properties:{id,componentId:id,observation:text}}}}}}},async (req,reply)=>{
  const input=req.body as Input;if(new Set(input.components.map(c=>c.id)).size!==input.components.length||new Set(input.points.map(p=>p.id)).size!==input.points.length||input.points.some(p=>!input.components.some(c=>c.id===p.componentId)))reject('Identificadores o componentes de clasificación inválidos');
  const config=(await pool.query('SELECT version,data FROM local_hpi.work_classification_configs WHERE active')).rows[0];if(!config)reject('Falta la configuración del clasificador',503);validateConfig(config.data);
  const hash=snapshotHash(input);let output;
  try{
   const needsModel=classificationTargets(input).some(t=>t.phrases.length),status=needsModel?await client.status():undefined;if(status&&!status.ready)reject('Modelo no disponible',503);
   const cached=(await pool.query("SELECT * FROM local_hpi.work_classification_runs WHERE input_hash=$1 AND config_version=$2 AND engine=$3 AND model_key=$4 AND status='ready'",[hash,config.version,engine,status?.profile.key||'no-text'])).rows[0];
   if(cached)return replyRun(cached,true);
   output=await calculateWorkClassification(input,config.data,client,status);
  }catch(error){await pool.query("INSERT INTO local_hpi.work_classification_runs(report_id,input,input_hash,config_version,engine,model_key,model_profile,status,results,error) VALUES($1,$2,$3,$4,$5,'unavailable','{}','error','[]',$6)",[input.reportId,input,hash,config.version,engine,(error as Error).message]);return reply.code((error as any).statusCode||503).send({error:(error as any).statusCode===409?'Cambió el perfil del modelo. Repite la clasificación.':'El clasificador local no está disponible. Conserva el borrador y reintenta.'});}
  const inserted=(await pool.query("INSERT INTO local_hpi.work_classification_runs(report_id,input,input_hash,config_version,engine,model_key,model_profile,status,results) VALUES($1,$2,$3,$4,$5,$6,$7,'ready',$8) ON CONFLICT DO NOTHING RETURNING *",[input.reportId,input,hash,config.version,engine,output.profile.key,output.profile,JSON.stringify(output.results)])).rows[0];
  const run=inserted||(await pool.query("SELECT * FROM local_hpi.work_classification_runs WHERE input_hash=$1 AND config_version=$2 AND engine=$3 AND model_key=$4 AND status='ready'",[hash,config.version,engine,output.profile.key])).rows[0];
  return replyRun(run,!inserted);
 });
}
