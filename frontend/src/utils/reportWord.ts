import PizZip from 'pizzip';
import type {Evaluation,PhotoItem} from '../types/hpi';
import {wordDimensionsXml} from '../../../shared/word-dimensions';
import {reportHeader,sourceReportHeader} from '../../../shared/report-header';
import {wordReportPlan} from '../../../shared/word-report';
import {photoDisplayRotation} from '../../../shared/photo-presentation';
const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main',REL='http://schemas.openxmlformats.org/package/2006/relationships';
const esc=(v:unknown)=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const p=(text:string,bold=false,size=24)=>text.split('\n').map(line=>`<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="${size<=20?240:320}" w:lineRule="auto"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="${size}"/>${bold?'<w:b/>':''}</w:rPr><w:t xml:space="preserve">${esc(line)}</w:t></w:r></w:p>`).join('');
const cell=(xml:string,width=5200)=>`<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>${xml||'<w:p/>'}</w:tc>`;
const row=(cells:string[])=>`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells.join('')}</w:tr>`;
const table=(rows:string[],border=true)=>`<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(k=>`<w:${k} w:val="${border?'single':'nil'}" w:sz="4" w:color="7B9298"/>`).join('')}</w:tblBorders><w:tblCellMar><w:top w:w="25" w:type="dxa"/><w:bottom w:w="25" w:type="dxa"/></w:tblCellMar></w:tblPr>${rows.join('')}</w:tbl><w:p><w:pPr><w:spacing w:after="0" w:line="40" w:lineRule="exact"/></w:pPr></w:p>`;
const drawing=(id:number,rid:string,cx:number,cy:number,label='Fotografía')=>`<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${id}" name="${label} ${id}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${id}" name="${label} ${id}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`;

