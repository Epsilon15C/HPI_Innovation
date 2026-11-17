import * as THREE from 'three';
/** Temporary selection only: preserve all original material values and evaluation colors. */
export function highlightPiece(root:THREE.Object3D,selected:boolean){
 if(!selected)return ()=>{};
 const meshes:THREE.Mesh[]=[],materials=new Map<THREE.MeshStandardMaterial,{color:THREE.Color;emissive:THREE.Color;intensity:number}>(),outlines:THREE.LineSegments[]=[];
 root.traverse(node=>{if(node instanceof THREE.Mesh)meshes.push(node);});
 for(const mesh of meshes){
  for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material])if(material instanceof THREE.MeshStandardMaterial&&!materials.has(material)){
   materials.set(material,{color:material.color.clone(),emissive:material.emissive.clone(),intensity:material.emissiveIntensity});material.color.lerp(new THREE.Color('#198ba4'),.62);material.emissive.set('#007e91');material.emissiveIntensity=.12;
  }
  const outline=new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry,38),new THREE.LineBasicMaterial({color:'#09637c',transparent:true,opacity:.68}));outline.name='piece-selection-outline';outline.raycast=()=>{};mesh.add(outline);outlines.push(outline);
 }
 let restored=false;return ()=>{if(restored)return;restored=true;for(const [material,before] of materials){material.color.copy(before.color);material.emissive.copy(before.emissive);material.emissiveIntensity=before.intensity;}for(const outline of outlines){outline.removeFromParent();outline.geometry.dispose();(outline.material as THREE.Material).dispose();}};
}
