import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {mechanicalDetails,disposeMechanical} from '../src/components/studioMechanical';
const profile=[{radius:1,axial:-2},{radius:1,axial:2},{radius:.7,axial:2},{radius:.7,axial:-2},{radius:1,axial:-2}];
test('mechanical body contains hollow collars and visible cut faces',()=>{
 const root=mechanicalDetails('camisa',profile,Math.PI,1),meshes:THREE.Mesh[]=[];root.traverse(n=>{if(n instanceof THREE.Mesh)meshes.push(n);});
 assert.ok(meshes.length>=4,'Missing machined collars and cut faces');assert.equal(meshes.filter(n=>n.name==='section-face').length,2);
 const collar=meshes.find(n=>n.name==='machined-collar');assert.ok(collar);const attr=collar.geometry.getAttribute('position');for(let i=0;i<attr.count;i++){assert.ok(Number.isFinite(attr.getX(i)+attr.getY(i)+attr.getZ(i)));assert.ok(Math.hypot(attr.getX(i),attr.getZ(i))>=.69,'Collar fills the bore');}
 const bounds=new THREE.Box3().setFromObject(root);assert.ok(bounds.min.y>=-2.001&&bounds.max.y<=2.001,'Detail shifts axial ends');assert.ok(bounds.max.x<=1.05&&bounds.min.x>=-1.05,'Unbounded detail');disposeMechanical(root);
});
test('all families preserve opacity and release each geometry and material',()=>{
 for(const family of ['camisa','vastago','tapa','piston','intermedio'] as const){const root=mechanicalDetails(family,profile,Math.PI*2,.4);let meshes=0,disposed=0;root.traverse(n=>{if(n instanceof THREE.Mesh){meshes++;const m=n.material as THREE.MeshStandardMaterial;assert.equal(m.opacity,.4);assert.equal(m.transparent,true);assert.equal(m.depthWrite,false);n.geometry.addEventListener('dispose',()=>disposed++);m.addEventListener('dispose',()=>disposed++);}});assert.ok(meshes>0);disposeMechanical(root);assert.equal(disposed,meshes*2);}
});
test('full body has no section faces; cut does not retain complete seal rings',()=>{const full=mechanicalDetails('piston',profile,Math.PI*2,1),cut=mechanicalDetails('piston',profile,Math.PI,1);let fullFaces=0;full.traverse(n=>{if(n.name==='section-face')fullFaces++;});assert.equal(fullFaces,0);const rings:THREE.Mesh[]=[];cut.traverse(n=>{if(n instanceof THREE.Mesh&&n.name==='seal-band')rings.push(n);});assert.ok(rings.length>0);assert.ok(rings.every(n=>(n.geometry as THREE.LatheGeometry).parameters.phiLength===Math.PI));disposeMechanical(full);disposeMechanical(cut);});