export async function generateHpiDocxClient(report:Evaluation,templateUrl='/HPI-OP-F004_plantilla_oficial.docx'):Promise<Blob>{
 const response=await fetch(templateUrl);if(!response.ok)throw new Error('No se pudo cargar la plantilla Word');
 const zip=new PizZip(await response.arrayBuffer()),parser=new DOMParser(),serialize=new XMLSerializer();
 const doc=parser.parseFromString(zip.file('word/document.xml')?.asText()||'','application/xml'),body=doc.getElementsByTagNameNS(W,'body')[0];
 if(!body||doc.querySelector('parsererror'))throw new Error('Plantilla Word inválida');
 const sections=body.getElementsByTagNameNS(W,'sectPr'),section=sections[sections.length-1]?.cloneNode(true) as Element|undefined;if(!section)throw new Error('La plantilla no define página');
 const header=reportHeader(report);
 for(const name of Object.keys(zip.files).filter(name=>/^word\/header\d*\.xml$/.test(name))){
  const xml=parser.parseFromString(zip.file(name)!.asText(),'application/xml');
  for(const cell of Array.from(xml.getElementsByTagNameNS(W,'tc'))){
   const runs=Array.from(cell.getElementsByTagNameNS(W,'t')),text=runs.map(run=>run.textContent||'').join('').trim();
   const value=text===sourceReportHeader.code?header.code:text===sourceReportHeader.date.split('-').reverse().join('/')?header.dateText:undefined;
   if(value!==undefined&&runs.length){runs[0].textContent=value;for(const run of runs.slice(1))run.textContent='';}
  }
  zip.file(name,serialize.serializeToString(xml));
 }
 const sourceTables=Array.from(body.children).filter(el=>el.localName==='tbl');
 const cover=()=>{const tables=sourceTables.slice(0,3).map(el=>el.cloneNode(true) as Element);if(tables.length!==3)throw new Error('La plantilla no contiene las tablas de cabecera');
  const set=(tableIndex:number,rowIndex:number,col:number,value:unknown)=>{const rows=Array.from(tables[tableIndex].children).filter(el=>el.localName==='tr'),cells=Array.from(rows[rowIndex]?.children||[]).filter(el=>el.localName==='tc'),target=cells[col];if(!target)throw new Error('La estructura de la plantilla cambió');for(const node of Array.from(target.children))if(node.localName!=='tcPr')node.remove();const paragraph=parser.parseFromString(`<w:body xmlns:w="${W}">${p(String(value??''),false,20)}</w:body>`,'application/xml');for(const node of Array.from(paragraph.documentElement.childNodes))target.appendChild(doc.importNode(node,true));};
  [[1,1,report.cliente],[1,3,report.ot],[2,1,report.atencion],[2,3,report.fecha.split('-').reverse().join('/')],[3,1,report.referencia],[3,3,report.guia]].forEach(([r,c,v])=>set(0,Number(r),Number(c),v));
  // A template signature or person's name is not proof of review of this report.
  for(const r of [4,5,6])for(const c of [1,3])set(0,r,c,'');
  [[1,1,report.descripcion],[1,3,report.marca],[2,1,report.modelo],[2,3,report.serie],[3,1,report.parte],[3,3,report.horas],[4,1,report.aplicacion]].forEach(([r,c,v])=>set(1,Number(r),Number(c),v));
  [[1,1,report.maquinaDescripcion],[1,3,report.maquinaMarca],[2,1,report.maquinaModelo],[2,3,report.maquinaSerie],[3,1,report.maquinaReferencia||report.referencia],[3,3,report.horometro]].forEach(([r,c,v])=>set(2,Number(r),Number(c),v));
  return tables.map(el=>serialize.serializeToString(el)).join('')+(report.recepcionFoto?.dataUrl?.trim()?p('4. RECEPCIÓN O LLEGADA DEL COMPONENTE',true,20):'');
 };
 const margins=section.getElementsByTagNameNS(W,'pgMar')[0];if(margins)for(const [key,value] of Object.entries({top:'1300',bottom:'1300',left:'500',right:'500'}))margins.setAttributeNS(W,'w:'+key,value);
 const rels=parser.parseFromString(zip.file('word/_rels/document.xml.rels')?.asText()||'','application/xml'),types=parser.parseFromString(zip.file('[Content_Types].xml')?.asText()||'','application/xml');
 if(!Array.from(types.documentElement.children).some(e=>e.getAttribute('Extension')==='png')){const ext=types.createElementNS(types.documentElement.namespaceURI,'Default');ext.setAttribute('Extension','png');ext.setAttribute('ContentType','image/png');types.documentElement.appendChild(ext);}
 let next=1000;
 const photo=async(item:PhotoItem,maxWidth=244,maxHeight=134)=>{
  const url=new URL(item.dataUrl,location.origin);if(!item.dataUrl.startsWith('data:image/')&&(url.origin!==location.origin||!url.pathname.startsWith('/api/local/')))throw new Error('Fotografía fuera del informe local');
  const image=await new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error('No se pudo preparar '+item.nombre));img.src=item.dataUrl;});
  const angle=photoDisplayRotation({...item,naturalWidth:item.naturalWidth||image.naturalWidth,naturalHeight:item.naturalHeight||image.naturalHeight}),swap=angle%180!==0,canvas=document.createElement('canvas');canvas.width=swap?image.naturalHeight:image.naturalWidth;canvas.height=swap?image.naturalWidth:image.naturalHeight;
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('No se pudo preparar la imagen');ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(angle*Math.PI/180);ctx.drawImage(image,-image.naturalWidth/2,-image.naturalHeight/2);
  const id=++next,rid='hpiPhoto'+id,name='hpi-photo-'+id+'.png',scale=Math.min(maxWidth/canvas.width,maxHeight/canvas.height);
  zip.file('word/media/'+name,canvas.toDataURL('image/png').split(',')[1],{base64:true});const rel=rels.createElementNS(REL,'Relationship');rel.setAttribute('Id',rid);rel.setAttribute('Type','http://schemas.openxmlformats.org/officeDocument/2006/relationships/image');rel.setAttribute('Target','media/'+name);rels.documentElement.appendChild(rel);
  const xml=drawing(id,rid,Math.round(canvas.width*scale*12700),Math.round(canvas.height*scale*12700),item.id.startsWith('diagram-')?'Esquema':'Fotografía');canvas.width=1;canvas.height=1;return xml;
 };
 const parts:string[]=[];
 for(const [index,page] of wordReportPlan(report).entries()){
  if(index)parts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');parts.push(p(page.title+(page.continuation&&!/continuación/i.test(page.title)?' · CONTINUACIÓN':''),true));
  if(page.kind==='component'&&!page.continuation){const component=report.componentesEvaluados.find(c=>c.id===page.componentId);if(component?.numeroParte)parts.push(p('N° parte: '+component.numeroParte,false,20));}
  if(page.kind==='cover'&&!page.continuation)parts.push(cover());
  if(page.photos.length){const rows:string[]=[];for(let i=0;i<page.photos.length;i+=2)rows.push(row(await Promise.all(page.photos.slice(i,i+2).map(async item=>cell(await photo(item,page.kind==='cover'?450:244,page.kind==='cover'?230:134))))));parts.push(table(rows,false));}
  if(page.arrivalCaption)parts.push(p(page.arrivalCaption));
  if(page.wordDimensions)parts.push(await wordDimensionsXml(page.wordDimensions,(block,width,height)=>photo({id:'diagram-'+block.family,nombre:'Esquema original de '+block.name,dataUrl:'/api/local/report-template/ot2321/assets/'+block.image,orientationMode:'manual',rotation:0},width,height)));
  if(page.dimensionTable){
   if(page.dimensionTable.image){
    const isTapa=page.dimensionTable.family==='tapa'||/tapa|sobre/i.test(page.dimensionTable.name);
    const imgId=isTapa?'diagram-sobre-tapa':'diagram-intermedio';
    const imgName=isTapa?'Esquema de sobre tapa':'Esquema de cuerpo intermedio';
    const imgUrl=page.dimensionTable.imageSrc||(isTapa?'/control-dim/SOBRE TAPA.png':'/control-dim/CUERPO INTERMEDIO.png');
    parts.push(await photo({id:imgId,nombre:imgName,dataUrl:imgUrl,orientationMode:'manual',rotation:0},isTapa?340:480,isTapa?190:174));
   }
   parts.push(table([row(['Cota','Valor','Unidad'].map((v,i)=>cell(p(v,true,22),[5700,3100,1560][i]))),...page.dimensionTable.rows.map(reading=>row(reading.lines.map((lines,i)=>cell(p(lines.join(''),false,22),[5700,3100,1560][i]))))]));
  }
  if(page.rows.length)parts.push(table([row(['ITEM','DESCRIPCIÓN','N° PARTE','CANT.'].map(v=>cell(p(v,true,20),2600))),...page.rows.map(r=>row(r.lines.map(lines=>cell(p(lines.join(''),false,20),2600))))]));
  for(const block of page.blocks){if(block.label&&block.label!=='•')parts.push(p(block.label,true));if(!block.heading)parts.push(p(block.lines.join('')));}
 }
 const content=parser.parseFromString(`<w:body xmlns:w="${W}">${parts.join('')}</w:body>`,'application/xml');if(content.querySelector('parsererror'))throw new Error('No se pudo componer Word');
 while(body.firstChild)body.removeChild(body.firstChild);for(const node of Array.from(content.documentElement.childNodes))body.appendChild(doc.importNode(node,true));body.appendChild(section);
 zip.file('word/document.xml',serialize.serializeToString(doc));zip.file('word/_rels/document.xml.rels',serialize.serializeToString(rels));zip.file('[Content_Types].xml',serialize.serializeToString(types));
 // Drop template photographs that are no longer referenced by any Word part.
 for(const rel of Array.from(rels.documentElement.children))if(rel.getAttribute('Type')?.endsWith('/image')&&!rel.getAttribute('Id')?.startsWith('hpiPhoto'))rel.remove();
 zip.file('word/_rels/document.xml.rels',serialize.serializeToString(rels));
 const referencedMedia=new Set<string>();for(const [path,file] of Object.entries(zip.files)){if(!path.endsWith('.rels'))continue;const xml=parser.parseFromString(file.asText(),'application/xml');for(const rel of Array.from(xml.documentElement.children)){const target=rel.getAttribute('Target')||'';if(target.startsWith('media/'))referencedMedia.add('word/'+target);else if(target.startsWith('../media/'))referencedMedia.add('word/'+target.slice(3));}}
 for(const path of Object.keys(zip.files))if(path.startsWith('word/media/')&&!path.endsWith('/')&&!referencedMedia.has(path))zip.remove(path);
 const core=parser.parseFromString(zip.file('docProps/core.xml')?.asText()||'','application/xml');
 if(!core.querySelector('parsererror')){
  const dc='http://purl.org/dc/elements/1.1/';
  const setProperty=(key:string,value:string)=>{let node=core.getElementsByTagNameNS(dc,key)[0];if(!node){node=core.createElementNS(dc,'dc:'+key);core.documentElement.appendChild(node);}node.textContent=value;};
  const version=report.savedAt&&report.savedRevision?'V'+String(report.savedRevision).padStart(4,'0'):'SIN-GUARDAR';
  const identity=[report.documentCode||'Informe',version,'OT '+report.ot].join(' · ');
  setProperty('title','Informe técnico '+identity);setProperty('identifier',identity);setProperty('subject',identity);setProperty('creator','HPI Manufacturing');
  zip.file('docProps/core.xml',serialize.serializeToString(core));
 }
 return zip.generate({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'});
}
export function triggerDocxDownload(blob:Blob,name:string){const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
