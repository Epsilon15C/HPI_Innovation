import {useEffect,useLayoutEffect,useRef,type RefObject} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {chapterFrame,chapterPosition,chapterTotalDuration,type ChapterMotion} from '../../../shared/immersive-report-motion';
type Flight={from:number[];spread:number[];to:number[];fromAlpha:number;toAlpha:number;started:number;assembly:boolean};
export function useChapterPartMotion({chapter,group,target,spread,opacity,index,count,active,reduced,skip,revision}:{chapter?:ChapterMotion;group:RefObject<THREE.Group|null>;target:THREE.Vector3;spread:THREE.Vector3;opacity:number;index:number;count:number;active:boolean;reduced:boolean;skip:number;revision:string}){
 const {invalidate}=useThree(),alpha=useRef(opacity),flight=useRef<Flight|null>(null),materials=useRef<THREE.Material[]>([]),skipSeen=useRef(skip);
 const apply=(value:number)=>{alpha.current=value;const node=group.current;if(!node)return;node.visible=value>.001;for(const material of materials.current){if(!material.transparent){material.transparent=true;material.needsUpdate=true;}material.opacity=value;material.depthWrite=value>.995;}};
 useLayoutEffect(()=>{if(!chapter||!group.current)return;const found=new Set<THREE.Material>();group.current.traverse(node=>{const material=(node as THREE.Mesh).material;if(material)for(const value of Array.isArray(material)?material:[material])found.add(value);});materials.current=[...found];apply(alpha.current);},[chapter?.id,revision,opacity,group]);
 useLayoutEffect(()=>{if(!chapter||!group.current)return;const snap=skipSeen.current!==skip;skipSeen.current=skip;flight.current={from:group.current.position.toArray(),spread:spread.toArray(),to:target.toArray(),fromAlpha:alpha.current,toAlpha:opacity,started:performance.now(),assembly:chapter.assembly};
  if(reduced||!active||document.hidden||snap){group.current.position.copy(target);group.current.updateMatrixWorld(true);apply(opacity);flight.current=null;}invalidate();
 },[chapter?.id,chapter?.assembly,target.x,target.y,target.z,spread.x,spread.y,spread.z,opacity,reduced,active,skip]);
 useFrame(()=>{if(!chapter||!flight.current||!group.current)return;const value=flight.current,frame=chapterFrame(performance.now()-value.started,index,count,value.assembly,reduced||!active||document.hidden);group.current.position.fromArray(chapterPosition(value.from,value.spread,value.to,frame,value.assembly));apply(value.fromAlpha+(value.toAlpha-value.fromAlpha)*frame.alpha);group.current.updateMatrixWorld(true);if(frame.complete){group.current.position.copy(target);apply(value.toAlpha);flight.current=null;}else invalidate();},-3);
}
export function ChapterPlayback({chapter,active,reduced,skip,onPlaying}:{chapter?:ChapterMotion;active:boolean;reduced:boolean;skip:number;onPlaying:(value:boolean)=>void}){
 const {invalidate}=useThree(),run=useRef<number|null>(null),seen=useRef(''),skipSeen=useRef(skip);
 useEffect(()=>{const key=chapter?.id||'',newChapter=key!==seen.current;seen.current=key;if(!chapter?.assembly||reduced||!active||document.hidden){run.current=null;onPlaying(false);return;}if(newChapter){run.current=performance.now();onPlaying(true);invalidate();}},[chapter?.id,chapter?.assembly,reduced,active,onPlaying,invalidate]);
 useEffect(()=>{if(skipSeen.current!==skip){skipSeen.current=skip;run.current=null;onPlaying(false);}},[skip,onPlaying]);
 useFrame(()=>{if(run.current===null)return;if(reduced||!active||document.hidden||performance.now()-run.current>=chapterTotalDuration(true)){run.current=null;onPlaying(false);}else invalidate();});return null;
}
