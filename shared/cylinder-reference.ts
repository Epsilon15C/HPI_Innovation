import type {BasicPiece,ProfilePoint} from './cylinder-viewer.js';
export type CylinderReferenceId='cat-ripper-1553653-v1';
export type CylinderReference={id:CylinderReferenceId;label:string;sourceUrl:string;guideUrl:string;basis:'photo-reference';scale:'schematic'};
const catalog:readonly (CylinderReference&{manufacturers:readonly string[];assemblyNumbers:readonly string[]})[]=[
 {id:'cat-ripper-1553653-v1',label:'Cilindro 155-3653',sourceUrl:'https://parts.cat.com/en/catcorp/product/155-3653',guideUrl:'https://thompsontractor.com/wp-content/uploads/2021/05/D8T-Dozer-Parts-Reference-Guide.pdf',basis:'photo-reference',scale:'schematic',manufacturers:['CATERPILLAR','CAT'],assemblyNumbers:['1553653']}
];
export function resolveCylinderReference(report:{marca?:string;parte?:string;modelo?:string;ot?:string}):CylinderReference|null{
 const maker=(report.marca||'').trim().toUpperCase(),number=(report.parte||'').trim().replace(/[\s-]/g,'');
 const found=catalog.find(entry=>entry.manufacturers.includes(maker)&&entry.assemblyNumbers.includes(number));
 return found?{id:found.id,label:found.label,sourceUrl:found.sourceUrl,guideUrl:found.guideUrl,basis:found.basis,scale:found.scale}:null;
}
/** Illustrative shape proportions. Never derive units or a manufacturing model from these numbers. */
export function referenceProfile(family:BasicPiece,id?:CylinderReferenceId):ProfilePoint[]|null{
 if(id!=='cat-ripper-1553653-v1'||family==='intermedio')return null;
 const points:Record<Exclude<BasicPiece,'intermedio'>,number[][]>={
  camisa:[[-1.5,1.02],[2.02,1.02],[2.02,.85],[-1.3,.85],[-1.3,0],[-1.5,0],[-1.5,1.02]],
  vastago:[[-2.6,.25],[-2.05,.25],[-2.05,.33],[5.04,.33],[5.04,0],[-2.6,0],[-2.6,.25]],
  tapa:[[1.95,.84],[2.3,.84],[2.3,.67],[2.9,.67],[2.9,.40],[2.77,.40],[2.77,.36],[2.5,.36],[2.5,.43],[2.37,.43],[2.37,.36],[2.17,.36],[2.17,.40],[1.95,.40],[1.95,.84]],
  piston:[[-2.6,.83],[-2.5,.83],[-2.5,.70],[-2.34,.70],[-2.34,.81],[-1.92,.81],[-1.92,.70],[-1.76,.70],[-1.76,.83],[-1.6,.83],[-1.6,.71],[-1.68,.51],[-1.78,.33],[-2.42,.33],[-2.5,.51],[-2.6,.71],[-2.6,.83]]
 };
 return points[family].map(([axial,radius])=>({axial,radius}));
}
export function referenceAxialBounds(family:BasicPiece,id?:CylinderReferenceId){
 if(id!=='cat-ripper-1553653-v1')return null;
 return family==='camisa'?{min:-3.88,max:2.3}:family==='vastago'?{min:-2.6,max:6.53}:family==='tapa'?{min:1.95,max:2.9}:null;
}

/** Illustrative assembled pose; independent from saved offsets and measurement values. */
export function referenceAssemblyShift(family:BasicPiece,id?:CylinderReferenceId){return id==='cat-ripper-1553653-v1'&&['vastago','piston'].includes(family)?1.5:0;}
