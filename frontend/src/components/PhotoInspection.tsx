import {useEffect,useMemo,useRef,useState,type PointerEvent} from 'react';
import type {PhotoItem} from '../types/hpi';
import {DialogFrame} from './DialogFrame';
import {photoDisplayRotation} from '../../../shared/photo-presentation';
import {PHOTO_INSPECTION_TOOLS,inspectionDimensions,type PhotoPixels,type PhotoRecipe,type PhotoToolId} from '../../../shared/photo-inspection';
import './photo-inspection.css';

type Result=PhotoPixels&{recipe:PhotoRecipe};
type Point={x:number;y:number};
export function PhotoInspection({photo,onClose}:{photo:PhotoItem;onClose:()=>void}){
 const original=useRef<HTMLCanvasElement>(null),enhanced=useRef<HTMLCanvasElement>(null),sequence=useRef(0),mounted=useRef(true),downloads=useRef(new Set<string>());
 const [source,setSource]=useState<PhotoPixels|null>(null),[result,setResult]=useState<Result|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(true);
 const [steps,setSteps]=useState<PhotoRecipe['steps']>([{tool:'contrast',amount:.8}]),[roi,setRoi]=useState<PhotoRecipe['roi']>(),[start,setStart]=useState<Point|null>(null),[zoom,setZoom]=useState(100);
 const rotation=photoDisplayRotation(photo);
 const recipe=useMemo<PhotoRecipe>(()=>({version:1,source:{id:photo.id,name:photo.nombre,rotation},...(roi?{roi}:{}),steps}),[photo.id,photo.nombre,rotation,roi,steps]);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;for(const url of downloads.current)URL.revokeObjectURL(url);downloads.current.clear();};},[]);
 useEffect(()=>{
  let cancelled=false;const image=new Image();image.decoding='async';setSource(null);setResult(null);setError('');setBusy(true);setRoi(undefined);setStart(null);if(original.current){original.current.width=0;original.current.height=0;}
  const fail=()=>{if(!cancelled){setError('No se pudo abrir esta fotografía.');setBusy(false);}};
  const timeout=window.setTimeout(fail,15000);
  image.onload=()=>{
   window.clearTimeout(timeout);if(cancelled)return;
   try{
    if(image.naturalWidth*image.naturalHeight>100_000_000)throw new Error('Imagen demasiado grande');
    const turned=rotation%180!==0,size=inspectionDimensions(turned?image.naturalHeight:image.naturalWidth,turned?image.naturalWidth:image.naturalHeight);
    const canvas=original.current;if(!canvas)return;canvas.width=size.width;canvas.height=size.height;
    const context=canvas.getContext('2d',{willReadFrequently:true});if(!context)throw new Error('Canvas no disponible');
    context.translate(size.width/2,size.height/2);context.rotate(rotation*Math.PI/180);
    context.drawImage(image,-(turned?size.height:size.width)/2,-(turned?size.width:size.height)/2,turned?size.height:size.width,turned?size.width:size.height);
    context.setTransform(1,0,0,1,0,0);const pixels=context.getImageData(0,0,size.width,size.height);setSource({...size,data:pixels.data});
   }catch{fail();}
  };
  image.onerror=fail;
  try{const url=new URL(photo.dataUrl,window.location.href);if(!['data:','blob:'].includes(url.protocol)&&url.origin!==window.location.origin)throw new Error('Fuente externa');image.src=url.href;}catch{window.clearTimeout(timeout);fail();}
  return()=>{cancelled=true;window.clearTimeout(timeout);image.onload=null;image.onerror=null;image.src='';};
 },[photo.dataUrl,rotation]);
 useEffect(()=>{
  const id=++sequence.current;let worker:Worker|undefined;
  setResult(null);if(!source)return;setBusy(true);setError('');
  const timer=window.setTimeout(()=>{
   try{
    worker=new Worker(new URL('../workers/photo-inspection.worker.ts',import.meta.url),{type:'module'});
    worker.onmessage=({data}:{data:{id:number;result?:Result;error?:string}})=>{
     if(sequence.current!==id||!mounted.current)return;
     if(data.id!==id)return;
     if(data.error||!data.result){setError(data.error||'No se pudo aplicar el realce.');setBusy(false);worker?.terminate();return;}
     const canvas=enhanced.current,output=data.result;
     if(canvas){canvas.width=output.width;canvas.height=output.height;canvas.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(output.data),output.width,output.height),0,0);}
     setResult(output);setBusy(false);worker?.terminate();
    };
    worker.onerror=()=>{if(sequence.current===id&&mounted.current){setError('No se pudo procesar la fotografía. Prueba restablecer.');setBusy(false);}worker?.terminate();};
    const copy=new Uint8ClampedArray(source.data);worker.postMessage({id,source:{width:source.width,height:source.height,data:copy},recipe},[copy.buffer]);
   }catch{if(sequence.current===id){setError('Este navegador no pudo abrir el procesador de fotografías.');setBusy(false);}}
  },120);
  return()=>{sequence.current++;window.clearTimeout(timer);worker?.terminate();};
 },[source,recipe]);
 function toggle(tool:PhotoToolId){setSteps(current=>current.some(step=>step.tool===tool)?current.filter(step=>step.tool!==tool):[...current,{tool,amount:PHOTO_INSPECTION_TOOLS.find(item=>item.id===tool)!.initial}]);}
 function point(event:PointerEvent<HTMLDivElement>):Point{const rect=event.currentTarget.getBoundingClientRect();return {x:Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height))};}
 function drag(event:PointerEvent<HTMLDivElement>){if(!start)return;const end=point(event),width=Math.abs(end.x-start.x),height=Math.abs(end.y-start.y);if(width>.005&&height>.005)setRoi({x:Math.min(start.x,end.x),y:Math.min(start.y,end.y),width,height});}
 function download(blob:Blob,extension:string){if(!mounted.current)return;const url=URL.createObjectURL(blob);downloads.current.add(url);const link=document.createElement('a');link.href=url;link.download=`${photo.nombre.replace(/\.[^.]+$/,'').replace(/[^\p{L}\p{N}_ -]/gu,'_')||'fotografia'}-realce.${extension}`;link.click();window.setTimeout(()=>{URL.revokeObjectURL(url);downloads.current.delete(url);},1000);}
 return <DialogFrame label="Comparar fotografía" onClose={onClose}><section className="photo-inspection">
  <header><strong>{photo.nombre}</strong><button type="button" onClick={onClose} aria-label="Cerrar comparación">Cerrar</button></header>
  <div className="photo-inspection-tools" aria-label="Herramientas de realce">{PHOTO_INSPECTION_TOOLS.map(tool=>{const active=steps.find(step=>step.tool===tool.id);return <div className="photo-inspection-tool" key={tool.id}><button type="button" aria-pressed={!!active} onClick={()=>toggle(tool.id)}>{tool.label}</button>{active&&<input aria-label={`Intensidad de ${tool.label.toLowerCase()}`} type="range" min={tool.min} max={tool.max} step="0.05" value={active.amount} onChange={event=>setSteps(current=>current.map(step=>step.tool===tool.id?{...step,amount:Number(event.target.value)}:step))}/>}</div>;})}
   <button type="button" onClick={()=>{setSteps([]);setRoi(undefined);setZoom(100);}}>Restablecer</button>
   <label>Zoom <select value={zoom} onChange={event=>setZoom(Number(event.target.value))}>{[100,150,200,300].map(value=><option key={value} value={value}>{value}%</option>)}</select></label>
  </div>
  <div className="photo-inspection-comparison">
   <figure><figcaption>Original <button type="button" disabled={!roi} onClick={()=>setRoi(undefined)}>Imagen completa</button></figcaption><div className="photo-inspection-scroll"><div className="photo-inspection-source" style={{width:`${zoom}%`}} onPointerDown={event=>{if(!source)return;event.currentTarget.setPointerCapture(event.pointerId);setStart(point(event));}} onPointerMove={drag} onPointerUp={event=>{drag(event);setStart(null);}} onPointerCancel={()=>setStart(null)}><canvas ref={original} aria-label="Fotografía original. Arrastra para seleccionar una zona."/>{roi&&<span className="photo-inspection-roi" style={{left:`${roi.x*100}%`,top:`${roi.y*100}%`,width:`${roi.width*100}%`,height:`${roi.height*100}%`}}/>}</div></div>
    <details><summary>Seleccionar zona</summary><div className="photo-inspection-coordinates">{(['x','y','width','height'] as const).map((key,index)=><label key={key}>{['Izquierda','Arriba','Ancho','Alto'][index]} %<input type="number" min={key==='width'||key==='height'?1:0} max="100" step="1" value={Math.round((roi||{x:0,y:0,width:1,height:1})[key]*100)} onChange={event=>{const current=roi||{x:0,y:0,width:1,height:1},next={...current,[key]:Number(event.target.value)/100};if(next.width>0&&next.height>0&&next.x>=0&&next.y>=0&&next.x+next.width<=1&&next.y+next.height<=1)setRoi(next);}}/></label>)}</div></details>
   </figure>
   <figure><figcaption>Realce {result&&<span>{result.width} × {result.height} px</span>}</figcaption><div className="photo-inspection-scroll"><canvas ref={enhanced} style={{width:`${zoom}%`,visibility:result?'visible':'hidden'}} aria-label="Resultado del realce local"/></div></figure>
  </div>
  <footer><span role="status">{error|| (busy?'Procesando…':'Arrastra sobre la original para enfocar una zona. Realce visual, sin diagnóstico.')}</span><div><button type="button" disabled={!result||busy} onClick={()=>enhanced.current?.toBlob(blob=>{if(blob)download(blob,'png');else setError('No se pudo descargar el PNG.');},'image/png')}>Descargar PNG</button><button type="button" disabled={!result||busy} onClick={()=>{if(result)download(new Blob([JSON.stringify({...result.recipe,analysis:{width:source?.width,height:source?.height},output:{width:result.width,height:result.height}},null,2)],{type:'application/json'}),'json');}}>Receta JSON</button></div></footer>
 </section></DialogFrame>;
}
