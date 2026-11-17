import * as THREE from 'three';
export type MechanicalProfile={radius:number;axial:number}[];
export type MechanicalFamily='camisa'|'vastago'|'tapa'|'piston'|'intermedio';
/** Generic manufacturing cues only. Not measured hardware or evidence of damage. Local Y remains the original axis. */
export function mechanicalDetails(family:MechanicalFamily,profile:MechanicalProfile,theta:number,opacity:number){
 const root=new THREE.Group();root.name='schematic-machining';
 const min=Math.min(...profile.map(p=>p.axial)),max=Math.max(...profile.map(p=>p.axial)),outer=Math.max(...profile.map(p=>p.radius)),inner=Math.min(...profile.map(p=>p.radius)),length=max-min;
 const finishes={steel:{color:'#a6b4bc',metalness:.84,roughness:.27},chrome:{color:'#e0e8ed',metalness:.95,roughness:.13},seal:{color:'#263337',metalness:.04,roughness:.82},guide:{color:'#b8a57c',metalness:.48,roughness:.42},section:{color:'#c5bda9',metalness:.45,roughness:.56}};
 function mesh(name:string,geometry:THREE.BufferGeometry,finish:keyof typeof finishes){const m=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({...finishes[finish],side:THREE.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity===1}));m.name=name;m.castShadow=opacity===1;m.receiveShadow=true;root.add(m);return m;}
 function band(name:string,y:number,width:number,lo:number,hi:number,finish:keyof typeof finishes){
  const a=Math.max(min,y-width/2),b=Math.min(max,y+width/2),bevel=Math.min(.014,(b-a)/4,(hi-lo)/4);
  const points=[[lo,a],[hi-bevel,a],[hi,a+bevel],[hi,b-bevel],[hi-bevel,b],[lo,b],[lo,a]].map(([x,y])=>new THREE.Vector2(x,y));
  return mesh(name,new THREE.LatheGeometry(points,96,0,theta),finish);
 }
 if(family==='vastago'){
  const threadRadius=Math.min(outer*.77,.255),threadLength=Math.min(.42,length*.15),start=min+.04;
  class Thread extends THREE.Curve<THREE.Vector3>{constructor(){super();}getPoint(t:number,target=new THREE.Vector3()){const angle=t*Math.PI*16;return target.set(Math.sin(angle)*threadRadius,start+t*threadLength,Math.cos(angle)*threadRadius);}}
  mesh('schematic-thread',new THREE.TubeGeometry(new Thread(),160,.009,5,false),'steel');
  band('machined-shoulder',min+length*.07,.045,outer*.95,outer+.004,'chrome');
 }else if(family==='piston'){
  for(const t of [.24,.76])band('seal-band',min+length*t,Math.min(.12,length*.13),outer-.065,outer+.006,'seal');
  band('guide-band',min+length*.5,Math.min(.16,length*.18),outer-.015,outer+.008,'guide');
 }else{
  for(const y of [min+Math.min(.08,length*.1),max-Math.min(.08,length*.1)])band('machined-collar',y,Math.min(.14,length*.16),inner,outer+.012,'steel');
  if(family==='tapa')band('seal-band',min+length*.62,Math.min(.09,length*.12),inner+.002,inner+.035,'seal');
  if(family==='intermedio')band('seal-band',max-Math.min(.22,length*.2),Math.min(.09,length*.08),inner+.002,inner+.032,'seal');
 }
 if(family==='tapa'||family==='piston'){
  const face=profile.filter(p=>p.axial>=max-.02),faceOuter=Math.max(...face.map(p=>p.radius)),faceInner=Math.min(...face.map(p=>p.radius));
  for(const t of [.28,.55,.8]){const radius=faceInner+(faceOuter-faceInner)*t;band('face-machining',max-.006,.005,radius-.003,radius+.003,'chrome');}
 }
 if(theta<Math.PI*2-.0001){const shape=new THREE.Shape();shape.moveTo(profile[0].radius,profile[0].axial);for(const p of profile.slice(1))shape.lineTo(p.radius,p.axial);shape.closePath();for(const angle of [0,theta]){const face=mesh('section-face',new THREE.ShapeGeometry(shape),'section');face.rotation.y=angle-Math.PI/2;}}
 return root;
}
export function disposeMechanical(root:THREE.Group){root.traverse(node=>{if(node instanceof THREE.Mesh){node.geometry.dispose();for(const m of Array.isArray(node.material)?node.material:[node.material])m.dispose();}});}
