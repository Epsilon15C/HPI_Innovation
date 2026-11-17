import {highlightPiece} from './pieceHighlight';
import {useThree} from '@react-three/fiber';
import {referenceMechanical} from './referenceMechanical';
import type {CylinderReferenceId} from '../../../shared/cylinder-reference';
import {useEffect,useLayoutEffect,useMemo} from 'react';
import {mechanicalDetails,disposeMechanical} from './studioMechanical';
import {Html,Line} from '@react-three/drei';
import type {BasicPiece} from '../../../shared/cylinder-viewer';
import {studioDimensions,studioProfile} from '../../../shared/inspection-studio';
export function StudioDetails({family,opacity,interior=false,model,selected=false}:{family:BasicPiece;opacity:number;interior?:boolean;model?:CylinderReferenceId;selected?:boolean}){
 const details=useMemo(()=>(model?referenceMechanical(family,opacity,interior):null)||mechanicalDetails(family,studioProfile(family),interior?Math.PI:Math.PI*2,opacity),[family,opacity,interior,model]);
 const {invalidate}=useThree();
 useLayoutEffect(()=>{const restore=highlightPiece(details,selected);invalidate();return restore;},[details,selected,invalidate]);
 useEffect(()=>()=>disposeMechanical(details),[details]);
 return <primitive object={details} dispose={null}/>;
}
export function StudioMeasures({family,values,units}:{family:BasicPiece;values?:Record<string,string>;units?:Record<string,string>}){
 const dimensions=studioDimensions(family,values,units);
 return <group>{dimensions.readings.map(row=><group key={row.key}><Line points={[row.start,row.end]} color={row.invalid?'#c94444':'#145b68'} lineWidth={1}/>{[row.start,row.end].map((p,i)=><Line key={i} points={[[p[0]-.045,p[1]-.045,p[2]],[p[0]+.045,p[1]+.045,p[2]]]} color={row.invalid?'#c94444':'#145b68'} lineWidth={1.5}/>)}<Html position={(/^A[24]$|^B/.test(row.key)||(['tapa','piston'].includes(family)&&row.key==='C'))?row.start:row.end} center zIndexRange={[7,0]} style={{pointerEvents:'none'}}><span className={'studio-measure'+(row.invalid?' invalid':'')} data-dimension-key={row.key} title={row.label+(row.message?' · '+row.message:'')}><b>{row.key}</b><span>{row.label.includes('Ø')?'Ø ':''}{row.value}{row.unit?' '+row.unit:''}</span></span></Html></group>)}</group>;
}
