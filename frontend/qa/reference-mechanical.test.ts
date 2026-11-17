import {studioPlacement,studioProfile} from '../../shared/inspection-studio';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {resolveCylinderReference} from '../../shared/cylinder-reference';
import {referenceMechanical} from '../src/components/referenceMechanical';
import {disposeMechanical} from '../src/components/studioMechanical';
function ray(root:THREE.Group,origin:number[],direction:number[]){root.updateMatrixWorld(true);return new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(...direction).normalize()).intersectObject(root,true);}
test('G1 exact manufacturer and assembly identity; no model/OT guess or mutation',()=>{
 const report={marca:'CATERPILLAR',parte:'155-3653',modelo:'CAT D8T',ot:'anything'},before=JSON.stringify(report);
 assert.equal(resolveCylinderReference(report)?.id,'cat-ripper-1553653-v1');
 assert.equal(resolveCylinderReference({...report,parte:'1553653'})?.id,'cat-ripper-1553653-v1');
 assert.equal(resolveCylinderReference({...report,parte:'155-3652'}),null);
 assert.equal(resolveCylinderReference({...report,marca:'OTRO'}),null);
 assert.equal(resolveCylinderReference({modelo:'CAT D8T',ot:'2323'}),null);
 assert.equal(JSON.stringify(report),before);
});
test('G2 flange has eight real holes and stepped clear rod bore',()=>{
 const root=referenceMechanical('tapa',1,false);assert.ok(root,'Reference head is missing');
 const plate=root.getObjectByName('head-flange');assert.ok(plate,'Missing drilled flange');root.updateMatrixWorld(true);
 for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;assert.equal(ray(root,[Math.cos(a)*1.08,5,Math.sin(a)*1.08],[0,-1,0]).length,0,'Bolt hole is blocked');}
 assert.ok(ray(root,[.79,5,0],[0,-1,0]).length>0,'Flange lost solid material');
 assert.equal(ray(root,[0,5,0],[0,-1,0]).length,0,'Central bore is blocked');
 assert.ok(root.getObjectByName('head-port'),'Missing side port');disposeMechanical(root);
});
test('G2 body and rod have transverse eyes; piston retains empty seal grooves',()=>{
 for(const [family,y] of [['camisa',-3.1],['vastago',5.75]] as const){const root=referenceMechanical(family,1,false);assert.ok(root);assert.equal(ray(root,[0,y,4],[0,0,-1]).length,0,'Eye bore is blocked');assert.ok(ray(root,[.62,y,4],[0,0,-1]).length>0,'Eye wall is missing');disposeMechanical(root);}
 const root=referenceMechanical('piston',1,false);assert.ok(root);assert.equal(root.getObjectByName('seal-band'),undefined,'Unconfirmed installed seals');assert.ok(root.getObjectByName('reference-body'));disposeMechanical(root);
});
test('G3 finite bounded geometry, coherent half section, ghost and disposal',()=>{
 for(const family of ['camisa','vastago','tapa','piston'] as const){const root=referenceMechanical(family,.4,true);assert.ok(root);let meshes=0,disposed=0;root.updateMatrixWorld(true);root.traverse(n=>{if(n instanceof THREE.Mesh){meshes++;const m=n.material as THREE.MeshStandardMaterial;assert.equal(m.opacity,.4);assert.equal(m.depthWrite,false);const a=n.geometry.getAttribute('position');for(let i=0;i<a.count;i++){const p=new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(n.matrixWorld);assert.ok(Number.isFinite(p.x+p.y+p.z));assert.ok(p.x>=-1e-5,'Detail crosses the cut plane');}n.geometry.addEventListener('dispose',()=>disposed++);m.addEventListener('dispose',()=>disposed++);}});assert.ok(meshes>0);const box=new THREE.Box3().setFromObject(root);assert.ok(box.max.y<7&&box.min.y>-4.2);disposeMechanical(root);assert.equal(disposed,meshes*2);}
});

test('G4 assembled piston stays inside barrel and threaded rod overlaps its bore',()=>{const model='cat-ripper-1553653-v1' as const,parts=(['camisa','vastago','tapa','piston'] as const).map(family=>({id:family,family,label:family,offset:[0,0,0] as [number,number,number]})),piston=parts[3],rod=parts[1],pistonOffset=studioPlacement(piston,parts,0,model)[0],rodOffset=studioPlacement(rod,parts,0,model)[0],profile=studioProfile('piston',model),min=Math.min(...profile.map(p=>p.axial))+pistonOffset,max=Math.max(...profile.map(p=>p.axial))+pistonOffset;assert.ok(min>-1.3&&max<2,'Piston outside working barrel');assert.ok(-2.59+rodOffset<max&&-2.09+rodOffset>min,'Rod thread does not meet piston');assert.deepEqual(piston.offset,[0,0,0]);});
