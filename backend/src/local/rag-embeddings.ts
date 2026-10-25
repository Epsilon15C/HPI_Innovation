export type EmbeddingProfile={key:string;model:string;revision:string;dimensions:number;dtype:string;pooling:string;normalize:boolean;runtime:string;prefixes:string};
import type {QueryEncoding} from './rag-query.js';
export interface EmbeddingClient{status():Promise<{ready:boolean;error?:string;profile:EmbeddingProfile}>;embed(texts:string[],mode:'query'|'passage'):Promise<{profile:EmbeddingProfile;vectors:number[][]}>;embedQuery?(text:string):Promise<QueryEncoding>}
export function validateVector(vector:number[],dimensions:number){if(!Array.isArray(vector)||vector.length!==dimensions||vector.some(x=>!Number.isFinite(x))||Math.abs(Math.hypot(...vector)-1)>0.02)throw Error('Embedding inválido: dimensiones, finitud o norma');}
export class LocalEmbeddings implements EmbeddingClient{
 constructor(private url=process.env.RAG_EMBEDDING_URL||'http://vectorizer:3001'){}
 async status(){const response=await fetch(this.url+'/health',{signal:AbortSignal.timeout(5000)});if(!response.ok)throw Error('Vectorizador local no disponible');return response.json() as Promise<{ready:boolean;error?:string;profile:EmbeddingProfile}>;}
 async embedQuery(text:string):Promise<QueryEncoding>{
  let response:Response|undefined;for(let attempt=0;attempt<4;attempt++){response=await fetch(this.url+'/embed-query',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text}),signal:AbortSignal.timeout(60000)});if(response.status!==429)break;await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));}
  if(!response?.ok){const data=await response?.json().catch(()=>null) as {error?:unknown}|null|undefined;throw Object.assign(Error(response?.status===422&&typeof data?.error==='string'?data.error:'No se confirmó la consulta completa del vectorizador local. Revisa el servicio y reintenta.'),{statusCode:response?.status===422?422:503});}
  return response.json() as Promise<QueryEncoding>;
 }
 async embed(texts:string[],mode:'query'|'passage'){
  let response:Response|undefined;
  for(let attempt=0;attempt<4;attempt++){response=await fetch(this.url+'/embed',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texts,mode}),signal:AbortSignal.timeout(60000)});if(response.status!==429)break;await new Promise(resolve=>setTimeout(resolve,500*(attempt+1)));}
  if(!response?.ok)throw Error('No se confirmó la vectorización local ('+(response?.status||'sin conexión')+'). Revisa el modelo y reintenta.');
  const result=await response.json() as {profile:EmbeddingProfile;vectors:number[][]};
  if(result.profile?.dimensions!==384||result.vectors?.length!==texts.length)throw Error('Perfil vectorial inesperado');result.vectors.forEach(v=>validateVector(v,result.profile.dimensions));return result;
 }
}
