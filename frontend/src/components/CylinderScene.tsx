import {Component,useEffect,useMemo,useRef,useState,type ReactNode} from 'react';
import {Canvas,useThree,type ThreeEvent} from '@react-three/fiber';
import {Html,Line,OrbitControls} from '@react-three/drei';
import * as THREE from 'three';
import {cylinderPieceIds,cylinderPieces,clipProfile,dimensionAnchor,pointZone,profileBounds,type CylinderPiece} from '../../../shared/cylinder-viewer';

export type CylinderSceneProps={piece:CylinderPiece;zone:string;dimension:string|null;dimensionLabel:string;separation:number;cut:'none'|'longitudinal'|'transverse';cutPosition:number;opening:number;hidden:CylinderPiece[];ghost:boolean;reset:number;focusPiece?:boolean;onPick:(piece:CylinderPiece,zone?:string)=>void;onError:(message:string)=>void};
export class GraphicsBoundary extends Component<{children:ReactNode;onError:(message:string)=>void},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 componentDidCatch(error:Error){this.props.onError(error.message);}
 render(){return this.state.failed?null:this.props.children;}
}
export function WatchContext({onError}:{onError:(message:string)=>void}){
 const {gl}=useThree();
 useEffect(()=>{const lost=(event:Event)=>{event.preventDefault();onError('Se perdió el contexto gráfico.');};gl.domElement.addEventListener('webglcontextlost',lost);return()=>gl.domElement.removeEventListener('webglcontextlost',lost);},[gl,onError]);return null;
}
function CameraControls({reset,piece,focusPiece}:{reset:number;piece:CylinderPiece;focusPiece?:boolean}){
 const controls=useRef<any>(null);
 const {camera,size,invalidate}=useThree();
 useEffect(()=>{controls.current?.reset();const target=new THREE.Vector3(.4,0,0);if(focusPiece){const b=profileBounds(piece);target.set((b.min+b.max)/2,0,0);const direction=new THREE.Vector3(8,6,12).normalize(),right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),direction).normalize(),up=new THREE.Vector3().crossVectors(direction,right),tan=Math.tan(42*Math.PI/360),aspect=size.width/size.height;let distance=1.8;for(const x of [b.min,b.max])for(const y of [-b.outer,b.outer])for(const z of [-b.outer,b.outer]){const point=new THREE.Vector3(x,y,z).sub(target),depth=point.dot(direction);distance=Math.max(distance,Math.abs(point.dot(right))/(tan*aspect)+depth,Math.abs(point.dot(up))/tan+depth);}camera.position.copy(target).addScaledVector(direction,distance*1.2);}else{const fit=Math.max(1,1.75/(size.width/size.height));camera.position.set(8*fit,6*fit,12*fit);}camera.lookAt(target);controls.current?.target.copy(target);controls.current?.update();invalidate();},[reset,piece,focusPiece,size.width,size.height,camera,invalidate]);
 return <OrbitControls ref={controls} makeDefault target={[.4,0,0]} minDistance={1.5} maxDistance={42} enableDamping/>;
}
function Piece({id,settings}:{id:CylinderPiece;settings:CylinderSceneProps}){
 const definition=cylinderPieces[id],selected=settings.piece===id,group=useRef<THREE.Group>(null);
 const profile=useMemo(()=>settings.cut==='transverse'&&selected?clipProfile(definition.profile,settings.cutPosition):definition.profile,[definition,settings.cut,selected,settings.cutPosition]);
 const points=useMemo(()=>profile.map(p=>new THREE.Vector2(p.radius,p.axial)),[profile]);
 const shape=useMemo(()=>{const shape=new THREE.Shape();if(points.length){shape.moveTo(points[0].x,points[0].y);points.slice(1).forEach(p=>shape.lineTo(p.x,p.y));shape.closePath();}return shape;},[points]);
 const theta=settings.cut==='longitudinal'?Math.PI*2-settings.opening*Math.PI/180:Math.PI*2;
 const position=definition.exploded.map(value=>value*settings.separation/100) as [number,number,number];
 const bounds=profileBounds(id),fade=settings.ghost&&!selected;
 const pick=(event:ThreeEvent<MouseEvent>)=>{event.stopPropagation();if(!group.current)return;const local=group.current.worldToLocal(event.point.clone());settings.onPick(id,pointZone(id,local.y,Math.hypot(local.x,local.z)));};
 const zone=definition.zones.find(zone=>zone.id===settings.zone)||definition.zones[0];
 const anchor=selected&&settings.dimension?dimensionAnchor(id,settings.dimension):null;
 const marker=anchor||{axial:bounds.min+(bounds.max-bounds.min)*(zone.from+zone.to)/2,radius:zone.surface==='inner'?bounds.inner:bounds.outer,kind:'diameter'};
 const markerVisible=selected&&(settings.cut!=='transverse'||marker.axial<=bounds.min+(bounds.max-bounds.min)*settings.cutPosition/100);
 const end=settings.cut==='transverse'&&selected?Math.max(...profile.map(p=>p.axial)):null;
 const edge=end===null?[]:profile.filter(p=>Math.abs(p.axial-end)<1e-6).map(p=>p.radius);
 const material=<meshStandardMaterial color={definition.color} metalness={id==='vastago'?.72:.42} roughness={.3} side={THREE.DoubleSide} transparent={fade} opacity={fade?.22:1} depthWrite={!fade} emissive={selected?'#12454c':'#000000'} emissiveIntensity={.22}/>;
 return <group ref={group} position={position} rotation={[0,0,-Math.PI/2]}>
  <mesh onClick={pick}><latheGeometry args={[points,64,0,theta]}/>{material}</mesh>
  {theta<Math.PI*2&&[0,theta].map((angle,index)=><mesh key={index} rotation={[0,angle-Math.PI/2,0]} onClick={pick}><shapeGeometry args={[shape]}/><meshStandardMaterial color={selected?'#e5ae57':'#a6b9bc'} side={THREE.DoubleSide} transparent={fade} opacity={fade?.2:1} depthWrite={!fade} roughness={.75}/></mesh>)}
  {end!==null&&edge.length>1&&<mesh position={[0,end+.002,0]} rotation={[-Math.PI/2,0,0]} onClick={pick}><ringGeometry args={[Math.min(...edge),Math.max(...edge),64]}/><meshStandardMaterial color="#e5ae57" side={THREE.DoubleSide} roughness={.65}/></mesh>}
  {markerVisible&&marker.radius>0&&anchor?.kind!=='length'&&<mesh position={[0,marker.axial,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[marker.radius+.025,.023,8,64]}/><meshBasicMaterial color="#e9a231"/></mesh>}
  {markerVisible&&anchor?.kind==='length'&&<group>{[[[bounds.outer+.2,bounds.min,0],[bounds.outer+.2,bounds.max,0]],[[bounds.outer+.08,bounds.min,0],[bounds.outer+.32,bounds.min,0]],[[bounds.outer+.08,bounds.max,0],[bounds.outer+.32,bounds.max,0]]].map((points,index)=><Line key={index} points={points as [number,number,number][]} color="#e9a231" lineWidth={2}/>)}</group>}
  <Html position={[0,(bounds.min+bounds.max)/2,bounds.outer+.35]} center zIndexRange={[4,0]}><button type="button" className={'cylinder-tag'+(selected?' selected':'')} onClick={()=>settings.onPick(id)}>{definition.name}</button></Html>
  {markerVisible&&anchor&&<Html position={[0,marker.axial,-bounds.outer-.45]} center zIndexRange={[5,0]}><span className="cylinder-dimension-tag">{settings.dimensionLabel}</span></Html>}
 </group>;
}
export default function CylinderScene(props:CylinderSceneProps){
 const [ready,setReady]=useState(false);
 return <GraphicsBoundary onError={props.onError}><Canvas onCreated={()=>setReady(true)} frameloop="demand" dpr={[1,1.5]} camera={{position:[8,6,12],fov:42,near:.1,far:120}} fallback={<div className="cylinder-unavailable">Vista del cilindro. La selección y las cotas también están disponibles en el panel.</div>}>
  <color attach="background" args={['#f2f6f9']}/><ambientLight intensity={1.7}/><directionalLight position={[3,9,8]} intensity={3}/><directionalLight position={[-7,2,-4]} intensity={2}/>
  {ready&&cylinderPieceIds.filter(id=>!props.hidden.includes(id)).map(id=><Piece key={id} id={id} settings={props}/>)}
  <CameraControls reset={props.reset} piece={props.piece} focusPiece={props.focusPiece}/><WatchContext onError={props.onError}/>
 </Canvas></GraphicsBoundary>;
}
