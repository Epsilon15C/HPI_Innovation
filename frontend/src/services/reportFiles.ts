import type {Evaluation} from '../types/hpi';
export interface ReportFile {id:string;code:string;reportId:string;revision:number;format:'docx'|'pdf';filename:string;sha256:string;size:number;createdAt:string}
export const reportFileUrl=(id:string)=>'/api/local/files/'+encodeURIComponent(id);
export async function listReportFiles(id:string):Promise<ReportFile[]>{const response=await fetch('/api/local/saved-evaluations/'+encodeURIComponent(id)+'/files');const data=await response.json();if(!response.ok)throw new Error(data.error||'No se pudieron cargar los archivos');return data;}
export async function prepareReportDownload(report:Evaluation,blob:Blob,format:'docx'|'pdf'){
 if(blob.size>30*1024*1024)throw new Error('El archivo supera 30 MiB. Reduce el peso de las fotografías antes de archivarlo.');
 if(report.savedAt&&report.savedRevision){
  const base64=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.onerror=()=>reject(new Error('No se pudo preparar el archivo'));reader.readAsDataURL(blob);});
  const response=await fetch('/api/local/saved-evaluations/'+encodeURIComponent(report.id)+'/files',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({expectedRevision:report.savedRevision,format,base64}),signal:AbortSignal.timeout(120000)});
  const file=await response.json() as ReportFile&{error?:string};if(!response.ok)throw new Error(file.error||'No se confirmó el archivo. Puedes reintentar.');
  return {url:reportFileUrl(file.id),name:file.filename,code:file.code,archived:true};
 }
 const slug=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,40)||'pendiente';
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer()))).map(value=>value.toString(16).padStart(2,'0')).join('');
 return {url:URL.createObjectURL(blob),name:`HPI_${report.documentCode||'BOR-'+slug(report.id)}_OT-${slug(report.ot)}_${slug(report.ev)}_SIN-GUARDAR_${hash.slice(0,12)}.${format}`,code:'',archived:false};
}
export function triggerReportDownload(url:string,name:string){const link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();}
