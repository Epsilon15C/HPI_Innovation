import {useEffect,useMemo,useRef,useState} from 'react';
import {Canvas,useThree,type ThreeEvent} from '@react-three/fiber';
import {Html,OrbitControls} from '@react-three/drei';
import * as THREE from 'three';
import {cylinderPieces,assemblyPlacement,type AssemblyPart,type AssemblyPoint,type AssemblyVector} from '../../../shared/cylinder-viewer';
import {GraphicsBoundary,WatchContext} from './CylinderScene';

type Props={parts:AssemblyPart[];points:AssemblyPoint[];visible:string[];selected:string;selectedPoint:string;separation:number;interior:boolean;reset:number;placing:boolean;onSelect:(id:string)=>void;onPoint:(id:string)=>void;onSurface:(id:string,position:AssemblyVector)=>void;onError:(message:string)=>void};
function Controls({root,reset,signature}:{root:React.RefObject<THREE.Group|null>;reset:number;signature:string}){
 const controls=useRef<any>(null),{camera,size,invalidate}=useThree();
 useEffect(()=>{
  if(!root.current)return;root.current.updateWorldMatrix(true,true);
  const box=new THREE.Box3().setFromObject(root.current);if(box.isEmpty())return;
  const center=box.getCenter(new THREE.Vector3()),direction=new THREE.Vector3(9,6,12).normalize(),right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize(),up=new THREE.Vector3().crossVectors(direction,right),tan=Math.tan(40*Math.PI/360),aspect=size.width/size.height;
  let distance=3;
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const relative=new THREE.Vector3(x,y,z).sub(center);distance=Math.max(distance,relative.dot(direction)+Math.max(Math.abs(relative.dot(right))/(tan*aspect),Math.abs(relative.dot(up))/tan));}
  camera.position.copy(center).addScaledVector(direction,distance*1.15);camera.lookAt(center);controls.current?.target.copy(center);controls.current?.update();invalidate();
 },[reset,signature,size.width,size.height,camera,invalidate,root]);
 return <OrbitControls ref={controls} makeDefault minDistance={1} maxDistance={100} enableDamping/>;
}
function Part({part,index,settings}:{part:AssemblyPart;index:number;settings:Props}){
 const group=useRef<THREE.Group>(null),selected=settings.selected===part.id;
 const definition=part.family==='intermedio'?{color:'#769482',profile:[{radius:.78,axial:-1.7},{radius:.78,axial:1.7},{radius:.5,axial:1.7},{radius:.5,axial:-1.7},{radius:.78,axial:-1.7}]}:cylinderPieces[part.family];
 const profile=useMemo(()=>definition.profile.map(point=>new THREE.Vector2(point.radius,point.axial)),[part.family]);
 const theta=settings.interior&&(part.family==='camisa'||part.family==='intermedio')?Math.PI:Math.PI*2;
 const pick=(event:ThreeEvent<MouseEvent>)=>{event.stopPropagation();if(event.delta>4)return;settings.onSelect(part.id);if(group.current)settings.onSurface(part.id,group.current.worldToLocal(event.point.clone()).toArray() as AssemblyVector);};
 return <group ref={group} position={assemblyPlacement(part,index,settings.separation)} rotation={[0,0,-Math.PI/2]}>
  <mesh onClick={pick}><latheGeometry args={[profile,64,0,theta]}/><meshStandardMaterial color={definition.color} metalness={part.family==='vastago'?.65:.35} roughness={.4} side={THREE.DoubleSide} emissive={selected?'#135e66':'#000000'} emissiveIntensity={.25}/></mesh>
  {settings.points.filter(point=>point.partId===part.id).map((point)=><Html key={point.id} position={point.position} center zIndexRange={[8,0]}><button type="button" data-point-id={point.id} className={'assembly-pin'+(settings.selectedPoint===point.id?' selected':'')} aria-label={'Abrir punto '+(settings.points.indexOf(point)+1)+' de '+part.label} onPointerDown={event=>event.stopPropagation()} onClick={event=>{event.stopPropagation();settings.onPoint(point.id);}}>{point.id==='draft'?'+':settings.points.indexOf(point)+1}</button></Html>)}
 </group>;
}
export default function AssemblyScene(props:Props){
 const root=useRef<THREE.Group>(null),[ready,setReady]=useState(false);
 const signature=props.visible.join('|')+':'+props.parts.map(part=>part.offset.join(',')).join('|');
 return <GraphicsBoundary onError={props.onError}><Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[9,6,12],fov:40,near:.1,far:300}} onCreated={()=>setReady(true)} fallback={<div>Vista 3D no disponible. Las fotos siguen disponibles.</div>}>
  <color attach="background" args={['#edf4f5']}/><ambientLight intensity={1.8}/><directionalLight position={[5,8,10]} intensity={3}/><directionalLight position={[-8,1,-5]} intensity={1.6}/>
  <group ref={root}>{ready&&props.parts.map((part,index)=>props.visible.includes(part.id)?<Part key={part.id} part={part} index={index} settings={props}/>:null)}</group>
  {ready&&<Controls root={root} reset={props.reset} signature={signature}/>}<WatchContext onError={props.onError}/>
 </Canvas></GraphicsBoundary>;
}
