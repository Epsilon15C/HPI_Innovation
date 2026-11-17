import {referenceProfile,referenceAxialBounds,referenceAssemblyShift,type CylinderReferenceId} from './cylinder-reference.js';
import {cylinderPieces,dimensionAnchor,basicPieceNames,type BasicPiece,type AssemblyPart,type AssemblyVector} from './cylinder-viewer.js';
import {dimensionGroups,assessDimensionReadings} from './dimension-reference.js';
export type StudioView='iso'|'side'|'front'|'cut'|'cut-horizontal'|'cross-cut';
export const studioViewDirection=(view:StudioView):AssemblyVector=>view==='cross-cut'?[12,3,3]:view==='cut'||view==='cut-horizontal'?[0,12,3]:view==='front'?[12,.05,.05]:view==='side'?[0,1,12]:[9,6,12];
export function studioProfile(family:BasicPiece,model?:CylinderReferenceId){
 const source=referenceProfile(family,model)||(family==='intermedio'?[{radius:.78,axial:-1.7},{radius:.78,axial:1.7},{radius:.5,axial:1.7},{radius:.5,axial:-1.7},{radius:.78,axial:-1.7}]:cylinderPieces[family].profile);
 const loop=source.slice(0,-1),result:{radius:number;axial:number}[]=[];
 for(let i=0;i<loop.length;i++){const a=loop[(i+loop.length-1)%loop.length],b=loop[i],c=loop[(i+1)%loop.length];for(const n of [a,c]){const d=Math.hypot(n.radius-b.radius,n.axial-b.axial),t=d?Math.min(.028,d*.2)/d:0;result.push({radius:b.radius+(n.radius-b.radius)*t,axial:b.axial+(n.axial-b.axial)*t});}}result.push({...result[0]});return result;
}
export function studioPlacement(part:AssemblyPart,parts:AssemblyPart[],separation:number,model?:CylinderReferenceId):AssemblyVector{
 const lengths=parts.map(p=>{const profile=studioProfile(p.family,model),bounds=referenceAxialBounds(p.family,model);return bounds||{min:Math.min(...profile.map(v=>v.axial)),max:Math.max(...profile.map(v=>v.axial))};}),total=lengths.reduce((n,p)=>n+p.max-p.min+.8,0)-.8;
 let cursor=-total/2;for(let i=0;i<parts.length;i++){const b=lengths[i];if(parts[i].id===part.id)return [part.offset[0]+referenceAssemblyShift(part.family,model)*(1-Math.max(0,Math.min(100,separation))/100)+(cursor-b.min)*Math.max(0,Math.min(100,separation))/100,part.offset[1],part.offset[2]];cursor+=b.max-b.min+.8;}return [part.offset[0]+referenceAssemblyShift(part.family,model),part.offset[1],part.offset[2]];
}
export function studioDimensions(family:BasicPiece,values:Record<string,string>={},units:Record<string,string>={}){
 const profile=studioProfile(family),min=Math.min(...profile.map(p=>p.axial)),max=Math.max(...profile.map(p=>p.axial)),outer=Math.max(...profile.map(p=>p.radius)),inner=Math.min(...profile.map(p=>p.radius)),assessment=assessDimensionReadings(family,values,units),unmapped:string[]=[];
 const readings=dimensionGroups(family,values,units).flatMap(g=>g.readings).flatMap(row=>{if(!row.value.trim()||/^[-–—]$/.test(row.value.trim()))return [];
  let anchor=family==='intermedio'?(['A','B'].includes(row.key)?{axial:0,radius:row.key==='A'?outer:inner,kind:'diameter' as const}:['C','D','E'].includes(row.key)?{axial:0,radius:outer,kind:'length' as const}:null):dimensionAnchor(family,row.key==='B1'&&family==='camisa'?'B':row.key);
  if(family==='vastago'&&['D','E'].includes(row.key))anchor={axial:(min+max)/2,radius:outer,kind:'length'};
  if(!anchor){unmapped.push(row.key);return [];}
  const lengthKey=['C','D','E'].indexOf(row.key),radius=anchor.kind==='length'?outer+.45+Math.max(0,lengthKey)*.42:anchor.radius;
  const start:AssemblyVector=anchor.kind==='diameter'?[-radius,anchor.axial,0]:[radius,min,0],end:AssemblyVector=anchor.kind==='diameter'?[radius,anchor.axial,0]:[radius,max,0];
  return [{key:row.key,label:row.label,value:row.value,unit:row.unit,invalid:assessment[row.key]?.status==='invalid',message:assessment[row.key]?.message||'',start,end}];
 });return {readings,unmapped};
}

export function studioDimensionKey(part:AssemblyPart){return part.family==='intermedio'?(/^Cuerpo intermedio(?: [1-9]\d*)?$/.test(part.label)?part.label:''):basicPieceNames[part.family];}

export const studioViewUp=(view:StudioView):AssemblyVector=>view==='cut'?[1,0,0]:[0,1,0];
