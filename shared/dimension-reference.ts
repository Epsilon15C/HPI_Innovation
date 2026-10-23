import type {CylinderPiece} from './cylinder-viewer';
export type DimensionFamily=CylinderPiece|'intermedio';
export const dimensionNames:Record<DimensionFamily,string>={camisa:'Camisa',vastago:'Vástago',tapa:'Tapa principal',piston:'Pistón',intermedio:'Cuerpo intermedio'};
export const isIntermediate=(name:string)=>/^Cuerpo intermedio(?: [1-9]\d*)?$/.test(name);
export function intermediateNames(values:Record<string,unknown>={},units:Record<string,unknown>={}){return [...new Set([...Object.keys(values),...Object.keys(units)])].filter(isIntermediate);}

export const multistageCylinder='Cilindro hidráulico telescópico / multietapa';
export function intermediateControls(report:{tipoCilindro?:string;numeroEtapas?:number;dimensiones?:Record<string,unknown>;dimensionUnits?:Record<string,unknown>}){
 const enabled=report.tipoCilindro===multistageCylinder;
 const stages=Math.min(8,Math.max(2,Math.trunc(Number(report.numeroEtapas))||2));
 const capacity=enabled?stages-1:0,all=intermediateNames(report.dimensiones,report.dimensionUnits);
 const index=(name:string)=>name==='Cuerpo intermedio'?1:Number(name.slice('Cuerpo intermedio '.length));
 const names=enabled?all.filter(name=>index(name)<=capacity).sort((a,b)=>index(a)-index(b)).slice(0,capacity):[];
 const candidates=Array.from({length:capacity},(_,i)=>i===0?'Cuerpo intermedio':'Cuerpo intermedio '+(i+1));
 const nextName=names.length<capacity?candidates.find(name=>!all.includes(name))||null:null;
 return {enabled,stages,capacity,names,hidden:all.filter(name=>!names.includes(name)),nextName};
}


type Definition={key:string;name:string;group:string;symbol:''|'Ø'};
export type DimensionReading=Definition&{value:string;unit:string;additional:boolean;label:string};
const item=(key:string,name:string,group:string,symbol:''|'Ø'=''):Definition=>({key,name,group,symbol});
const stations=(name='interior')=>['A1','A2','A3','A4'].map(key=>item(key,name,'diametros','Ø'));
const eye=()=>[item('F','interior de ojo / horquilla','union','Ø'),item('G','interior de cojinete / rótula','union','Ø'),item('H','Ancho de ojo / horquilla','union'),item('I','Longitud entre caras interiores','union')];
const definitions:Record<DimensionFamily,Definition[]>={
 camisa:[...stations(),item('B1','de sellado','cuerpo','Ø'),item('C','exterior','cuerpo','Ø'),item('D','Longitud de bruñido','cuerpo'),item('E','Longitud total','cuerpo'),...eye()],
 vastago:[...stations('de vástago'),item('B1','espiga','cuerpo','Ø'),item('B2','Referencia del esquema','cuerpo'),item('C','Referencia del esquema','cuerpo'),item('D','Longitud de cromado','longitudes'),item('E','Longitud total','longitudes'),...eye()],
 tapa:[item('A','exterior','cuerpo','Ø'),item('B','apoyo de sello principal','cuerpo','Ø'),item('C','de sellado','cuerpo','Ø'),item('D','Longitud total','cuerpo')],
 intermedio:[item('A','exterior cromado','diametros','Ø'),item('B','interior bruñido','diametros','Ø'),item('C','Longitud cromada','longitudes'),item('D','Longitud bruñida','longitudes'),item('E','Longitud total','longitudes'),item('Pestaña de apoyo del sello principal','Pestaña de apoyo del sello principal','otras'),item('Sellado para tapa','de sellado para tapa','otras','Ø'),item('Flexión','Flexión','otras'),item('Diámetro de sellado','de sellado','otras','Ø'),item('Espesor de Cr','Espesor de cromo','otras'),item('Dureza','Dureza','otras')],
 piston:[item('A','exterior','cuerpo','Ø'),item('B','interior','cuerpo','Ø'),item('C','de sellado','cuerpo','Ø'),item('D','Longitud total','cuerpo')]
};
const titles:Record<string,string>={diametros:'Diámetros',cuerpo:'Cuerpo',longitudes:'Longitudes',union:'Cáncamo / horquilla',otras:'Otras medidas',adicionales:'Lecturas adicionales'};
export function dimensionLabel(piece:DimensionFamily,key:string){const definition=definitions[piece].find(row=>row.key===key);return definition?`${key.length<=3?key+' — ':''}${definition.symbol?definition.symbol+' ':''}${definition.name}`:key;}
export function dimensionGroups(piece:DimensionFamily,values:Record<string,string>={},units:Record<string,string>={}){
 const fields=[...definitions[piece]],known=new Set(fields.map(field=>field.key));
 for(const key of new Set([...Object.keys(values),...Object.keys(units)]))if(!known.has(key))fields.push(item(key,key==='B'&&piece==='camisa'?'Referencia B conservada':'Lectura adicional','adicionales'));
 const groups:{id:string;title:string;readings:DimensionReading[]}[]=[];
 for(const definition of fields){let group=groups.find(row=>row.id===definition.group);if(!group){group={id:definition.group,title:titles[definition.group],readings:[]};groups.push(group);}group.readings.push({...definition,value:values[definition.key]??'',unit:units[definition.key]??'',additional:!known.has(definition.key),label:dimensionLabel(piece,definition.key)});}
 return groups;
}

