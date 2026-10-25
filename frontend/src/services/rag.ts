export type RagKind='comentario'|'recomendacion'|'conclusion'|'trabajo'|'hallazgo'|'referencia';
export const ragKinds:RagKind[]=['comentario','recomendacion','conclusion','trabajo','hallazgo','referencia'];
export type RagResult={id:string;kind:RagKind;text:string;component:string;sourceId:string;sourceVersion:string;sourceTitle:string;modelKey:string;citation:string;reference:Record<string,unknown>;score:number;enabled:boolean;reviewNote:string;contextId?:string};
export type RagSource={id:string;title:string;kind:string;validation_status:string;issue:string;enabled:boolean;revision:number;chunks:number;indexed:number;review_note:string;content_sha256:string};
export type RagJob={id:string;kind:string;status:string;stage:string;processed:number;total:number;reused:number;error:string;created_at:string;cancel_requested:boolean};
export class LocalConnectionError extends Error{}
export class RagRequestError extends Error{constructor(message:string,public status:number){super(message);}}
export async function ragRequest<T=any>(path:string,token='',body?:unknown,method?:string,signal?:AbortSignal):Promise<T>{
 let response:Response;
 try{response=await fetch('/api/local/rag/'+path,{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(20000)]):AbortSignal.timeout(20000),method:method||(body===undefined?'GET':'POST'),headers:{...(token?{authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'content-type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})});}catch(error){if(signal?.aborted)throw error;throw new LocalConnectionError((error as Error).name==='TimeoutError'?'La consulta tardó demasiado. Reintenta.':'No se pudo conectar con el servicio local. Reintenta.');}
 const data=await response.json().catch(()=>({error:'Respuesta no disponible'}));if(!response.ok)throw new RagRequestError(data.error||data.message||'No se pudo completar la operación',response.status);return data;
}
