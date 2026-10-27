import geometry from './hpi-report-template.json';
import {dimensionLabel,dimensionNames,type DimensionFamily} from './dimension-reference';
import {dimensionCell} from './original-report-layout';
type Input={dimensiones?:Record<string,Record<string,string>>;dimensionUnits?:Record<string,Record<string,string>>};
export type WordDimensionReading={key:string;label:string;value:string;unit:string;display:string;overflow:boolean};
export type WordDimensionBlock={family:Exclude<DimensionFamily,'intermedio'>;name:string;image:string;readings:WordDimensionReading[]};
const families=['camisa','vastago','tapa','piston'] as const;
const wordValueWidth=(family:typeof families[number],key:string)=>family==='tapa'||family==='piston'?76:/^A[1-4]$/.test(key)?94:key==='B1'||key==='C'?128:45;
export function wordDimensionBlocks(report:Input):WordDimensionBlock[]{
 return families.map(family=>{
  const name=dimensionNames[family];return {family,name,image:'diagram-'+family+'.png',readings:geometry.dimensionFields.filter(field=>field.component===name).map(field=>{
   const value=report.dimensiones?.[name]?.[field.key]??'',unit=report.dimensionUnits?.[name]?.[field.key]??'',formatted=value+(value&&unit?' '+unit:''),cell=dimensionCell(formatted,wordValueWidth(family,field.key));
   return {key:field.key,label:dimensionLabel(family,field.key),value,unit,display:cell.text,overflow:cell.overflow};
  })};
 });
}
const esc=(value:string)=>value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const paragraph=(value:string,bold=false,color='000000',size=16)=>`<w:p><w:pPr><w:snapToGrid w:val="0"/><w:spacing w:before="0" w:after="0" w:line="210" w:lineRule="exact"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial"/><w:sz w:val="${size}"/><w:color w:val="${color}"/>${bold?'<w:b/>':''}</w:rPr><w:t xml:space="preserve">${esc(value)}</w:t></w:r></w:p>`;
const smallBreak='<w:p><w:pPr><w:snapToGrid w:val="0"/><w:spacing w:before="0" w:after="0" w:line="30" w:lineRule="exact"/></w:pPr></w:p>';
const cell=(xml:string,width:number,span=1,fill?:string)=>`<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${span>1?`<w:gridSpan w:val="${span}"/>`:''}<w:vAlign w:val="center"/>${fill?`<w:shd w:fill="${fill}"/>`:''}</w:tcPr>${xml}${xml.endsWith('</w:tbl>')?smallBreak:''}</w:tc>`;
const row=(cells:string[])=>`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells.join('')}</w:tr>`;
const table=(widths:number[],rows:string[],border=true)=>`<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a,b)=>a+b,0)}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:tblBorders>${['top','left','bottom','right','insideH','insideV'].map(edge=>`<w:${edge} w:val="${border?'single':'nil'}" w:sz="4" w:color="7B9298"/>`).join('')}</w:tblBorders><w:tblCellMar><w:top w:w="20" w:type="dxa"/><w:bottom w:w="20" w:type="dxa"/><w:left w:w="45" w:type="dxa"/><w:right w:w="45" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${widths.map(width=>`<w:gridCol w:w="${width}"/>`).join('')}</w:tblGrid>${rows.join('')}</w:tbl>`;
type ImageXml=(block:WordDimensionBlock,width:number,height:number)=>Promise<string>;
/** Only the diagrams are images; all labels and measurements remain OOXML text cells. */
export async function wordDimensionsXml(blocks:WordDimensionBlock[],image:ImageXml):Promise<string>{
 const build=async(block:WordDimensionBlock,half=false)=>{
  const width=half?5200:10560,read=(key:string)=>block.readings.find(r=>r.key===key)!;
  const title=row([cell(paragraph(block.name.toLocaleUpperCase('es-PE'),true,'FFFFFF',18),width,half?2:1,'1A7082')]);
  if(half){
   return table([3600,1600],[title,row([cell(await image(block,242,125),width,2)]),...block.readings.map(r=>row([cell(paragraph(r.label),3600),cell(paragraph(r.display),1600)]))]);
  }
  const legend=table([2680,400,980],['F','G','H','I','D','E'].map(key=>{const r=read(key);return row([cell(paragraph(r.label.replace(/^\w+ — /,'')),2680),cell(paragraph(key,true),400),cell(paragraph(r.display),980)]);}));
  const top=table([6500,4060],[row([cell(await image(block,316,87),6500),cell(legend,4060)])],false);
  const stations=table([1760,2200,2200,2200,2200],[row([cell(paragraph(block.family==='camisa'?'Ø interior':'Ø de vástago',true),1760),...['A1','A2','A3','A4'].map(key=>cell(paragraph(key+'  '+read(key).display),2200))])]);
  const lower=table([2640,2640,2640,2640],[row(['B1','C'].flatMap(key=>{const r=read(key);return [cell(paragraph(r.label),2640),cell(paragraph(r.display),2640)];}))]);
  return table([10560],[title,row([cell(top,10560)]),row([cell(stations,10560)]),row([cell(lower,10560)])]);
 };
 if(blocks.length!==4||blocks.some((b,i)=>b.family!==families[i]))throw Error('Faltan bloques del formato dimensional Word');
 const first=await build(blocks[0]),second=await build(blocks[1]),paired=table([5280,5280],[row([cell(await build(blocks[2],true),5280),cell(await build(blocks[3],true),5280)])],false);
 return first+smallBreak+second+smallBreak+paired+smallBreak+(blocks.some(b=>b.readings.some(r=>r.overflow))?paragraph('* Valor completo en la continuación.',false,'000000',16):'');
}
