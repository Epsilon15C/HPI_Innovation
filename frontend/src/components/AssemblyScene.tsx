import {useEffect,useMemo,useRef,useState} from 'react';
import {Canvas,useThree,type ThreeEvent} from '@react-three/fiber';
import {OrbitControls,Edges} from '@react-three/drei';
import * as THREE from 'three';
import {cylinderPieces,assemblyPlacement,workAssessmentColors,type WorkAssessmentStatus,type AssemblyReference,type AssemblyPart,type AssemblyPoint,type AssemblyVector} from '../../../shared/cylinder-viewer';
import {AssemblyAnnotations} from './AssemblyAnnotations';
import {GraphicsBoundary,WatchContext} from './CylinderScene';

type Props={presentation?:'client';parts:AssemblyPart[];points:AssemblyPoint[];references:AssemblyReference[];assessments:Record<string,WorkAssessmentStatus[]>;visible:string[];selected:string;selectedPoint:string;separation:number;interior:boolean;reset:number;placing:boolean;onSelect:(id:string)=>void;onReference:(reference:AssemblyReference)=>void;onSurface:(id:string,position:AssemblyVector)=>void;onError:(message:string)=>void};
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
 const levels=settings.assessments[part.id]||['pending'],signature=levels.join('|');
 const stripes=useMemo(()=>{if(levels.length<2)return null;const data=new Uint8Array(64*64*4),colors=levels.map(v=>new THREE.Color(workAssessmentColors[v]));for(let y=0;y<64;y++)for(let x=0;x<64;x++){const color=colors[Math.floor((x+y)/8)%colors.length],i=(y*64+x)*4;data[i]=Math.round(THREE.MathUtils.clamp(color.r,0,1)*255);data[i+1]=Math.round(color.g*255);data[i+2]=Math.round(color.b*255);data[i+3]=255;}const texture=new THREE.DataTexture(data,64,64,THREE.RGBAFormat);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(settings.presentation==='client'?1:2,settings.presentation==='client'?1:2);texture.needsUpdate=true;return texture;},[signature,settings.presentation]);
 useEffect(()=>()=>stripes?.dispose(),[stripes]);
 const pick=(event:ThreeEvent<MouseEvent>)=>{event.stopPropagation();if(event.delta>4)return;settings.onSelect(part.id);if(group.current)settings.onSurface(part.id,group.current.worldToLocal(event.point.clone()).toArray() as AssemblyVector);};
 return <group ref={group} position={assemblyPlacement(part,index,settings.separation)} rotation={[0,0,-Math.PI/2]}>
  <mesh onClick={pick}><latheGeometry args={[profile,64,0,theta]}/><meshStandardMaterial key={signature} map={stripes} color={stripes?'#ffffff':workAssessmentColors[levels[0]]} metalness={settings.presentation==='client'?.15:.2} roughness={settings.presentation==='client'?.42:.5} side={THREE.DoubleSide}/>{selected&&<Edges scale={1.008} threshold={20} color="#07465c" lineWidth={2.5}/>}</mesh>
 </group>;
}
export default function AssemblyScene(props:Props){
 const root=useRef<THREE.Group>(null),[ready,setReady]=useState(false);
 const signature=props.visible.join('|')+':'+props.parts.map(part=>part.offset.join(',')).join('|');
 return <GraphicsBoundary onError={props.onError}><Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[9,6,12],fov:40,near:.1,far:300}} onCreated={()=>setReady(true)} fallback={<div>Vista 3D no disponible. Las fotos siguen disponibles.</div>}>
  <color attach="background" args={[props.presentation==='client'?'#f3f5f5':'#edf4f5']}/><ambientLight intensity={props.presentation==='client'?1.5:1.8}/>{props.presentation==='client'&&<hemisphereLight args={['#ffffff','#c8d5d8',.8]}/>}<directionalLight position={[5,8,10]} intensity={props.presentation==='client'?2.3:3}/><directionalLight position={[-8,1,-5]} intensity={props.presentation==='client'?1.1:1.6}/>
  <group ref={root}>{ready&&props.parts.map((part,index)=>props.visible.includes(part.id)?<Part key={part.id} part={part} index={index} settings={props}/>:null)}</group>
  {ready&&<AssemblyAnnotations references={props.references} parts={props.parts} visible={props.visible} separation={props.separation} selectedPart={props.selected} selectedPoint={props.selectedPoint} placing={props.placing} onActivate={props.onReference}/>}
  {ready&&<Controls root={root} reset={props.reset} signature={signature}/>}<WatchContext onError={props.onError}/>
 </Canvas></GraphicsBoundary>;
}
