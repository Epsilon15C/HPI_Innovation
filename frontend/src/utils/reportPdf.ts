import type {Evaluation} from '../types/hpi';

async function dataUrl(blob:Blob):Promise<string>{return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('No se pudo leer una imagen'));reader.readAsDataURL(blob);});}
export async function createPreviewPdf(elements:SVGSVGElement[],report:Evaluation,onProgress:(value:string)=>void,signal:AbortSignal){
 const {PDFDocument}=await import('pdf-lib'),pdf=await PDFDocument.create(),assets=new Map<string,string>();
 pdf.setTitle(`Informe ${report.documentCode || report.ot || "HPI"} · OT ${report.ot}`);pdf.setAuthor('HPI Manufacturing');pdf.setSubject('Borrador técnico; la descarga no constituye aprobación.');
 for(const [index,element] of elements.entries()){
   signal.throwIfAborted();onProgress(`Preparando PDF ${index+1}/${elements.length}…`);
   const copy=element.cloneNode(true) as SVGSVGElement;copy.setAttribute('width','1785');copy.setAttribute('height','2526');copy.setAttribute('style','font-family:Arial,sans-serif;fill:#000;background:white');
   for(const image of Array.from(copy.querySelectorAll('image'))){const href=image.getAttribute('href')||'';if(href.startsWith('data:image/'))continue;const url=new URL(href,location.origin);if(url.origin!==location.origin||!url.pathname.startsWith('/api/local/'))throw new Error('La imagen no pertenece al informe local');let encoded=assets.get(href);if(!encoded){const response=await fetch(url,{signal});if(!response.ok)throw new Error('No se pudo cargar una imagen del formato');encoded=await dataUrl(await response.blob());assets.set(href,encoded);}image.setAttribute('href',encoded);}
   const url=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)],{type:'image/svg+xml'}));
   try{const image=await new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('No se pudo preparar la página '+(index+1)));img.src=url;});signal.throwIfAborted();const canvas=document.createElement('canvas');canvas.width=1785;canvas.height=2526;const context=canvas.getContext('2d');if(!context)throw new Error('No se pudo preparar el PDF');context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);const jpg=await pdf.embedJpg(canvas.toDataURL('image/jpeg',.95));pdf.addPage([594.96,842.04]).drawImage(jpg,{x:0,y:0,width:594.96,height:842.04});canvas.width=1;canvas.height=1;}finally{URL.revokeObjectURL(url);}
 }
 return pdf.save();
}
export function downloadBlob(blob:Blob,name:string){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();return url;}
