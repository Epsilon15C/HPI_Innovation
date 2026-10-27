import {Html,Line} from '@react-three/drei';
import type {BasicPiece} from '../../../shared/cylinder-viewer';
import {studioDimensions,studioProfile} from '../../../shared/inspection-studio';
export function StudioDetails({family,opacity}:{family:BasicPiece;opacity:number}){
 const profile=studioProfile(family),min=Math.min(...profile.map(p=>p.axial)),max=Math.max(...profile.map(p=>p.axial)),outer=Math.max(...profile.map(p=>p.radius)),inner=Math.min(...profile.map(p=>p.radius));
 const rings=family==='vastago'?Array.from({length:7},(_,i)=>({y:min+.12+i*.07,r:.255,t:.012,seal:false})):family==='piston'?[{y:min+.23,r:outer-.045,t:.035,seal:true},{y:max-.23,r:outer-.045,t:.035,seal:true}]:[{y:min+.1,r:family==='tapa'?inner+.025:outer-.025,t:.025,seal:true},{y:max-.1,r:outer-.02,t:.018,seal:false}];
 return <group>{rings.map((ring,i)=><mesh key={i} position={[0,ring.y,0]} rotation={[Math.PI/2,0,0]} castShadow receiveShadow><torusGeometry args={[ring.r,ring.t,8,64]}/><meshStandardMaterial color={ring.seal?'#253238':'#becbd0'} metalness={ring.seal?.05:.8} roughness={ring.seal?.75:.24} transparent={opacity<1} opacity={opacity} depthWrite={opacity===1}/></mesh>)}</group>;
}
export function StudioMeasures({family,values,units}:{family:BasicPiece;values?:Record<string,string>;units?:Record<string,string>}){
 const dimensions=studioDimensions(family,values,units);
 return <group>{dimensions.readings.map(row=><group key={row.key}><Line points={[row.start,row.end]} color={row.invalid?'#c94444':'#145b68'} lineWidth={1}/>{[row.start,row.end].map((p,i)=><Line key={i} points={[[p[0]-.045,p[1]-.045,p[2]],[p[0]+.045,p[1]+.045,p[2]]]} color={row.invalid?'#c94444':'#145b68'} lineWidth={1.5}/>)}<Html position={(/^A[24]$|^B/.test(row.key)||(['tapa','piston'].includes(family)&&row.key==='C'))?row.start:row.end} center zIndexRange={[7,0]} style={{pointerEvents:'none'}}><span className={'studio-measure'+(row.invalid?' invalid':'')} data-dimension-key={row.key} title={row.label+(row.message?' · '+row.message:'')}><b>{row.key}</b><span>{row.label.includes('Ø')?'Ø ':''}{row.value}{row.unit?' '+row.unit:''}</span></span></Html></group>)}</group>;
}
