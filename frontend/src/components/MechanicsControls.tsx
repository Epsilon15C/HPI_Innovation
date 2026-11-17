import {useCallback,useRef,useState,type RefObject} from 'react';
import {useReducedMotion} from './useReportMotion';
import type {AssemblyVector} from '../../../shared/cylinder-viewer';
import type {InspectionPlayback} from '../../../shared/inspection-mechanics';
import './photo-focus.css';
export type SceneStudy={playback:RefObject<InspectionPlayback>;revision:number;onProgress:(value:number)=>void;onStop:()=>void};
export function useInspectionMechanics(){
 const playback=useRef<InspectionPlayback>({active:false,playing:false,progress:0,direction:1}),range=useRef<HTMLInputElement>(null),output=useRef<HTMLOutputElement>(null),[enabled,setEnabled]=useState(false),[playing,setPlaying]=useState(false),[moveParts,setMoveParts]=useState(false),[revision,setRevision]=useState(0),[offsets,setOffsets]=useState<Record<string,AssemblyVector>>({});
 const onProgress=useCallback((value:number)=>{if(range.current)range.current.value=String(value);if(output.current)output.current.textContent=Math.round(value)+' %';},[]);
 const stop=useCallback(()=>{playback.current.playing=false;setPlaying(false);},[]);
 function scrub(value:number){stop();playback.current.progress=Math.max(0,Math.min(100,value));onProgress(playback.current.progress);setRevision(n=>n+1);}
 function toggleStudy(){const next=!enabled;stop();setEnabled(next);setMoveParts(false);playback.current.active=next;playback.current.progress=0;playback.current.direction=1;onProgress(0);setRevision(n=>n+1);return next;}
 function toggleMove(){stop();setEnabled(false);playback.current.active=false;playback.current.progress=0;onProgress(0);setMoveParts(v=>!v);setRevision(n=>n+1);}
 function togglePlay(){if(playing){stop();setRevision(n=>n+1);return;}playback.current.direction=playback.current.progress>=100?-1:1;playback.current.playing=true;setPlaying(true);setRevision(n=>n+1);}
 function deactivate(){stop();setEnabled(false);setMoveParts(false);playback.current.active=false;playback.current.progress=0;onProgress(0);setOffsets({});setRevision(n=>n+1);}
 function reset(){stop();setOffsets({});playback.current.progress=0;playback.current.direction=1;onProgress(0);setRevision(n=>n+1);}
 function restore(offset:Record<string,AssemblyVector>,stroke={enabled:false,position:0}){stop();setOffsets(offset);setMoveParts(false);setEnabled(stroke.enabled);playback.current.active=stroke.enabled;playback.current.progress=stroke.position;playback.current.direction=1;onProgress(stroke.position);setRevision(n=>n+1);}
 const setOffset=useCallback((id:string,value:AssemblyVector)=>setOffsets(previous=>({...previous,[id]:[...value] as AssemblyVector})),[]);
 return {enabled,playing,moveParts,revision,offsets,range,output,playback,onProgress,stop,scrub,toggleStudy,toggleMove,togglePlay,reset,deactivate,restore,setOffset};
}
export function MechanicsControls({controller,interior,onCut,onStudy,onReset}:{controller:ReturnType<typeof useInspectionMechanics>;interior:boolean;onCut:(keyboard?:boolean)=>void;onStudy:(keyboard?:boolean)=>void;onReset:(keyboard?:boolean)=>void}){
 const reduced=useReducedMotion();
 return <div role="region" className="mechanics-controls" aria-label="Exploración mecánica"><div className="mechanics-actions"><button type="button" aria-pressed={interior} onClick={e=>onCut(e.detail===0)}>Corte interior</button><button type="button" aria-pressed={controller.moveParts} onClick={controller.toggleMove}>Mover piezas</button><button type="button" aria-pressed={controller.enabled} onClick={e=>onStudy(e.detail===0)}>Ver recorrido</button><button type="button" onClick={e=>onReset(e.detail===0)}>Restablecer posiciones</button></div>{controller.enabled&&<div className="mechanics-playback"><button type="button" disabled={reduced} onClick={controller.togglePlay}>{reduced?'Movimiento reducido':controller.playing?'Pausar recorrido':'Reproducir recorrido'}</button><label>Posición<input ref={controller.range} type="range" min="0" max="100" step="1" aria-label="Posición del recorrido" defaultValue={controller.playback.current.progress} disabled={controller.playing} onChange={e=>controller.scrub(Number(e.target.value))}/></label><output ref={controller.output}>{Math.round(controller.playback.current.progress)} %</output></div>}{(controller.enabled||controller.moveParts)&&<p>{controller.moveParts?'Arrastra una pieza; gira desde el fondo. ':''}Movimiento ilustrativo; no determina la causa del daño.</p>}</div>;
}
