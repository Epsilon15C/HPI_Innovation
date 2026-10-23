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
 camisa:{width:684,height:183,note:'',labels:labels([['A1',120,121],['A2',164,121],['A3',210,122],['A4',260,122],['B',78,121],['C',34,121],['D',187,54],['E',189,35],['F',357,70],['G',361,155],['H',652,115],['I',591,117]])},
 vastago:{width:694,height:166,note:'',labels:labels([['A1',112,99],['A2',158,99],['A3',211,99],['A4',260,99],['B1',67,67],['B2',73,119],['C',33,99],['F',386,43],['G',390,135],['H',682,107],['I',620,108]])},
 intermedio:{width:573,height:207,note:'',labels:labels([['A',563,99],['B',15,98],['C',307,7],['D',248,123],['E',274,194]])},
 tapa:{width:501,height:273,note:'',labels:labels([['A',85,145],['B',140,145],['C',418,145],['D',264,38]])},
 piston:{width:522,height:280,note:'',labels:labels([['A',88,175],['B',275,175],['C',419,175],['D',259,40]])}
};
export function diagramAnchor(piece:DimensionFamily,key:string){const ref=piece==='camisa'&&key==='B1'?'B':key;return dimensionDiagram[piece].labels.find(label=>label.ref===ref)||null;}

/** New readings use mm. Explicit and historical units are preserved without conversion. */
export function updateDimensionReading(values:Record<string,string>,units:Record<string,string>,key:string,value:string){
 const nextUnits={...units};
 if(!values[key]?.trim()&&value.trim()&&units[key]===undefined)nextUnits[key]='mm';
 return {values:{...values,[key]:value},units:nextUnits};
}
type InlinePosition={x:number;y:number;rotation:number;span:number;fontSize:number;textAnchor:'middle'|'start'};
const inline=(x:number,y:number,rotation=-90,span=96,fontSize=12,textAnchor:'middle'|'start'='middle'):InlinePosition=>({x,y,rotation,span,fontSize,textAnchor});
// Text positions beside the original dimension lines, in source-image pixels. No CAD scale.
const inlinePositions:Record<DimensionFamily,Record<string,InlinePosition>>={
 camisa:{A1:inline(98,124),A2:inline(144,124),A3:inline(190,124),A4:inline(238,124),B1:inline(64,124),B:inline(52,124),C:inline(15,124,-90,94),D:inline(202,55,0,110,12,'start'),E:inline(202,35,0,110,12,'start'),F:inline(377,90,-90,70),G:inline(390,148,-90,64),H:inline(670,118),I:inline(607,119,-90,70)},
 vastago:{A1:inline(133,99,-90,74),A2:inline(180,99,-90,74),A3:inline(234,99,-90,74),A4:inline(281,99,-90,74),B1:inline(70,50,0,90),B2:inline(70,140,0,90),C:inline(16,99,-90,76),F:inline(411,65),G:inline(417,128,-90,70),H:inline(660,107,-90,86),I:inline(637,110,-90,60)},
 tapa:{A:inline(65,145,-90,140,12),B:inline(114,145,-90,84,11),C:inline(455,145,-90,130,12),D:inline(282,39,0,116,12,'start')},
 piston:{A:inline(145,175,-90,155,12),B:inline(316,172,-90,70),C:inline(449,172,-90,94,11),D:inline(285,43,0,110,12,'start')},
 intermedio:{A:inline(548,98,-90,90),B:inline(34,98,-90,78),C:inline(321,10,0,150,9,'start'),D:inline(260,124,0,170,10,'start'),E:inline(286,195,0,170,10,'start')}
};
export function dimensionAnnotations(piece:DimensionFamily,values:Record<string,string>={},units:Record<string,string>={}){
 const diagram=dimensionDiagram[piece];
 const readings=dimensionGroups(piece,values,units).flatMap(group=>group.readings).filter(row=>row.value.trim()&&!/^[-–—]$/.test(row.value.trim())).flatMap(row=>{
  const anchor=diagramAnchor(piece,row.key),position=inlinePositions[piece][row.key];
  if(!anchor||!position)return [];
  const text=(piece==='camisa'&&row.key==='B1'?'B1 · ':'')+(row.symbol?row.symbol:'')+row.value+(row.unit?' '+row.unit:'');
  const chars=Array.from(text),max=Math.max(6,Math.floor(position.span/(position.fontSize*.62))),lines:string[]=[];
  while(chars.length&&lines.length<2){const space=chars.slice(0,max+1).lastIndexOf(' '),length=chars.length>max&&space>=Math.floor(max/2)?space:max;lines.push(chars.splice(0,length).join(''));if(chars[0]===' ')chars.shift();}
  if(chars.length)lines[1]=Array.from(lines[1]).slice(0,max-1).join('')+'…';
  return [{...row,...position,anchor,lines}];
 });
 return {readings,width:diagram.width,height:diagram.height};
}
