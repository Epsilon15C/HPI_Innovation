import {useEffect,useMemo} from 'react';import {useFrame,useThree} from '@react-three/fiber';import * as THREE from 'three';
import {cutPlane,type InspectionCut} from '../../../shared/inspection-views';
export function InspectionCutPlane({groups,visible,cut}:{groups:React.RefObject<Map<string,THREE.Group>>;visible:string[];cut:InspectionCut}){
 const {invalidate}=useThree(),plane=useMemo(()=>new THREE.Plane(),[]),planes=useMemo(()=>cut.enabled?[plane]:null,[cut.enabled,plane]);
 useEffect(()=>{invalidate();},[cut.axis,cut.amount,cut.enabled,visible.join('|'),invalidate]);
 useEffect(()=>()=>{for(const root of groups.current.values())root.traverse(node=>{const material=(node as THREE.Mesh).material;if(material)for(const m of Array.isArray(material)?material:[material]){m.clippingPlanes=null;m.needsUpdate=true;}});},[groups]);
 useFrame(()=>{if(cut.enabled){const box=new THREE.Box3();for(const [id,root] of groups.current)if(visible.includes(id)){root.updateWorldMatrix(true,true);box.union(new THREE.Box3().setFromObject(root));}if(!box.isEmpty()){const value=cutPlane(cut,{min:box.min.toArray() as any,max:box.max.toArray() as any});plane.normal.fromArray(value.normal);plane.constant=value.constant;}}
 for(const root of groups.current.values())root.traverse(node=>{const material=(node as THREE.Mesh).material;if(material)for(const m of Array.isArray(material)?material:[material])if(m.clippingPlanes!==planes){m.clippingPlanes=planes;m.clipShadows=!!planes;m.needsUpdate=true;}});
 },-1.5);return null;
}
