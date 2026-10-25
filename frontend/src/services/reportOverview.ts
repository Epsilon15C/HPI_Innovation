import type {ReportOverview,OverviewReason} from '../../../backend/src/local/report-overview';
export async function fetchReportOverview(input:{query:string;reason:OverviewReason|'';page:number;signal:AbortSignal},fetcher:typeof fetch=globalThis.fetch):Promise<ReportOverview>{
 const params=new URLSearchParams();if(input.query.trim())params.set('q',input.query.trim());if(input.reason)params.set('reason',input.reason);params.set('page',String(input.page));
 const unavailable=()=>new Error('No se pudo consultar el resumen. Inténtalo de nuevo.');
 let response:Response;try{response=await fetcher('/api/local/overview?'+params,{signal:input.signal,cache:'no-store'});}catch(error){if((error as Error).name==='TimeoutError')throw Error('La consulta tardó demasiado. Inténtalo de nuevo.');throw unavailable();}
 if(response.status===401)throw Object.assign(new Error('La sesión venció. Vuelve a ingresar.'),{status:401});
 if(response.status===400)throw Error('Revisa la búsqueda y el filtro antes de reintentar.');
 if(!response.ok)throw unavailable();
 let result:any;try{result=await response.json();}catch{throw unavailable();}
 const keys=['reports','drafts','finalized','components','photos','points','pendingComponents','withoutComponents'];
 if(!result||!Number.isFinite(Date.parse(result.asOf))||!result.counts||!keys.every(key=>Number.isSafeInteger(result.counts[key])&&result.counts[key]>=0)||!Array.isArray(result.recent)||!Array.isArray(result.pending)||!Number.isSafeInteger(result.pendingPage)||result.pendingPage<1||!Number.isSafeInteger(result.pendingPages)||result.pendingPages<result.pendingPage)throw unavailable();
 return result;
}
