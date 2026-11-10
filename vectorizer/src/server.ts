import {createServer} from 'node:http';
import {createHash} from 'node:crypto';
import {env,pipeline} from '@huggingface/transformers';
import {encodeQuery,queryPlanPolicy} from './query-plan.js';

env.cacheDir=process.env.MODEL_CACHE||'/models';
const profile={model:'Xenova/multilingual-e5-small',revision:'761b726dd34fb83930e26aab4e9ac3899aa1fa78',dimensions:384,dtype:'q8',pooling:'mean',normalize:true,runtime:'transformers.js-4.3.1',prefixes:'query/passage'};
const key=createHash('sha256').update(JSON.stringify(profile)).digest('hex');
let extractor:any=null,error='',working=false;
createServer(async(req,res)=>{
 const send=(status:number,data:unknown)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data));};
 if(req.url==='/health'&&req.method==='GET')return send(200,{ready:!!extractor,error,profile:{...profile,key},queryPlanning:queryPlanPolicy});
 if(!['/embed','/embed-query'].includes(req.url||'')||req.method!=='POST')return send(404,{error:'Ruta no encontrada'});
 if(!extractor)return send(503,{error:'El modelo local aún no está disponible'});
 if(working)return send(429,{error:'Vectorizador ocupado; reintentar'});
 working=true;
 try{
  const parts:Buffer[]=[];let size=0;for await(const part of req){size+=part.length;if(size>32000){send(413,{error:'Texto demasiado grande'});req.destroy();return;}parts.push(part);}
  const input=JSON.parse(Buffer.concat(parts).toString());
  const infer=async(text:string)=>{const output=await extractor(text,{pooling:'mean',normalize:true});const vector=Array.from(output.data as Float32Array);if(vector.length!==384||vector.some(x=>!Number.isFinite(x)))throw Error('Salida vectorial inválida');return vector;};
  if(req.url==='/embed-query'){
   if(!input||typeof input!=='object'||Object.keys(input).some(k=>k!=='text')||typeof input.text!=='string')return send(400,{error:'Envía sólo el texto de la consulta.'});
   const segments=await encodeQuery(input.text,async text=>(await extractor.tokenizer('query: '+text,{truncation:false})).input_ids.size,text=>infer('query: '+text));
   return send(200,{profile:{...profile,key},plan:{...queryPlanPolicy,tokenizer:profile.model+'@'+profile.revision},segments});
  }
  if(!['query','passage'].includes(input.mode)||!Array.isArray(input.texts)||!input.texts.length||input.texts.length>8||input.texts.some((t:unknown)=>typeof t!=='string'||!t.trim()||t.length>2000))return send(400,{error:'Entrada de embeddings inválida'});
  const vectors=[],prefixed=[];
  for(const text of input.texts){
   const value=`${input.mode}: ${text}`,tokens=await extractor.tokenizer(value,{truncation:false});
   if(tokens.input_ids.size>512)return send(422,{error:'El fragmento supera 512 tokens; vuelve a segmentarlo'});
   prefixed.push(value);
  }
  for(const value of prefixed)vectors.push(await infer(value));
  return send(200,{profile:{...profile,key},vectors});
 }catch(e){const failure=e as {statusCode?:number;message?:string};send(failure.statusCode===422?422:e instanceof SyntaxError?400:500,{error:failure.statusCode===422?failure.message:'No se confirmó el embedding local'});}finally{working=false;}
}).listen(3001,'0.0.0.0');
try{
 extractor=await pipeline('feature-extraction',profile.model,{revision:profile.revision,dtype:'q8',device:'cpu',session_options:{intraOpNumThreads:2,interOpNumThreads:1}});
 env.allowRemoteModels=false;console.log('Modelo local listo',key);
}catch(e){error=(e as Error).message.slice(0,400);console.error('No se pudo cargar el modelo local',error);}
