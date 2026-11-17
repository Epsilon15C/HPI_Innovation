import {InspectionCutPlane} from './InspectionCutPlane';
import {contextOpacity,fitCameraAspect,type InspectionCut,type SceneCamera} from '../../../shared/inspection-views';
import {showSceneReferences} from '../../../shared/inspection-display';
import type {CylinderReferenceId} from '../../../shared/cylinder-reference';
import {chapterPartState,type ChapterMotion} from '../../../shared/immersive-report-motion';
import {StudyClock} from './StudyClock';
import {usePartDrag} from './usePartDrag';
import type {SceneStudy} from './MechanicsControls';
import {previewTranslation} from '../../../shared/inspection-mechanics';
import {ChapterPlayback,useChapterPartMotion} from './ChapterSceneMotion';
import {cameraScope,assemblyStepProgress} from '../../../shared/inspection-journey';
import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,useId,type RefObject} from 'react';
import {Canvas,useFrame,useThree,type ThreeEvent} from '@react-three/fiber';
import {OrbitControls,Edges} from '@react-three/drei';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {cylinderPieces,assemblyPlacement,workAssessmentColors,type WorkAssessmentStatus,type AssemblyReference,type AssemblyPart,type AssemblyPoint,type AssemblyVector} from '../../../shared/cylinder-viewer';
import {studioEntryDuration,studioEntrySeparation,studioEntryPolicy} from '../../../shared/studio-playback';
import {motionBlend,motionEase,sceneTransitionPolicy} from '../../../shared/report-motion';
import {studioPlacement,studioProfile,studioViewDirection,studioViewUp,type StudioView} from '../../../shared/inspection-studio';
import {useReducedMotion,useSceneActivity} from './useReportMotion';
import {StudioDetails,StudioMeasures} from './StudioDetails';
import {AssemblyAnnotations} from './AssemblyAnnotations';
import {GraphicsBoundary,WatchContext} from './CylinderScene';

