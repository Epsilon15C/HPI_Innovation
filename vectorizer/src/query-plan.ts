export const queryPlanPolicy={policy:'token-query-v1' as const,maxTokens:512 as const,maxSegments:8 as const};
export type QueryPart={start:number;end:number;text:string;tokens:number};
function reject(message:string):never{throw Object.assign(Error(message),{statusCode:422});}
export async function planQuery(text:string,count:(text:string)=>Promise<number>):Promise<QueryPart[]>{
 if(typeof text!=='string'||!text.trim()||text.length>4202||/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/u.test(text))reject('La consulta completa no tiene un texto válido.');
 const boundaries=[0];let position=0;for(const point of text){position+=point.length;boundaries.push(position);}
 const parts:QueryPart[]=[];let startIndex=0;
 while(startIndex<boundaries.length-1){
  if(parts.length===queryPlanPolicy.maxSegments)reject('La consulta necesita más de ocho partes. Divide la observación antes de buscar.');
  const start=boundaries[startIndex],cache=new Map<number,number>();
  const size=async(endIndex:number)=>{if(!cache.has(endIndex)){const n=await count(text.slice(start,boundaries[endIndex]));if(!Number.isInteger(n)||n<1)reject('No se confirmó el tamaño de la consulta.');cache.set(endIndex,n);}return cache.get(endIndex)!;};
  let endIndex=boundaries.length-1;
  if(await size(endIndex)>queryPlanPolicy.maxTokens){
   let low=startIndex+1,high=endIndex,best=startIndex;
   while(low<=high){const mid=Math.floor((low+high)/2);if(await size(mid)<=queryPlanPolicy.maxTokens){best=mid;low=mid+1;}else high=mid-1;}
   if(best===startIndex)reject('No se pudo dividir un símbolo de la consulta dentro del límite.');endIndex=best;
   const floor=startIndex+Math.floor((best-startIndex)*0.7);
   for(let i=best;i>floor;i--)if(/\s/u.test(text.slice(boundaries[i-1],boundaries[i]))&&await size(i)<=queryPlanPolicy.maxTokens){endIndex=i;break;}
  }
  const tokens=await size(endIndex);if(tokens>queryPlanPolicy.maxTokens)reject('La parte de consulta supera el límite de tokens.');
  const end=boundaries[endIndex];parts.push({start,end,text:text.slice(start,end),tokens});startIndex=endIndex;
 }
 return parts;
}
export async function encodeQuery(text:string,count:(text:string)=>Promise<number>,infer:(text:string)=>Promise<number[]>){
 const parts=await planQuery(text,count),segments=[];
 // All token checks finish before the first encoder call.
 for(const part of parts)segments.push({...part,vector:await infer(part.text)});
 return segments;
}
