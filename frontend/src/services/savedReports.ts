import type {Evaluation} from '../types/hpi';
import {prepareReportPhotos} from '../utils/photoOrientation';
export type SavedReportRow={id:string;documentCode:string;revision:number;savedAt:string;sha256:string;editingStatus:'borrador'|'finalizado';ev:string;ot:string;cliente:string;nombreOt:string;descripcion:string};
export type SaveReceipt={id:string;documentCode:string;revision:number;savedAt:string;sha256:string;editingStatus:'borrador'|'finalizado'};
const base='/api/local/saved-evaluations';
async function responseJson(response:Response){const body=await response.json();if(!response.ok)throw new Error(body.error||'No se pudo completar la operación');return body;}
export async function listSavedReports():Promise<SavedReportRow[]>{return responseJson(await fetch(base,{signal:AbortSignal.timeout(10000)}));}
export async function readSavedReport(id:string):Promise<Evaluation>{const row=await responseJson(await fetch(base+'/'+encodeURIComponent(id),{signal:AbortSignal.timeout(20000)}));return prepareReportPhotos({...row.content,documentCode:row.documentCode,savedRevision:row.revision,savedAt:row.savedAt,savedEditingStatus:row.editingStatus});}
export async function changeSavedReportState(item:{id:string;revision:number},state:'borrador'|'finalizado'):Promise<SaveReceipt>{return responseJson(await fetch(base+'/'+encodeURIComponent(item.id)+(state==='finalizado'?'/finalize':'/reopen'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expectedRevision:item.revision}),signal:AbortSignal.timeout(20000)}));}
export async function saveReport(report:Evaluation):Promise<SaveReceipt>{
 const content=JSON.parse(JSON.stringify(report));delete content.savedRevision;delete content.savedAt;delete content.savedEditingStatus;delete content.documentCode;delete content.componentes;
 const photos=[content.recepcionFoto,...content.componentesEvaluados.flatMap((component:any)=>component.fotos),...(content.galeriaFotos||[])].filter(Boolean);
 for(const photo of photos){if(photo.dataUrl.startsWith('data:image/'))continue;const url=new URL(photo.dataUrl,location.origin);if(url.origin!==location.origin||!url.pathname.startsWith('/api/local/'))throw new Error('La fotografía debe pertenecer al informe local');const response=await fetch(url);if(!response.ok)throw new Error('No se pudo guardar una fotografía');const blob=await response.blob();photo.dataUrl=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('No se pudo leer una fotografía'));reader.readAsDataURL(blob);});}
 return responseJson(await fetch(base+'/'+encodeURIComponent(report.id),{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({expectedRevision:report.savedRevision||0,content}),signal:AbortSignal.timeout(30000)}));
}
