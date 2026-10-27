import {useId,useRef,useState} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {Html} from '@react-three/drei';
import * as THREE from 'three';
import {assemblyCurrentCallouts,assemblyPlacement,assessmentFill,assessmentLabel,workAssessmentColors,type AssemblyPart,type AssemblyReference,type AssemblyCalloutAnchor} from '../../../shared/cylinder-viewer';

type Props={references:AssemblyReference[];parts:AssemblyPart[];visible:string[];separation:number;selectedPart:string;selectedPoint:string;placing:boolean;onActivate:(reference:AssemblyReference)=>void;stableSides?:boolean;partGroups?:React.RefObject<Map<string,THREE.Group>>};
export function AssemblyAnnotations(props:Props){
 const {camera,size}=useThree(),[anchors,setAnchors]=useState<AssemblyCalloutAnchor[]>([]),signature=useRef(''),sides=useRef<Record<string,'left'|'right'>>({}),markerId=useId().replace(/[^a-zA-Z0-9_-]/g,'');
 useFrame(()=>{
  const next:AssemblyCalloutAnchor[]=[];
  for(const reference of props.references){const index=props.parts.findIndex(part=>part.id===reference.partId),part=props.parts[index];if(!part||!props.visible.includes(part.id))continue;
   const group=props.partGroups?.current.get(part.id);if(group)group.updateWorldMatrix(true,false);
   const world=group?group.localToWorld(new THREE.Vector3(...reference.position)):new THREE.Vector3(...reference.position).applyEuler(new THREE.Euler(0,0,-Math.PI/2)).add(new THREE.Vector3(...assemblyPlacement(part,index,props.separation))),projected=world.project(camera);
   if(projected.z<-1||projected.z>1)continue;next.push({id:reference.id,x:Math.round((projected.x+1)*size.width/2),y:Math.round((1-projected.y)*size.height/2)});
  }
  if(props.stableSides)for(const label of assemblyCurrentCallouts(next,props.references,props.visible,size.width,size.height,'',sides.current))sides.current[label.id]=label.side;
  const key=JSON.stringify(next);if(key!==signature.current){signature.current=key;setAnchors(next);}
 });
 const selected=props.selectedPoint?'point:'+props.selectedPoint:'piece:'+props.selectedPart,labels=assemblyCurrentCallouts(anchors,props.references,props.visible,size.width,size.height,selected,props.stableSides?sides.current:undefined);
 return <Html fullscreen calculatePosition={(_o,_c,s)=>[s.width/2,s.height/2]} zIndexRange={[8,0]} style={{pointerEvents:'none'}}><div className="assembly-callouts" style={{width:size.width,height:size.height}}>
  <svg width={size.width} height={size.height} aria-hidden="true"><defs>{Object.entries(workAssessmentColors).map(([status,color])=><marker key={status} id={markerId+status} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="userSpaceOnUse"><path d="M0 0 L8 4 L0 8 Z" fill={color}/></marker>)}{props.references.filter(r=>r.levels.length>1).map(r=><pattern key={r.id} id={markerId+"stripe"+props.references.indexOf(r)} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="12" fill={workAssessmentColors[r.levels[0]]}/><rect x="6" width="6" height="12" fill={workAssessmentColors[r.levels[1]]}/></pattern>)}</defs>{labels.map(label=>{const reference=props.references.find(r=>r.id===label.id)!;const x=label.side==='left'?label.x+label.width:label.x,y=label.y+label.height/2;return <path key={label.id} data-reference-line={reference.id} d={`M${x} ${y} L${x+(label.side==='left'?12:-12)} ${y} L${label.anchorX} ${label.anchorY}`} stroke={reference.levels.length>1?`url(#${markerId+"stripe"+props.references.indexOf(reference)})`:workAssessmentColors[reference.status]} strokeWidth={selected===reference.id?2.8:1.8} fill="none" markerEnd={`url(#${markerId+reference.status})`}/>;})}</svg>
  {labels.map(label=>{const reference=props.references.find(r=>r.id===label.id)!;return <button key={reference.id} type="button" className={'assembly-callout'+(selected===reference.id?' selected':'')} data-reference-id={reference.id} data-assessment={reference.status} style={{left:label.x,top:label.y,width:label.width,height:label.height,borderColor:workAssessmentColors[reference.status]}} title={reference.description+' · '+assessmentLabel(reference.levels)} aria-label={reference.description+' · '+assessmentLabel(reference.levels)} aria-pressed={selected===reference.id} disabled={props.placing} onPointerDown={e=>e.stopPropagation()} onClick={e=>{e.stopPropagation();props.onActivate(reference);}}><span>{selected===reference.id?"✓ ":""}{reference.label}</span><small><i style={{background:assessmentFill(reference.levels)}}/>{reference.levels.length>1?"Amarillo + rojo":assessmentLabel(reference.levels)}</small></button>;})}
 </div></Html>;
}
