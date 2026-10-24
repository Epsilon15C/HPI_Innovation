import type {FastifyInstance} from 'fastify';
import type {PoolClient} from 'pg';
import {pool} from './store.js';
import {snapshotHash} from './domain.js';
import {LocalEmbeddings,validateVector,type EmbeddingClient} from './rag-embeddings.js';
type Level='good'|'minor'|'work';
type Input={reportId:string;components:{id:string;observation:string;recommendation:string}[];points:{id:string;componentId:string;observation:string}[]};
type Config={engine:string;minScore:number;minMargin:number;examples:{id:string;level:Level;text:string}[]};
type Result={kind:'component'|'point';id:string;levels:Level[];primary?:Level;status:'classified'|'pending';evidence:{text:string;level:Level;score:number;margin:number;exampleId:string}[]};
const reject=(message:string,statusCode=400):never=>{throw Object.assign(new Error(message),{statusCode});};
export function classificationInput(content:any):Input{return {reportId:content.id,components:content.componentesEvaluados.map((c:any)=>({id:c.id,observation:c.comentario,recommendation:c.recomendacion})),points:(content.assemblyView?.points||[]).map((p:any)=>({id:p.id,componentId:content.assemblyView.parts.find((part:any)=>part.id===p.partId)?.componentId||'',observation:p.observation})).filter((p:any)=>p.componentId)};}
export function validateConfig(config:Config){if(config.engine!=='semantic-local-v1'||!Number.isFinite(config.minScore)||config.minScore<0||config.minScore>1||!Number.isFinite(config.minMargin)||config.minMargin<0||config.minMargin>1||!Array.isArray(config.examples)||!config.examples.length||config.examples.length>200||new Set(config.examples.map(e=>e.id)).size!==config.examples.length||config.examples.some(e=>!['good','minor','work'].includes(e.level)||!e.id||!e.text?.trim()||e.text.length>1500)||!['good','minor','work'].every(level=>config.examples.some(e=>e.level===level)))reject('La configuración del clasificador requiere revisión',503);}
export async function calculateWorkClassification(input:Input,config:Config,client:EmbeddingClient){
 validateConfig(config);
 const targets=input.components.map(c=>({kind:'component' as const,id:c.id,observation:c.observation,recommendation:c.recommendation})).concat(input.points.map(p=>{const c=input.components.find(c=>c.id===p.componentId)||reject('El punto debe pertenecer a un componente de esta entrada');return {kind:'point' as any,id:p.id,observation:p.observation||c.observation,recommendation:c.recommendation};}));
 const clauses=(text:string)=>{const chunks=text.split(/\n+|[.;]\s+/).map(s=>s.trim()).filter(Boolean);return chunks.length>24||chunks.some(s=>s.length>1500)?[]:chunks;};
 const texts=[...new Set(targets.flatMap(t=>clauses(t.recommendation.trim()||t.observation)))];
 const results:Result[]=targets.map(t=>({kind:t.kind,id:t.id,levels:[],status:'pending',evidence:[]}));
 if(!texts.length)return {profile:{key:'no-text',model:'none',revision:'none'},results};
 const status=await client.status();if(!status.ready)reject('El clasificador local aún no está disponible. Reintenta.',503);
 const examples:{vectors:number[][]}={vectors:[]};for(let i=0;i<config.examples.length;i+=8){const batch=await client.embed(config.examples.slice(i,i+8).map(e=>e.text),'passage');if(batch.profile.key!==status.profile.key)reject('Cambió el perfil del modelo. Reintenta.',409);examples.vectors.push(...batch.vectors);}
 const queries:number[][]=[];for(let i=0;i<texts.length;i+=8){const batch=await client.embed(texts.slice(i,i+8),'query');if(batch.profile.key!==status.profile.key)reject('Cambió el perfil del modelo. Reintenta.',409);queries.push(...batch.vectors);}
 [...examples.vectors,...queries].forEach(v=>validateVector(v,status.profile.dimensions));
 for(const [index,target] of targets.entries()){
  const result=results[index];for(const text of clauses(target.recommendation.trim()||target.observation)){
   const vector=queries[texts.indexOf(text)],scored=config.examples.map((e,i)=>({...e,score:vector.reduce((sum,value,j)=>sum+value*examples.vectors[i][j],0)})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)),best=scored[0],other=scored.find(e=>e.level!==best.level)!,margin=best.score-other.score;
   if(best.score>=config.minScore&&margin>=config.minMargin){result.levels.push(best.level);result.evidence.push({text,level:best.level,score:best.score,margin,exampleId:best.id});}
  }
  const unique=result.evidence.length===clauses(target.recommendation.trim()||target.observation).length?[...new Set(result.levels)]:[];result.levels=unique.some(v=>v!=='good')?(['minor','work'] as Level[]).filter(v=>unique.includes(v)):unique;result.primary=result.levels.includes('work')?'work':result.levels[0];result.status=result.levels.length?'classified':'pending';
 }
 return {profile:status.profile,results};
}
export async function linkWorkClassification(c:PoolClient,content:any,revision:number){
 if(!content.workClassificationRunId)return;
 const row=(await c.query('SELECT * FROM local_hpi.work_classification_runs WHERE id=$1',[content.workClassificationRunId])).rows[0];
 if(!row||row.status!=='ready'||row.report_id!==content.id||row.input_hash!==snapshotHash(classificationInput(content)))reject('El texto cambió. Vuelve a clasificarlo antes de guardar.',409);
 const applied=[...content.componentesEvaluados.map((v:any)=>({kind:'component',id:v.id,levels:v.workAssessments||[v.workAssessment].filter(Boolean)})),...(content.assemblyView?.points||[]).map((v:any)=>({kind:'point',id:v.id,levels:v.workAssessments||[v.workAssessment].filter(Boolean)}))];
 await c.query('INSERT INTO local_hpi.work_classification_report_links(report_id,revision,run_id,applied) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[content.id,revision,row.id,JSON.stringify(applied)]);
}
export function registerWorkClassification(app:FastifyInstance,client:EmbeddingClient=new LocalEmbeddings()){
 const text={type:'string',maxLength:12000},id={type:'string',minLength:1,maxLength:100};
 app.get('/api/local/work-classification/config',async()=>{const row=(await pool.query('SELECT version,data FROM local_hpi.work_classification_configs WHERE active')).rows[0];if(!row)reject('Falta la configuración del clasificador',503);return row;});
 app.post('/api/local/work-classification/runs',{bodyLimit:2*1024*1024,schema:{body:{type:'object',additionalProperties:false,required:['reportId','components','points'],properties:{reportId:id,components:{type:'array',maxItems:64,items:{type:'object',additionalProperties:false,required:['id','observation','recommendation'],properties:{id,observation:text,recommendation:text}}},points:{type:'array',maxItems:256,items:{type:'object',additionalProperties:false,required:['id','componentId','observation'],properties:{id,componentId:id,observation:text}}}}}}},async (req,reply)=>{
  const input=req.body as Input;if(new Set(input.components.map(c=>c.id)).size!==input.components.length||new Set(input.points.map(p=>p.id)).size!==input.points.length||input.points.some(p=>!input.components.some(c=>c.id===p.componentId)))reject('Identificadores o componentes de clasificación inválidos');
  const config=(await pool.query('SELECT version,data FROM local_hpi.work_classification_configs WHERE active')).rows[0];if(!config)reject('Falta la configuración del clasificador',503);validateConfig(config.data);
  const hash=snapshotHash(input);let output;try{output=await calculateWorkClassification(input,config.data,client);}catch(error){await pool.query("INSERT INTO local_hpi.work_classification_runs(report_id,input,input_hash,config_version,engine,model_key,model_profile,status,results,error) VALUES($1,$2,$3,$4,$5,'unavailable','{}','error','[]',$6)",[input.reportId,input,hash,config.version,config.data.engine,(error as Error).message]);return reply.code((error as any).statusCode||503).send({error:(error as any).statusCode===409?'Cambió el perfil del modelo. Repite la clasificación.':'El clasificador local no está disponible. Conserva el borrador y reintenta.'});}
  const inserted=(await pool.query("INSERT INTO local_hpi.work_classification_runs(report_id,input,input_hash,config_version,engine,model_key,model_profile,status,results) VALUES($1,$2,$3,$4,$5,$6,$7,'ready',$8) ON CONFLICT DO NOTHING RETURNING *",[input.reportId,input,hash,config.version,config.data.engine,output.profile.key,output.profile,JSON.stringify(output.results)])).rows[0];
  const run=inserted||(await pool.query("SELECT * FROM local_hpi.work_classification_runs WHERE input_hash=$1 AND config_version=$2 AND engine=$3 AND model_key=$4 AND status='ready'",[hash,config.version,config.data.engine,output.profile.key])).rows[0];
  return {id:run.id,configVersion:run.config_version,engine:run.engine,modelKey:run.model_key,inputHash:run.input_hash,results:run.results};
 });
}
