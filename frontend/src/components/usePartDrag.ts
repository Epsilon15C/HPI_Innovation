import {useEffect,useRef,type RefObject} from 'react';
import {useThree,type ThreeEvent} from '@react-three/fiber';
import * as THREE from 'three';
import {dragVisualOffset} from '../../../shared/inspection-mechanics';
import type {AssemblyVector} from '../../../shared/cylinder-viewer';
type Session={pointerId:number;plane:THREE.Plane;start:THREE.Vector3;position:THREE.Vector3;offset:AssemblyVector;value:AssemblyVector;target:{releasePointerCapture:(id:number)=>void}};
export function usePartDrag({id,group,enabled,offset,onSelect,onCommit,onDragging}:{id:string;group:RefObject<THREE.Group|null>;enabled:boolean;offset?:AssemblyVector;onSelect:(id:string)=>void;onCommit?:(id:string,value:AssemblyVector)=>void;onDragging?:(value:boolean)=>void}){
 const {camera,invalidate}=useThree(),session=useRef<Session|null>(null),active=useRef(false),commit=useRef(onCommit),notify=useRef(onDragging);commit.current=onCommit;notify.current=onDragging;
 function finish(){const current=session.current;if(!current)return;session.current=null;active.current=false;try{current.target.releasePointerCapture(current.pointerId);}catch{/* Pointer may already have been released. */}commit.current?.(id,current.value);notify.current?.(false);invalidate();}
 useEffect(()=>{if(!enabled)finish();},[enabled]);
 useEffect(()=>()=>{const current=session.current;if(current){try{current.target.releasePointerCapture(current.pointerId);}catch{}session.current=null;active.current=false;notify.current?.(false);}},[]);
 const handlers={
  onPointerDown(event:ThreeEvent<PointerEvent>){if(!enabled||event.button!==0||!group.current)return;const capture=event.target as (EventTarget&{setPointerCapture:(id:number)=>void;releasePointerCapture:(id:number)=>void})|null;if(!capture||typeof capture.setPointerCapture!=='function')return;event.stopPropagation();const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()),event.point),start=event.ray.intersectPlane(plane,new THREE.Vector3());if(!start)return;const initial:AssemblyVector=offset?[...offset]:[0,0,0];capture.setPointerCapture(event.pointerId);session.current={pointerId:event.pointerId,plane,start:start.clone(),position:group.current.position.clone(),offset:initial,value:initial,target:capture};active.current=true;notify.current?.(true);onSelect(id);invalidate();},
  onPointerMove(event:ThreeEvent<PointerEvent>){const current=session.current;if(!current||current.pointerId!==event.pointerId||!group.current)return;event.stopPropagation();const point=event.ray.intersectPlane(current.plane,new THREE.Vector3());if(!point)return;const delta=point.sub(current.start);current.value=dragVisualOffset(current.offset,delta.toArray() as AssemblyVector);group.current.position.copy(current.position).add(new THREE.Vector3(...current.value).sub(new THREE.Vector3(...current.offset)));group.current.updateMatrixWorld(true);invalidate();},
  onPointerUp(event:ThreeEvent<PointerEvent>){if(!session.current||session.current.pointerId!==event.pointerId)return;event.stopPropagation();finish();},
  onPointerCancel(){finish();},
 };
 return {active,handlers};
}
