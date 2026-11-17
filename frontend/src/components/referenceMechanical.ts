import * as THREE from 'three';
import type {MechanicalFamily} from './studioMechanical';
import {studioProfile} from '../../../shared/inspection-studio';
const finishes={
 paint:{color:'#c7a543',metalness:.25,roughness:.44},steel:{color:'#b5bfc1',metalness:.82,roughness:.28},
 chrome:{color:'#e2e8ea',metalness:.95,roughness:.16},piston:{color:'#a9aea9',metalness:.8,roughness:.36},
 recess:{color:'#64747a',metalness:.68,roughness:.4}
};
type Finish=keyof typeof finishes;
/** Photo-referenced proportions for the 155-3653 family. No damage, tolerances or hidden fluid passages inferred. */
export function referenceMechanical(family:MechanicalFamily,opacity:number,interior:boolean):THREE.Group|null{
 if(family==='intermedio')return null;
 const root=new THREE.Group();root.name='reference-1553653';root.userData.referenceVersion='cat-ripper-1553653-v1';
 function mesh(name:string,geometry:THREE.BufferGeometry,finish:Finish){
  const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({...finishes[finish],side:THREE.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity===1}));
  m.name=name;m.castShadow=opacity===1;m.receiveShadow=true;root.add(m);return m;
 }
 function hole(shape:THREE.Shape,x:number,y:number,r:number){const path=new THREE.Path();path.absarc(x,y,r,0,Math.PI*2,true);shape.holes.push(path);}
 function extrude(name:string,shape:THREE.Shape,depth:number,finish:Finish){return mesh(name,new THREE.ExtrudeGeometry(shape,{depth,steps:1,curveSegments:36,bevelEnabled:true,bevelSegments:2,bevelSize:.008,bevelThickness:.008}),finish);}
 function polygon(points:number[][]){const s=new THREE.Shape();s.moveTo(points[0][0],points[0][1]);for(const p of points.slice(1))s.lineTo(p[0],p[1]);s.closePath();return s;}
 function flange(name:string,bore:number,from:number,to:number){
  const shape=polygon(Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return [Math.cos(a)*1.35,Math.sin(a)*1.35];}));
  hole(shape,0,0,bore);
  for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;hole(shape,Math.cos(a)*1.08,Math.sin(a)*1.08,.135);}
  const m=extrude(name,shape,to-from,'paint');m.rotation.x=Math.PI/2;m.position.y=to;return m;
 }
 function eye(y:number){
  const shape=new THREE.Shape();shape.absarc(0,y,.78,0,Math.PI*2,false);hole(shape,0,y,.42);
  const m=extrude('transverse-eye',shape,.56,'paint');m.position.z=-.28;
  const liner=new THREE.Shape();liner.absarc(0,y,.422,0,Math.PI*2,false);hole(liner,0,y,.395);
  const sleeve=extrude('eye-bushing',liner,.57,'steel');sleeve.position.z=-.285;
 }
 const profile=studioProfile(family,'cat-ripper-1553653-v1');
 mesh('reference-body',new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(p.radius,p.axial)),96),family==='vastago'?'chrome':family==='piston'?'piston':family==='tapa'?'steel':'paint');
 if(family==='tapa'){
  flange('head-flange',.655,2.3,2.55);
  const shape=polygon([[-.35,-.23],[.35,-.23],[.35,.23],[-.35,.23]]);hole(shape,0,0,.105);
  for(const x of [-.23,.23])for(const y of [-.145,.145])hole(shape,x,y,.045);
  const boss=extrude('head-port',shape,.3,'steel');boss.position.set(0,2.4,1.04);
 }else if(family==='camisa'){
  flange('barrel-flange',.85,2.0,2.3);
  const neck=extrude('barrel-neck',polygon([[-.65,-1.42],[.65,-1.42],[.48,-2.48],[-.48,-2.48]]),.5,'paint');neck.position.z=-.25;eye(-3.1);
  const port=polygon([[-.2,-.15],[.2,-.15],[.2,.15],[-.2,.15]]);hole(port,0,0,.085);
  for(const x of [-.14,.14])hole(port,x,0,.034);
  const block=extrude('barrel-port',port,.15,'steel');block.rotation.x=-Math.PI/2;block.position.set(0,-.65,1.0);
 }else if(family==='vastago'){
  eye(5.75);
  class Thread extends THREE.Curve<THREE.Vector3>{constructor(){super();}getPoint(t:number,target=new THREE.Vector3()){const angle=t*Math.PI*20;return target.set(Math.sin(angle)*.252,-2.59+t*.5,Math.cos(angle)*.252);}}
  mesh('rod-thread',new THREE.TubeGeometry(new Thread(),180,.007,5,false),'steel');
 }
 root.updateMatrixWorld(true);
 if(interior)root.traverse(node=>{if(node instanceof THREE.Mesh){const geometry=halfSection(node.geometry,node.matrixWorld);node.geometry.dispose();node.geometry=geometry;}});
 return root;
}
/** Clip every triangle in the same part-local half-space, including off-axis features and hole walls. */
function halfSection(source:THREE.BufferGeometry,matrix:THREE.Matrix4){
 const positions=source.getAttribute('position'),normals=source.getAttribute('normal'),index=source.index;
 type Vertex={p:THREE.Vector3;n:THREE.Vector3;d:number};
 const out:number[]=[],normalOut:number[]=[];const count=index?index.count:positions.count;
 function at(i:number):Vertex{const j=index?index.getX(i):i,p=new THREE.Vector3().fromBufferAttribute(positions,j),n=normals?new THREE.Vector3().fromBufferAttribute(normals,j):new THREE.Vector3(0,1,0);return {p,n,d:p.clone().applyMatrix4(matrix).x};}
 function cross(a:Vertex,b:Vertex){const t=a.d/(a.d-b.d);return {p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),d:0};}
 for(let i=0;i<count;i+=3){
  const input=[at(i),at(i+1),at(i+2)],clipped:Vertex[]=[];let prev=input[2];
  for(const next of input){if((prev.d>=0)!==(next.d>=0))clipped.push(cross(prev,next));if(next.d>=0)clipped.push(next);prev=next;}
  for(let j=1;j+1<clipped.length;j++)for(const v of [clipped[0],clipped[j],clipped[j+1]]){out.push(v.p.x,v.p.y,v.p.z);normalOut.push(v.n.x,v.n.y,v.n.z);}
 }
 const result=new THREE.BufferGeometry();result.setAttribute('position',new THREE.Float32BufferAttribute(out,3));result.setAttribute('normal',new THREE.Float32BufferAttribute(normalOut,3));result.computeBoundingBox();result.computeBoundingSphere();return result;
}