type Props={cut?:InspectionCut;contextFocus?:boolean;cameraRequest?:{id:number;camera:SceneCamera};onCameraReady?:(read:()=>SceneCamera)=>void;study?:SceneStudy;moveParts?:boolean;visualOffsets?:Record<string,AssemblyVector>;onVisualOffset?:(id:string,value:AssemblyVector)=>void;dragging?:boolean;onDragState?:(value:boolean)=>void;model?:CylinderReferenceId;chapter?:ChapterMotion;instant?:boolean;replay?:number;entry?:boolean;presenting?:boolean;focusRequest?:number;cameraView?:StudioView;showDimensions?:boolean;dimensionValues?:Record<string,string>;dimensionUnits?:Record<string,string>;referencePhotos?:Record<string,string>;introKey?:string;presentation?:'client';parts:AssemblyPart[];points:AssemblyPoint[];references:AssemblyReference[];assessments:Record<string,WorkAssessmentStatus[]>;visible:string[];selected:string;selectedPoint:string;separation:number;interior:boolean;reset:number;placing:boolean;onSelect:(id:string)=>void;onReference:(reference:AssemblyReference)=>void;onSurface:(id:string,position:AssemblyVector)=>void;onError:(message:string)=>void};
type Groups=RefObject<Map<string,THREE.Group>>;
type Flight={from:THREE.Vector3;to:THREE.Vector3;fromTarget:THREE.Vector3;toTarget:THREE.Vector3;started:number;duration:number};
const playedIntros=new Set<string>();
function placement(part:AssemblyPart,index:number,settings:Props){const separation=settings.chapter?chapterPartState(part.id,settings.chapter).separation:settings.separation;const base=settings.presentation==='client'?studioPlacement(part,settings.parts,separation,settings.model):assemblyPlacement(part,index,settings.separation),offset=settings.visualOffsets?.[part.id]||[0,0,0];return base.map((value,i)=>value+offset[i]) as AssemblyVector;}
function Studio(){
 const {gl,scene,invalidate}=useThree();
 useEffect(()=>{const generator=new THREE.PMREMGenerator(gl),room=new RoomEnvironment(),target=generator.fromScene(room,.04),before=scene.environment,intensity=scene.environmentIntensity;scene.environment=target.texture;scene.environmentIntensity=.85;room.dispose();generator.dispose();invalidate();return()=>{scene.environment=before;scene.environmentIntensity=intensity;target.dispose();};},[gl,scene,invalidate]);return null;
}
function Controls({groups,settings,signature,active,reduced,onMoving,onIntro,onCancel,skip}:{groups:Groups;settings:Props;signature:string;active:boolean;reduced:boolean;onMoving:(value:boolean)=>void;onIntro:(value:boolean)=>void;onCancel:()=>void;skip:number}){
 const cameraRequestSeen=useRef(''),controls=useRef<any>(null),flight=useRef<Flight|null>(null),previous=useRef({visible:'',reset:-1,selected:'',request:0,ready:false}),{camera,size,invalidate}=useThree();
 const desiredUp=settings.cameraRequest?.camera.up||studioViewUp(settings.cameraView||'iso'),cameraUpKey=desiredUp.join(','),[upReady,setUpReady]=useState('');
 useLayoutEffect(()=>{camera.up.fromArray(desiredUp);setUpReady(cameraUpKey);},[camera,cameraUpKey]);
 useEffect(()=>{if(upReady===cameraUpKey)settings.onCameraReady?.(()=>({position:camera.position.toArray() as any,target:(controls.current?.target||new THREE.Vector3()).toArray(),up:camera.up.toArray(),aspect:size.width/Math.max(1,size.height)}));},[upReady,cameraUpKey,settings.onCameraReady,camera,size.width,size.height]);
 const finish=useCallback(()=>{const value=flight.current;if(!value)return;camera.position.copy(value.to);controls.current?.target.copy(value.toTarget);camera.lookAt(value.toTarget);controls.current?.update();flight.current=null;onMoving(false);onIntro(false);invalidate();},[camera,invalidate,onMoving,onIntro]);
 useEffect(()=>{
  if(upReady!==cameraUpKey)return;
  const requested=settings.cameraRequest,requestKey=requested?requested.id+':'+size.width+':'+size.height:'';
  if(requested&&cameraRequestSeen.current!==requestKey&&controls.current){
   cameraRequestSeen.current=requestKey;const pose=fitCameraAspect(requested.camera,size.width/Math.max(1,size.height));
   previous.current={visible:settings.visible.join('|'),reset:settings.reset,selected:settings.selected+':'+settings.selectedPoint,request:settings.focusRequest||0,ready:true};
   flight.current={from:camera.position.clone(),to:new THREE.Vector3(...pose.position),fromTarget:controls.current.target.clone(),toTarget:new THREE.Vector3(...pose.target),started:performance.now(),duration:sceneTransitionPolicy({first:false,reduced,active,hidden:document.hidden}).duration};if(reduced||!active)finish();else{onMoving(true);invalidate();}return;
  }
  if(size.width<=0||size.height<=0){onMoving(false);return;}
  const client=settings.presentation==='client',visible=settings.visible.join('|'),selection=settings.selected+':'+settings.selectedPoint,first=!previous.current.ready,reset=previous.current.reset!==settings.reset,focus=!first&&!reset&&settings.cameraView!=='cut'&&(selection!==previous.current.selected||(settings.focusRequest||0)!==previous.current.request);
  if(settings.moveParts&&!first&&!reset&&visible===previous.current.visible){flight.current=null;onMoving(false);previous.current.selected=selection;previous.current.request=settings.focusRequest||0;return;}
  const box=new THREE.Box3(),scope=cameraScope(settings.visible,settings.selected,focus||!!settings.contextFocus,!!settings.showDimensions);
  for(const [index,part] of settings.parts.entries()){
   if(!scope.includes(part.id))continue;const group=groups.current.get(part.id);if(!group)continue;group.updateWorldMatrix(true,true);
   const target=new THREE.Vector3(...placement(part,index,settings)),delta=target.sub(group.position),bounds=new THREE.Box3().setFromObject(group).translate(delta);box.union(bounds);if(settings.study?.playback.current.active)box.union(bounds.clone().translate(new THREE.Vector3(...previewTranslation(part.family,100))));
  }
  if(box.isEmpty()){flight.current=null;onMoving(false);onIntro(false);return;}
  const center=box.getCenter(new THREE.Vector3());
  if(focus&&settings.selectedPoint&&!settings.showDimensions){const point=settings.points.find(value=>value.id===settings.selectedPoint),index=settings.parts.findIndex(value=>value.id===settings.selected),part=settings.parts[index];if(point&&part){const anchor=new THREE.Vector3(...point.position).applyEuler(new THREE.Euler(0,0,-Math.PI/2)).add(new THREE.Vector3(...placement(part,index,settings)));center.lerp(anchor,client?.8:.25);}}
  const direction=first||reset?new THREE.Vector3(...studioViewDirection(settings.cameraView||'iso')).normalize():camera.position.clone().sub(controls.current?.target||center).normalize(),right=new THREE.Vector3().crossVectors(camera.up,direction).normalize();if(right.lengthSq()<.01)right.set(1,0,0);
  const up=new THREE.Vector3().crossVectors(direction,right),tan=Math.tan(40*Math.PI/360),aspect=size.width/size.height;let distance=3;
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const relative=new THREE.Vector3(x,y,z).sub(center);distance=Math.max(distance,relative.dot(direction)+Math.max(Math.abs(relative.dot(right))/(tan*aspect),Math.abs(relative.dot(up))/tan));}
  const to=center.clone().addScaledVector(direction,distance*(client?(settings.cameraView==='cut'?1.04:focus&&settings.selectedPoint&&!settings.showDimensions?.68:1.18):1.15));
  previous.current={visible,reset:settings.reset,selected:selection,request:settings.focusRequest||0,ready:true};flight.current={from:camera.position.clone(),to,fromTarget:(controls.current?.target||center).clone(),toTarget:center,started:performance.now(),duration:sceneTransitionPolicy({first,reduced,active,hidden:document.hidden}).duration};
  const intro=first&&client&&!!settings.entry;if(first&&settings.introKey)playedIntros.add(settings.introKey);
  if(intro&&!reduced&&active&&!document.hidden){flight.current.duration=studioEntryDuration;flight.current.from.copy(to).addScaledVector(direction,distance*.5);camera.position.copy(flight.current.from);onIntro(true);onMoving(true);invalidate();}else if(!sceneTransitionPolicy({first,reduced,active,hidden:document.hidden}).animate)finish();else{onIntro(false);onMoving(true);invalidate();}
  return()=>{flight.current=null;};
 },[signature,settings.reset,size.width,size.height,camera,groups,invalidate,finish,onMoving,onIntro,upReady,cameraUpKey]);
 useEffect(()=>{if(reduced||!active)finish();},[reduced,active,finish]);
 useEffect(()=>{if(skip)finish();},[skip,finish]);
 useFrame(()=>{const value=flight.current;if(!value)return;if(!active||reduced||document.hidden){finish();return;}const t=motionEase(performance.now()-value.started,value.duration);camera.position.lerpVectors(value.from,value.to,t);controls.current?.target.lerpVectors(value.fromTarget,value.toTarget,t);camera.lookAt(controls.current?.target||value.toTarget);controls.current?.update();if(t>=1){flight.current=null;onMoving(false);onIntro(false);}else invalidate();},-1);
 return upReady===cameraUpKey?<OrbitControls key={cameraUpKey} ref={controls} makeDefault minDistance={1} maxDistance={100} enabled={!settings.dragging} enableDamping={!reduced} dampingFactor={settings.presentation==='client'?.09:.05} onStart={()=>{flight.current=null;onMoving(false);onIntro(false);onCancel();}}/>:null;
}
function Part({part,index,settings,groups,active,reduced,skip}:{part:AssemblyPart;index:number;settings:Props;groups:Groups;active:boolean;reduced:boolean;skip:number}){
 const entryStarted=useRef<number|null>(null),entryDone=useRef(!settings.entry),skipSeen=useRef(skip),group=useRef<THREE.Group|null>(null),material=useRef<THREE.MeshStandardMaterial>(null),initial=useRef(settings.presentation==='client'&&settings.entry&&!reduced?studioPlacement(part,settings.parts,Math.max(settings.separation,studioEntrySeparation),settings.model):placement(part,index,settings)),{invalidate}=useThree(),selected=settings.selected===part.id,client=settings.presentation==='client',ghost=false,opacity=settings.chapter?chapterPartState(part.id,settings.chapter).alpha:contextOpacity(!!settings.contextFocus,selected);
 const register=useCallback((node:THREE.Group|null)=>{group.current=node;if(node)groups.current.set(part.id,node);else groups.current.delete(part.id);},[part.id,groups]);
 const drag=usePartDrag({id:part.id,group,enabled:!!settings.moveParts&&!settings.placing&&!settings.chapter,offset:settings.visualOffsets?.[part.id],onSelect:settings.onSelect,onCommit:settings.onVisualOffset,onDragging:settings.onDragState});
 const target=useMemo(()=>new THREE.Vector3(...placement(part,index,settings)),[part.offset[0],part.offset[1],part.offset[2],part.family,index,settings.separation,settings.parts,client,settings.model,settings.chapter?.id,...(settings.visualOffsets?.[part.id]||[0,0,0])]);
 const spread=useMemo(()=>new THREE.Vector3(...studioPlacement(part,settings.parts,studioEntrySeparation,settings.model)),[part.id,settings.parts,settings.model]);
 useChapterPartMotion({chapter:settings.chapter,group,target,spread,opacity,index,count:settings.parts.length,active,reduced,skip,revision:part.family+':'+selected+':'+settings.interior+':'+(settings.assessments[part.id]||[]).join('|')});
 useFrame((_,delta)=>{if(settings.chapter)return;const snap=skipSeen.current!==skip;skipSeen.current=skip;const m=material.current;if(m&&Math.abs(m.opacity-opacity)>.001){m.opacity+=(opacity-m.opacity)*motionBlend(delta,snap||reduced||!active||document.hidden);if(Math.abs(m.opacity-opacity)<.001)m.opacity=opacity;else invalidate();}const node=group.current;if(!node||drag.active.current)return;if(settings.study?.playback.current.active){node.position.copy(target).add(new THREE.Vector3(...previewTranslation(part.family,settings.study.playback.current.progress)));node.updateMatrixWorld(true);return;}if(node.position.distanceToSquared(target)<1e-8)return;if(!entryDone.current){
  entryStarted.current??=performance.now();const t=assemblyStepProgress(performance.now()-entryStarted.current,index,settings.parts.length,snap||reduced||!active||document.hidden);
  node.position.lerpVectors(new THREE.Vector3(...initial.current),target,t);entryDone.current=t>=1;
 }else node.position.lerp(target,motionBlend(delta*.65,snap||reduced||!active||document.hidden));if(node.position.distanceToSquared(target)<1e-8)node.position.copy(target);node.updateMatrixWorld(true);if(node.position.distanceToSquared(target)>1e-8)invalidate();},-2);
 const definition=part.family==='intermedio'?{profile:[{radius:.78,axial:-1.7},{radius:.78,axial:1.7},{radius:.5,axial:1.7},{radius:.5,axial:-1.7},{radius:.78,axial:-1.7}]}:cylinderPieces[part.family];
 const profile=useMemo(()=>(client?studioProfile(part.family,settings.model):definition.profile).map(point=>new THREE.Vector2(point.radius,point.axial)),[part.family,client,settings.model]),reference=client&&!!settings.model&&part.family!=='intermedio',theta=!settings.cut&&settings.interior&&(reference||part.family==='camisa'||part.family==='intermedio')?Math.PI:Math.PI*2,levels=settings.assessments[part.id]||['pending'],signature=levels.join('|');
 const stripes=useMemo(()=>{if(levels.length<2)return null;const data=new Uint8Array(64*64*4),colors=levels.map(value=>new THREE.Color(workAssessmentColors[value]));for(let y=0;y<64;y++)for(let x=0;x<64;x++){const color=colors[Math.floor((x+y)/8)%colors.length],i=(y*64+x)*4;data[i]=Math.round(color.r*255);data[i+1]=Math.round(color.g*255);data[i+2]=Math.round(color.b*255);data[i+3]=255;}const texture=new THREE.DataTexture(data,64,64,THREE.RGBAFormat);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.repeat.set(client?1:2,client?1:2);texture.needsUpdate=true;return texture;},[signature,client]);
 useEffect(()=>()=>stripes?.dispose(),[stripes]);
 const pick=(event:ThreeEvent<MouseEvent>)=>{if(settings.moveParts||(settings.chapter&&opacity===0))return;event.stopPropagation();if(event.delta>4)return;settings.onSelect(part.id);if(group.current)settings.onSurface(part.id,group.current.worldToLocal(event.point.clone()).toArray() as AssemblyVector);};
 return <group ref={register} position={initial.current} rotation={[0,0,-Math.PI/2]} onClick={pick} {...drag.handlers}>
  {!reference&&<mesh castShadow={client&&!ghost&&opacity>0} receiveShadow={client}><latheGeometry args={[profile,client?96:64,0,theta]}/><meshStandardMaterial ref={material} key={signature} map={client?undefined:stripes} color={client?(selected?'#529eaf':part.family==='vastago'?'#e0e8ed':part.family==='piston'?'#9a9c93':part.family==='tapa'?'#87979f':'#667f89'):(stripes?'#ffffff':workAssessmentColors[levels[0]])} metalness={client?(part.family==='vastago'?.92:.72):.2} roughness={client?(part.family==='vastago'?.17:.3):.5} transparent={client} depthWrite={!ghost} side={THREE.DoubleSide}/>{selected&&<Edges scale={client?1.004:1.008} threshold={client?30:20} color={selected?(client?'#087b8e':'#07465c'):'#acbdc3'} lineWidth={client?1.15:2.5}/>}</mesh>}
  {client&&<><StudioDetails family={part.family} opacity={opacity} interior={!settings.cut&&theta<Math.PI*2} model={settings.model} selected={selected}/>{(!reference||theta===Math.PI*2)&&<mesh position={[0,profile[0].y+.065,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[(reference?profile[0].x:Math.max(...profile.map(p=>p.x)))+.008,reference?.012:.025,8,64]}/><meshStandardMaterial map={stripes} color={stripes?'#ffffff':workAssessmentColors[levels[0]]} roughness={.45} transparent opacity={opacity} depthWrite={!ghost}/></mesh>}{selected&&settings.showDimensions&&<StudioMeasures family={part.family} values={settings.dimensionValues} units={settings.dimensionUnits}/>}</>}
 </group>;
}
export default function AssemblyScene(props:Props){
 const sceneSession=useId(),host=useRef<HTMLDivElement>(null),groups=useRef(new Map<string,THREE.Group>()),[ready,setReady]=useState(false),[moving,setMoving]=useState(false),[intro,setIntro]=useState(false),[chapterPlaying,setChapterPlaying]=useState(false),[skip,setSkip]=useState(0),[dragging,setDragging]=useState(false),reducedPreference=useReducedMotion(),reduced=!!props.instant||reducedPreference,active=useSceneActivity(host),client=props.presentation==='client';
 const entry=useRef(client&&!!props.introKey&&studioEntryPolicy({seen:playedIntros.has(props.introKey),replay:props.replay||0,reduced,active})),settings={...props,dragging,onDragState:setDragging,entry:entry.current,presenting:intro||chapterPlaying||props.moveParts||!!props.study?.playback.current.active};
 const signature=(props.model||'generic')+':'+props.visible.join('|')+':'+props.parts.map(part=>part.id+part.offset.join(',')).join('|')+':'+props.selected+':'+props.selectedPoint+':'+props.separation+':'+props.cameraView+':'+props.focusRequest+':'+props.showDimensions+':'+(props.chapter?.id||'')+':'+!!props.moveParts+':'+!!props.study?.playback.current.active+':'+props.cameraRequest?.id+':'+!!props.contextFocus;
 return <GraphicsBoundary onError={props.onError}><div ref={host} className={'assembly-canvas-host'+(client?' studio':'')} data-camera-moving={moving} data-entry-playing={intro||chapterPlaying} data-scene-session={sceneSession} style={{width:'100%',height:'100%'}}><Canvas shadows={client?{type:THREE.PCFShadowMap}:false} frameloop="demand" dpr={[1,1.5]} gl={{antialias:true,alpha:true}} camera={{position:[9,6,12],fov:40,near:.1,far:300}} onCreated={({gl})=>{gl.localClippingEnabled=true;gl.domElement.dataset.sceneSession=sceneSession;setReady(true);}} fallback={<div>Vista 3D no disponible. Las fotos siguen disponibles.</div>}>
  {!client&&<color attach="background" args={['#edf4f5']}/>}<ambientLight intensity={client?.65:1.8}/>{client&&<><Studio/><hemisphereLight args={['#ffffff','#c8d5d8',.65]}/></>}<directionalLight position={[5,8,10]} intensity={client?2:3} castShadow={client} shadow-mapSize={[1024,1024]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={15} shadow-camera-bottom={-15} shadow-bias={-.0005}/><directionalLight position={[-8,1,-5]} intensity={client?.8:1.6}/>
  {client&&<mesh position={[0,-1.4,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[120,120]}/><shadowMaterial transparent opacity={.18}/></mesh>}<group>{ready&&props.parts.map((part,index)=>(props.chapter||props.visible.includes(part.id))?<Part key={part.id} part={part} index={index} settings={settings} groups={groups} active={active} reduced={reduced} skip={skip}/>:null)}</group>
  {ready&&showSceneReferences(props.presentation,props.placing)&&<AssemblyAnnotations references={props.references} parts={props.parts} visible={props.visible} separation={props.separation} selectedPart={props.selected} selectedPoint={props.selectedPoint} placing={props.placing} onActivate={props.onReference} partGroups={groups} stableSides={client} referencePhotos={props.showDimensions?undefined:props.referencePhotos}/>}
  {ready&&props.cut&&<InspectionCutPlane groups={groups} visible={props.visible} cut={props.cut}/>}
  {ready&&props.study&&<StudyClock study={props.study} active={active} reduced={reducedPreference}/>}
  {ready&&<ChapterPlayback chapter={props.chapter} active={active} reduced={reduced} skip={skip} onPlaying={setChapterPlaying}/>}
  {ready&&<Controls groups={groups} settings={settings} signature={signature} active={active} reduced={reduced} onMoving={setMoving} onIntro={setIntro} onCancel={()=>setSkip(n=>n+1)} skip={skip}/>}<WatchContext onError={props.onError}/>
 </Canvas>{(intro||chapterPlaying)&&<button type="button" className="studio-skip" onClick={()=>setSkip(n=>n+1)}>Omitir animación</button>}</div></GraphicsBoundary>;
}
