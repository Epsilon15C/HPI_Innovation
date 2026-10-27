// Copy only header facts; photographs and diagnoses stay with their evaluation.
export function workOrderFromSource(source:any,verifiedHeader?:Record<string,unknown>){
 const h=source.report.content.header,m=source.metadata||{};
 const text=(value:unknown)=>value===null||value===undefined?'':String(value);
 const header={cliente:text(h.cliente),fecha:text(m.evaluation_date),atencion:text(h.atencion),referencia:text(h.referencia),guia:text(h.guia),descripcion:text(h.component_description),marca:text(h.component_brand),modelo:text(h.component_model),serie:text(h.component_serial),parte:text(h.part_number),horas:text(h.component_hours),aplicacion:text(h.application),maquinaDescripcion:text(h.machine_description),maquinaMarca:text(h.machine_brand),maquinaModelo:text(h.machine_model),maquinaSerie:text(h.machine_serial),horometro:text(h.machine_hours)};
 const page=source.pages?.find((p:any)=>p.page===1),literal=String(page?.text||'');
 const references:Record<string,{sourceId:string;page:number;startOffset:number;endOffset:number;text:string}>={};
 const section=(start:RegExp,end:RegExp)=>{const a=start.exec(literal);if(!a)return null;const from=a.index+a[0].length,b=end.exec(literal.slice(from));return {from,text:literal.slice(from,b?from+b.index:literal.length)};};
 const general=section(/1\.\s*DATOS\s+GENERALES/iu,/2\.\s*DATOS\s+DEL\s+COMPONENTE/iu);
 const component=section(/2\.\s*DATOS\s+DEL\s+COMPONENTE/iu,/3\.\s*DATOS\s+DE\s+LA\s+M[ÁA]QUINA/iu);
 const machine=section(/3\.\s*DATOS\s+DE\s+LA\s+M[ÁA]QUINA/iu,/4\.\s*(RECEPCI[ÓO]N|LLEGADA)/iu);
 const take=(key:keyof typeof header,scope:ReturnType<typeof section>,pattern:string)=>{if(!scope)return;const match=new RegExp(pattern,'idu').exec(scope.text),range=match?.indices?.[1];if(!match||!range)return;const raw=match[1],value=raw.trim();if(!value)return;const startOffset=scope.from+range[0]+raw.length-raw.trimStart().length;header[key]=value;references[key]={sourceId:source.id,page:1,startOffset,endOffset:startOffset+value.length,text:value};};
 take('cliente',general,'Cliente:[ \\t]*([^\\n]*?)[ \\t]+OT[ \\t]*:');
 take('atencion',general,'Atenci[óo]n[ \\t]+Sr\\.?[ \\t]*:[ \\t]*([^\\n]*?)[ \\t]+Fecha[ \\t]+de[ \\t]+evaluaci[óo]n[ \\t]*:');
 take('referencia',general,'Ref\\.[ \\t]*de[ \\t]+cliente:[ \\t]*([^\\n]*?)[ \\t]+N[°ºo]?[ \\t]*gu[ií]a[ \\t]*:');
 take('guia',general,'N[°ºo]?[ \\t]*gu[ií]a[ \\t]*:[ \\t]*([^\\n]*)');
 for(const [scope,prefix] of [[component,''],[machine,'maquina']] as const){
   const keys=prefix?['maquinaDescripcion','maquinaMarca','maquinaModelo','maquinaSerie'] as const:['descripcion','marca','modelo','serie'] as const;
   take(keys[0],scope,'Descripci[óo]n:[ \\t]*([^\\n]*?)[ \\t]+Marca[ \\t]*:');
   take(keys[1],scope,'Marca[ \\t]*:[ \\t]*([^\\n]*)');
   take(keys[2],scope,'Modelo:[ \\t]*([^\\n]*?)[ \\t]+N[°ºo]?[ \\t]*serie[ \\t]*:');
   take(keys[3],scope,'N[°ºo]?[ \\t]*serie[ \\t]*:[ \\t]*([^\\n]*)');
 }
 take('parte',component,'N[°ºo]?[ \\t]*Parte:[ \\t]*([^\\n]*?)[ \\t]+Horas[ \\t]+de[ \\t]+trabajo[ \\t]*:');
 take('horas',component,'Horas[ \\t]+de[ \\t]+trabajo[ \\t]*:[ \\t]*([^\\n]*)');
 take('aplicacion',component,'Aplicaci[óo]n[ \\t]*:[ \\t]*([^\\n]*)');
 take('horometro',machine,'Hor[óo]metro[ \\t]*:[ \\t]*([^\\n]*)');
 if(verifiedHeader)for(const key of Object.keys(header) as (keyof typeof header)[])if(verifiedHeader[key]!==undefined)header[key]=text(verifiedHeader[key]);
 const code=String(source.report.ot).trim(),name=[header.descripcion||'Informe por identificar',header.modelo].filter(Boolean).join(' · ');
 return {code,name,nameGenerated:true,header,references};
}
