import {useLayoutEffect,useEffect,useRef,type RefObject} from 'react';
import {useReducedMotion} from './useReportMotion';
export function useChapterTransition(ref:RefObject<HTMLElement|null>,key:string,direction:number,instant:boolean){
 const reduced=useReducedMotion(),running=useRef<Animation|null>(null),previous=useRef(key);
 useLayoutEffect(()=>{const node=ref.current,changed=previous.current!==key;previous.current=key;if(!node)return;const bounds=node.getBoundingClientRect();if(!changed||instant||reduced||document.hidden||bounds.bottom<0||bounds.top>innerHeight){running.current?.cancel();running.current=null;return;}
  const interrupted=running.current?.playState==='running',style=interrupted?getComputedStyle(node):null,from={opacity:style?.opacity||'.65',transform:style?.transform&&style.transform!=='none'?style.transform:`translateX(${direction<0?-8:8}px)`};running.current?.cancel();running.current=node.animate([from,{opacity:1,transform:'translateX(0)'}],{duration:220,easing:'cubic-bezier(.23,1,.32,1)'});
 },[ref,key,direction,instant,reduced]);
 useEffect(()=>{const stop=()=>{if(document.hidden)running.current?.finish();},query=window.matchMedia('(prefers-reduced-motion: reduce)'),change=()=>{if(query.matches)running.current?.finish();};document.addEventListener('visibilitychange',stop);query.addEventListener('change',change);return()=>{running.current?.cancel();document.removeEventListener('visibilitychange',stop);query.removeEventListener('change',change);};},[]);
}
