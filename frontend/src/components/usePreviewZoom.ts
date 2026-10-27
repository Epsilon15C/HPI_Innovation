import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {previewPageWidth,wheelPreviewZoom} from '../../../shared/capture-viewport';

/** Wheel zoom stays in the reader; document geometry and export SVGs are unchanged. */
export function usePreviewZoom(value:string,onChange:(value:string)=>void){
 const [viewport,setViewport]=useState<HTMLDivElement|null>(null);
 const anchor=useRef<{paper:Element;x:number;y:number;clientX:number;clientY:number}|null>(null);
 useLayoutEffect(()=>{
  const point=anchor.current;anchor.current=null;
  if(!viewport||!point?.paper.isConnected)return;
  const rect=point.paper.getBoundingClientRect();
  viewport.scrollLeft+=rect.left+rect.width*point.x-point.clientX;
  viewport.scrollTop+=rect.top+rect.height*point.y-point.clientY;
 },[value,viewport]);
 useEffect(()=>{
  if(!viewport)return;
  const wheel=(event:WheelEvent)=>{
   if(!event.deltaY||event.target instanceof Element&&event.target.closest('button,input,select,textarea,details'))return;
   const paper=(event.target instanceof Element?event.target.closest('.original-report-paper'):null)||viewport.querySelector('.original-report-paper');
   if(!paper)return;
   event.preventDefault();
   const rect=paper.getBoundingClientRect(),current=Number.isFinite(Number(value))?Number(value):rect.width/previewPageWidth*100,next=wheelPreviewZoom(current,event.deltaY);
   if(next===current)return;
   anchor.current={paper,x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height,clientX:event.clientX,clientY:event.clientY};
   onChange(String(next));
  };
  viewport.addEventListener('wheel',wheel,{passive:false});
  return()=>viewport.removeEventListener('wheel',wheel);
 },[viewport,value,onChange]);
 return setViewport;
}
export function previewZoomOptions(value:string){return Array.from(new Set(['25','50','75','100','125','150','200',...(!['page','width'].includes(value)?[value]:[])])).sort((a,b)=>Number(a)-Number(b));}