type Diagram={width:number;height:number;note:string;labels:{ref:string;x:number;y:number}[]};
const labels=(rows:[string,number,number][])=>rows.map(([ref,x,y])=>({ref,x,y}));
// Label centres in the original cropped PNG; not measured geometry.
export const dimensionDiagram:Record<DimensionFamily,Diagram>={
 camisa:{width:684,height:183,note:'',labels:labels([['A1',120,121],['A2',164,121],['A3',208,121],['A4',252,121],['B',78,121],['C',34,121],['D',187,54],['E',189,35],['F',357,70],['G',361,155],['H',652,115],['I',591,117]])},
 vastago:{width:694,height:166,note:'',labels:labels([['A1',112,119],['A2',156,119],['A3',198,119],['A4',240,119],['B1',77,65],['B2',76,144],['C',35,113],['F',370,53],['G',368,135],['H',651,111],['I',594,111]])},
 intermedio:{width:573,height:207,note:'',labels:labels([['A',563,99],['B',15,98],['C',307,7],['D',248,123],['E',274,194]])},
 tapa:{width:501,height:273,note:'',labels:labels([['A',85,145],['B',140,145],['C',418,145],['D',264,38]])},
 piston:{width:522,height:280,note:'',labels:labels([['A',66,169],['B',267,171],['C',422,169],['D',275,37]])}
};
export function diagramAnchor(piece:DimensionFamily,key:string){const ref=piece==='camisa'&&key==='B1'?'B':key;return dimensionDiagram[piece].labels.find(label=>label.ref===ref)||null;}

/** New readings use mm. Explicit and historical units are preserved without conversion. */
export function updateDimensionReading(values:Record<string,string>,units:Record<string,string>,key:string,value:string){
 const nextUnits={...units};
 if(!values[key]?.trim()&&value.trim()&&units[key]===undefined)nextUnits[key]='mm';
 return {values:{...values,[key]:value},units:nextUnits};
}
export function dimensionAnnotations(piece:DimensionFamily,values:Record<string,string>={},units:Record<string,string>={}){
 const diagram=dimensionDiagram[piece];
 const readings=dimensionGroups(piece,values,units).flatMap(group=>group.readings).filter(row=>row.value.trim()&&!/^[-–—]$/.test(row.value.trim())).flatMap(row=>{const anchor=diagramAnchor(piece,row.key);return anchor?[{...row,anchor}]:[];});
 const wrap=(text:string)=>{const chars=Array.from(text),lines:string[]=[];while(chars.length)lines.push(chars.splice(0,13).join(''));return lines;};
 const width=112,gap=8,columns=Math.max(1,Math.floor(diagram.width/(width+gap)));
 const callouts:{key:string;value:string;unit:string;symbol:string;label:string;anchor:{ref:string;x:number;y:number};x:number;y:number;width:number;height:number;lines:string[]}[]=[];
 let top=0,bottom=0;
 for(const above of [true,false]){
  const band=readings.filter(row=>(row.anchor.y<diagram.height*.45)===above).sort((a,b)=>a.anchor.x-b.anchor.x||a.key.localeCompare(b.key));
  const rowCount=Math.ceil(band.length/columns);
  const packed=Array.from({length:rowCount},(_,index)=>band.filter((_,i)=>i%rowCount===index).map(row=>({...row,lines:wrap(row.value+(row.unit?' '+row.unit:''))})));
  const rowHeights=packed.map(row=>Math.max(...row.map(item=>28+item.lines.length*14)));
  const height=rowHeights.reduce((total,size)=>total+size+gap,0)+(band.length?16:0);
  if(above)top=height;else bottom=height;
  let y=above?-height:diagram.height+16;
  for(let index=0;index<packed.length;index++){
   const row=packed[index],positions=row.map(item=>Math.max(0,Math.min(diagram.width-width,item.anchor.x-width/2)));
   for(let i=1;i<positions.length;i++)positions[i]=Math.max(positions[i],positions[i-1]+width+gap);
   for(let i=positions.length-1;i>=0;i--)positions[i]=Math.min(positions[i],i===positions.length-1?diagram.width-width:positions[i+1]-width-gap);
   row.forEach((item,i)=>callouts.push({key:item.key,value:item.value,unit:item.unit,symbol:item.symbol,label:item.label,anchor:item.anchor,x:positions[i],y,width,height:rowHeights[index],lines:item.lines}));
   y+=rowHeights[index]+gap;
  }
 }
 return {callouts,top,bottom,width:diagram.width,height:diagram.height+top+bottom};
}
