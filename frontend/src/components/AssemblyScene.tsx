import {useCallback,useEffect,useMemo,useRef,useState,type RefObject} from 'react';
import {Canvas,useFrame,useThree,type ThreeEvent} from '@react-three/fiber';
import {OrbitControls,Edges} from '@react-three/drei';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {cylinderPieces,assemblyPlacement,workAssessmentColors,type WorkAssessmentStatus,type AssemblyReference,type AssemblyPart,type AssemblyPoint,type AssemblyVector} from '../../../shared/cylinder-viewer';
import {motionBlend,motionEase} from '../../../shared/report-motion';
import {useReducedMotion,useSceneActivity} from './useReportMotion';
import {AssemblyAnnotations} from './AssemblyAnnotations';
import {GraphicsBoundary,WatchContext} from './CylinderScene';

type Props={presentation?:'client';parts:AssemblyPart[];points:AssemblyPoint[];references:AssemblyReference[];assessments:Record<string,WorkAssessmentStatus[]>;visible:string[];selected:string;selectedPoint:string;separation:number;interior:boolean;reset:number;placing:boolean;onSelect:(id:string)=>void;onReference:(reference:AssemblyReference)=>void;onSurface:(id:string,position:AssemblyVector)=>void;onError:(message:string)=>void};
type Groups=RefObject<Map<string,THREE.Group>>;
type Flight={from:THREE.Vector3;to:THREE.Vector3;fromTarget:THREE.Vector3;toTarget:THREE.Vector3;started:number};
function Studio(){
 const {gl,scene,invalidate}=useThree();
 useEffect(()=>{const generator=new THREE.PMREMGenerator(gl),room=new RoomEnvironment(),target=generator.fromScene(room,.04),before=scene.environment,intensity=scene.environmentIntensity;scene.environment=target.texture;scene.environmentIntensity=.85;room.dispose();generator.dispose();invalidate();return()=>{scene.environment=before;scene.environmentIntensity=intensity;target.dispose();};},[gl,scene,invalidate]);
 return null;
}
function Controls({groups,settings,signature,active,reduced,onMoving}:{groups:Groups;settings:Props;signature:string;active:boolean;reduced:boolean;onMoving:(value:boolean)=>void}){
 const controls=useRef<any>(null),flight=useRef<Flight|null>(null),previous=useRef({visible:'',reset:-1,selected:'',ready:false}),{camera,size,invalidate}=useThree();
 const finish=useCallback(()=>{const value=flight.current;if(!value)return;camera.position.copy(value.to);controls.current?.target.copy(value.toTarget);camera.lookAt(value.toTarget);controls.current?.update();flight.current=null;onMoving(false);invalidate();},[camera,invalidate,onMoving]);
 useEffect(()=>{
  if(size.width<=0||size.height<=0){onMoving(false);return;}
  const visible=settings.visible.join('|'),selection=settings.selected+':'+settings.selectedPoint,first=!previous.current.ready,reset=previous.current.reset!==settings.reset,focus=!first&&!reset&&visible===previous.current.visible&&selection!==previous.current.selected;
  const box=new THREE.Box3();
  for(const [index,part] of settings.parts.entries()){
   if(!settings.visible.includes(part.id)||(focus&&part.id!==settings.selected))continue;const group=groups.current.get(part.id);if(!group)continue;group.updateWorldMatrix(true,true);
   const target=new THREE.Vector3(...assemblyPlacement(part,index,settings.separation)),delta=target.sub(group.position),bounds=new THREE.Box3().setFromObject(group).translate(delta);box.union(bounds);
  }
  if(box.isEmpty()){flight.current=null;onMoving(false);return;}
  const center=box.getCenter(new THREE.Vector3());
  if(focus&&settings.selectedPoint){const point=settings.points.find(value=>value.id===settings.selectedPoint),index=settings.parts.findIndex(value=>value.id===settings.selected),part=settings.parts[index];if(point&&part){const anchor=new THREE.Vector3(...point.position).applyEuler(new THREE.Euler(0,0,-Math.PI/2)).add(new THREE.Vector3(...assemblyPlacement(part,index,settings.separation)));center.lerp(anchor,.25);}}
  const direction=first||reset?new THREE.Vector3(9,6,12).normalize():camera.position.clone().sub(controls.current?.target||center).normalize(),right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize();if(right.lengthSq()<.01)right.set(1,0,0);
  const up=new THREE.Vector3().crossVectors(direction,right),tan=Math.tan(40*Math.PI/360),aspect=size.width/size.height;let distance=3;
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const relative=new THREE.Vector3(x,y,z).sub(center);distance=Math.max(distance,relative.dot(direction)+Math.max(Math.abs(relative.dot(right))/(tan*aspect),Math.abs(relative.dot(up))/tan));}
  const to=center.clone().addScaledVector(direction,distance*(settings.presentation==='client'?1.18:1.15));
  previous.current={visible,reset:settings.reset,selected:selection,ready:true};
  flight.current={from:camera.position.clone(),to,fromTarget:(controls.current?.target||center).clone(),toTarget:center,started:performance.now()};
  if(first||settings.presentation!=='client'||reduced||!active)finish();else{onMoving(true);invalidate();}
  return()=>{flight.current=null;};
 },[signature,settings.reset,size.width,size.height,camera,groups,invalidate,finish,onMoving]);
 useEffect(()=>{if(reduced||!active)finish();},[reduced,active,finish]);
 useFrame(()=>{const value=flight.current;if(!value)return;if(!active||reduced||document.hidden){finish();return;}const t=motionEase(performance.now()-value.started,620);camera.position.lerpVectors(value.from,value.to,t);controls.current?.target.lerpVectors(value.fromTarget,value.toTarget,t);camera.lookAt(controls.current?.target||value.toTarget);controls.current?.update();if(t>=1){flight.current=null;onMoving(false);}else invalidate();},-1);
 return <OrbitControls ref={controls} makeDefault minDistance={1} maxDistance={100} enableDamping={!reduced} dampingFactor={settings.presentation==='client'?.09:.05} onStart={()=>{flight.current=null;onMoving(false);}}/>;
}
function Part({part,index,settings,groups,active,reduced}:{part:AssemblyPart;index:number;settings:Props;groups:Groups;active:boolean;reduced:boolean}){
 const group=useRef<THREE.Group|null>(null),initial=useRef(assemblyPlacement(part,index,settings.separation)),{invalidate}=useThree(),selected=settings.selected===part.id,client=settings.presentation==='client';
 const register=useCallback((node:THREE.Group|null)=>{group.current=node;if(node)groups.current.set(part.id,node);else groups.current.delete(part.id);},[part.id,groups]);
 const target=useMemo(()=>new THREE.Vector3(...assemblyPlacement(part,index,settings.separation)),[part.offset[0],part.offset[1],part.offset[2],part.family,index,settings.separation]);
 useFrame((_,delta)=>{const node=group.current;if(!node)return;const distance=node.position.distanceToSquared(target);if(distance<1e-8)return;node.position.lerp(target,motionBlend(delta,!client||reduced||!active||document.hidden));if(node.position.distanceToSquared(target)<1e-8)node.position.copy(target);node.updateMatrixWorld(true);if(node.position.distanceToSquared(target)>1e-8)invalidate();},-2);
 const definition=part.family==='intermedio'?{profile:[{radius:.78,axial:-1.7},{radius:.78,axial:1.7},{radius:.5,axial:1.7},{radius:.5,axial:-1.7},{radius:.78,axial:-1.7}]}:cylinderPieces[part.family];
 const profile=useMemo(()=>definition.profile.map(point=>new THREE.Vector2(point.radius,point.axial)),[part.family]);
 const theta=settings.interior&&(part.family==='camisa'||part.family==='intermedio')?Math.PI:Math.PI*2,levels=settings.assessments[part.id]||['pending'],signature=levels.join('|');
 const stripes=useMemo(()=>{if(levels.length<2)return null;const data=new Uint8Array(64*64*4),colors=levels.map(value=>new THREE.Color(workAssessmentColors[value]));for(let y=0;y<64;y++)for(let x=0;x<64;x++){const color=colors[Math.floor((x+y)/8)%colors.length],i=(y*64+x)*4;data[i]=Math.round(color.r*255);data[i+1]=Math.round(color.g*255);data[i+2]=Math.round(color.b*255);data[i+3]=255;}const texture=new THREE.DataTexture(data,64,64,THREE.RGBAFormat);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(client?1:2,client?1:2);texture.needsUpdate=true;return texture;},[signature,client]);
 useEffect(()=>()=>stripes?.dispose(),[stripes]);
 const pick=(event:ThreeEvent<MouseEvent>)=>{event.stopPropagation();if(event.delta>4)return;settings.onSelect(part.id);if(group.current)settings.onSurface(part.id,group.current.worldToLocal(event.point.clone()).toArray() as AssemblyVector);};
 return <group ref={register} position={initial.current} rotation={[0,0,-Math.PI/2]}>
  <mesh onClick={pick}><latheGeometry args={[profile,64,0,theta]}/><meshStandardMaterial key={signature} map={stripes} color={stripes?'#ffffff':workAssessmentColors[levels[0]]} metalness={client?.48:.2} roughness={client?.3:.5} side={THREE.DoubleSide}/>{(client||selected)&&<Edges scale={client?1.005:1.008} threshold={client?30:20} color={selected?(client?'#087b8e':'#07465c'):'#8ba0a7'} lineWidth={selected?(client?1.5:2.5):.6}/>}</mesh>
 </group>;
}
export default function AssemblyScene(props:Props){
 const host=useRef<HTMLDivElement>(null),groups=useRef(new Map<string,THREE.Group>()),[ready,setReady]=useState(false),[moving,setMoving]=useState(false),reduced=useReducedMotion(),active=useSceneActivity(host),client=props.presentation==='client';
 const signature=props.visible.join('|')+':'+props.parts.map(part=>part.id+part.offset.join(',')).join('|')+(client?':'+props.selected+':'+props.selectedPoint+':'+props.separation:'');
 return <GraphicsBoundary onError={props.onError}><div ref={host} className={'assembly-canvas-host'+(client?' studio':'')} data-camera-moving={moving} style={{width:'100%',height:'100%'}}><Canvas frameloop="demand" dpr={[1,1.5]} gl={{antialias:true,alpha:true}} camera={{position:[9,6,12],fov:40,near:.1,far:300}} onCreated={()=>setReady(true)} fallback={<div>Vista 3D no disponible. Las fotos siguen disponibles.</div>}>
  {!client&&<color attach="background" args={['#edf4f5']}/>}<ambientLight intensity={client?.65:1.8}/>{client&&<><Studio/><hemisphereLight args={['#ffffff','#c8d5d8',.65]}/></>}<directionalLight position={[5,8,10]} intensity={client?1.8:3}/><directionalLight position={[-8,1,-5]} intensity={client?.8:1.6}/>
  <group>{ready&&props.parts.map((part,index)=>props.visible.includes(part.id)?<Part key={part.id} part={part} index={index} settings={props} groups={groups} active={active} reduced={reduced}/>:null)}</group>
  {ready&&<AssemblyAnnotations references={props.references} parts={props.parts} visible={props.visible} separation={props.separation} selectedPart={props.selected} selectedPoint={props.selectedPoint} placing={props.placing} onActivate={props.onReference} partGroups={groups} stableSides={client}/>}
  {ready&&<Controls groups={groups} settings={props} signature={signature} active={active} reduced={reduced} onMoving={setMoving}/>}<WatchContext onError={props.onError}/>
 </Canvas></div></GraphicsBoundary>;
}
