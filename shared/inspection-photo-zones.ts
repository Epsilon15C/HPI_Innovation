import type {BasicPiece,AssemblyVector} from './cylinder-viewer.js';
import type {CylinderReferenceId} from './cylinder-reference.js';
export type PhotoReferenceZone={id:string;label:string;position:AssemblyVector;shot:string};
type Row=[string,string,AssemblyVector,string];
const rows:Record<BasicPiece,Row[]>={
 camisa:[['interior','Interior / bruñido',[.84,-.1,0],'Desde la boca, con luz lateral y un detalle de la superficie.'],['boca','Boca y asiento de tapa',[.94,2.28,0],'Frente completo y detalle del asiento.'],['exterior','Cuerpo exterior',[1.02,.2,0],'Vista lateral del cuerpo completo.'],['ojo','Ojo y caras de anclaje',[.40,-3.1,.28],'Frente del ojo, interior y ambas caras.'],['toma','Toma hidráulica',[0,-.65,1.08],'Frente de la toma y detalle del asiento.']],
 vastago:[['cromado','Superficie cromada',[.33,1.3,0],'Vista longitudinal y detalle con luz rasante.'],['espiga','Espiga y rosca',[.25,-2.3,0],'Vista lateral de rosca y hombro.'],['ojo','Ojo de anclaje',[.40,5.75,.28],'Frente del ojo y detalle del alojamiento.'],['cara-ojo','Caras laterales del ojo',[.58,5.75,.29],'Cada cara lateral, perpendicular al eje del pasador.']],
 tapa:[['alojamientos','Alojamientos de sellos',[.40,2.72,0],'Vista axial del alojamiento escalonado y detalle.'],['taladros','Taladros de fijación',[.998,2.55,.413],'Frente de la brida con todos los taladros visibles.'],['toma','Cara de toma y roscas',[0,2.4,1.35],'Frente de la toma, asiento y cuatro fijaciones.'],['exterior','Brida y cuerpo exterior',[1.22,2.42,0],'Vista oblicua del contorno y espesor de la brida.']],
 piston:[['ranuras','Ranuras de sellos',[.76,-2.4,0],'Vista lateral de ambas ranuras y detalle.'],['cara','Caras del pistón',[.55,-1.64,0],'Cada cara completa, perpendicular al eje del vástago.'],['interior','Alojamiento del vástago',[.33,-2.0,0],'Vista axial del alojamiento central.'],['exterior','Diámetro exterior',[.82,-2.1,0],'Vista lateral del cuerpo y bordes.']],
 intermedio:[['interior','Interior del cuerpo',[.5,0,0],'Vista axial y detalle del diámetro interior.'],['exterior','Exterior del cuerpo',[.78,0,0],'Vista longitudinal completa.'],['alojamientos','Alojamientos y extremos',[.63,1.65,0],'Ambos extremos y detalles de los alojamientos.']]
};
export function photoReferenceZones(family:BasicPiece,model?:CylinderReferenceId):PhotoReferenceZone[]{
 return rows[family].map(([key,label,position,shot])=>{
  const p=[...position] as AssemblyVector;
  if(!model){if(family==='camisa'&&key==='ojo')p.splice(0,3,1.02,-3,0);if(family==='camisa'&&key==='toma')p.splice(0,3,1.02,-.65,0);if(family==='vastago'&&['ojo','cara-ojo'].includes(key))p.splice(0,3,.33,5.7,0);if(family==='tapa'&&key==='toma')p.splice(0,3,.97,2.6,0);}
  return {id:'v1:'+family+':'+key,label,position:p,shot};
 });
}
export function validPhotoReferenceZone(family:BasicPiece,id:string){return typeof id==='string'&&!!rows[family]?.some(([key])=>id==='v1:'+family+':'+key);}
export function photoReferenceLabel(family:BasicPiece,id?:string){return id?photoReferenceZones(family).find(z=>z.id===id)?.label||'':'';}
export const photoReferenceZoneIds=Object.keys(rows).flatMap(family=>photoReferenceZones(family as BasicPiece).map(z=>z.id));
