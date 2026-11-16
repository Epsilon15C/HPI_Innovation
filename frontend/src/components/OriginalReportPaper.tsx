import type {Evaluation} from '../types/hpi';
import type {OriginalPage} from '../../../shared/original-report-layout';
import {reportLines,dimensionCell,dimensionTableWidths,spareTable,reportPhotoGrid,reportPhotoPosition} from '../../../shared/original-report-layout';
import geometry from '../../../shared/hpi-report-template.json';
import {photoImageFrame,photoDisplayRotation} from '../../../shared/photo-presentation';

export type OriginalTemplate={schemaVersion:1;template:string;sourceSha256:string;content:Evaluation;assetsBase:string};
const labels:Record<OriginalPage['kind'],string>={cover:'1.  DATOS GENERALES',component:'5.  DESCRIPCIÓN',dimensions:'6.  CONTROL DIMENSIONAL',spares:'7.  LISTADO DE REPUESTOS',work:'8.  MAQUINADO Y RECUPERACIONES',conclusions:'9.  CONCLUSIONES'};
const numberDate=(value:string)=>/^\d{4}-\d{2}-\d{2}$/.test(value)?value.split('-').reverse().join('/'):value;
export function OriginalReportPaper({page,report,template,sourceUnchanged=false}:{page:OriginalPage;report:Evaluation;template:OriginalTemplate;sourceUnchanged?:boolean}){
 const base=template.assetsBase,first=page.continuation===0,cover=page.kind==='cover'&&first,dims=page.kind==='dimensions'&&first&&!page.dimensionTable;
 const component=report.componentesEvaluados.find(c=>c.id===page.componentId);
 const textLines=(lines:string[],x:number,y:number,size=10,lineHeight=12)=>lines.map((line,i)=><text key={i} x={x} y={y+i*lineHeight} fontSize={size} xmlSpace="preserve">{line.replace(/\n$/,'')}</text>);
 const asset=(name:string,x=0,y=0,width=594.96,height=842.04)=><image href={base+name+'.png'} x={x} y={y} width={width} height={height} preserveAspectRatio="none"/>;
 const photograph=(photo:{dataUrl:string;rotation?:number;naturalWidth?:number;naturalHeight?:number;orientationMode?:string},box:{x:number;y:number;width:number;height:number})=>{const frame=photoImageFrame(box,photoDisplayRotation(photo));return <image href={photo.dataUrl} x={frame.x} y={frame.y} width={frame.width} height={frame.height} preserveAspectRatio="xMidYMid meet" data-photo-rotation={frame.rotation} transform={`rotate(${frame.rotation} ${frame.cx} ${frame.cy})`}/>;};
 return <svg className="original-report-paper" viewBox="0 0 594.96 842.04" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={'Hoja del informe HPI · '+page.title+(page.continuation&&!/continuación/i.test(page.title)?' · continuación':'')} data-page-id={page.id}>
   <title>{page.title} · formato {page.header.code}</title><rect width="594.96" height="842.04" fill="white"/>
   {cover?<>{asset(sourceUnchanged?'source-1':'cover')}{!sourceUnchanged&&<>
     {geometry.coverFields.map(field=>{const value=String(report[field.key as keyof Evaluation]||''),display=field.key==='fecha'?numberDate(value):value,lines=reportLines(display,field.rect[2]-7,10.56);return <text key={field.key} data-field={field.key} x={field.rect[0]+4} y={field.rect[1]+10} fontSize="10.56">{lines.length>1?'Ver continuación':display}</text>;})}
     <path d="M108 193 H285 M390 193 H575" stroke="black" strokeWidth=".5"/>
     {page.showArrival&&report.recepcionFoto&&photograph(report.recepcionFoto,{x:67.3,y:438.75,width:474.35,height:255.75})}
     {page.showArrival&&<text x="297" y="735" textAnchor="middle" fontSize="10.56" fontWeight="bold">{reportLines(report.recepcionComentario||'',450,10.56).length>1?'Ver continuación':report.recepcionComentario||''}</text>}
   </>}{!page.showArrival&&<rect data-omitted-section="arrival" x="15" y="404" width="565" height="349" fill="white"/>}</>:dims?<>{asset(sourceUnchanged?'source-5':'dimensions')}{!sourceUnchanged&&geometry.dimensionFields.map(field=>{const value=report.dimensiones?.[field.component]?.[field.key]||'',cell=dimensionCell(value,field.rect[2]);return <text key={field.component+field.key} data-field={field.component+'.'+field.key} x={field.rect[0]+1} y={field.rect[1]+8} fontSize={cell.fontSize}>{cell.text}<title>{value+(cell.overflow?' · Valor completo en continuación':'')}</title></text>;})}</>:<>
     {asset('header',0,0,594.96,86)}{asset('footer',0,766,594.96,76.04)}
     <rect x="18.6" y="96.9" width="558" height="13.4" fill="#1a7082" stroke="black" strokeWidth=".5"/>
     <text x="41" y="107.2" fontSize="10.56" fontWeight="bold" fill="white">{labels[page.kind]}{page.continuation?' · CONTINUACIÓN':''}</text>
     {page.kind==='component'&&<><rect x="18.6" y="110.3" width="558" height="13.4" fill="#1a7082" stroke="black" strokeWidth=".5"/><text x="20" y="120.7" fontSize="10.56" fontWeight="bold" fill="white">{page.title.toLocaleUpperCase('es-PE')} N° PARTE: {component?.numeroParte||''}</text></>}
     <rect data-content-frame="true" x="18.6" y={page.kind==='component'?123.7:110.3} width="558" height={page.frameHeight} fill="none" stroke="black" strokeWidth=".5"/>
     {page.dimensionTable&&<g data-dimension-table={page.dimensionTable.name}>
       <text x="34" y="139" fontSize="12" fontWeight="bold">{page.dimensionTable.name.toLocaleUpperCase('es-PE')}</text>
       {page.dimensionTable.image&&<image href={page.dimensionTable.imageSrc || (base+'diagram-intermedio.jpeg')} x="42" y="151" width="510" height="175" preserveAspectRatio="xMidYMid meet"/>}
       {['Cota','Valor','Unidad'].map((label,col)=>{const x=38+dimensionTableWidths.slice(0,col).reduce((a,b)=>a+b,0),y=126+(page.dimensionTable!.image?200:28);return <g key={label}><rect x={x} y={y} width={dimensionTableWidths[col]} height="20" fill="#1a7082" stroke="black" strokeWidth=".5"/><text x={x+6} y={y+14} fontSize="11" fontWeight="bold" fill="white">{label}</text></g>;})}
       {page.dimensionTable.rows.map((row,index)=><g key={index} data-dimension-reading={row.key}>{dimensionTableWidths.map((width,col)=>{const x=38+dimensionTableWidths.slice(0,col).reduce((a,b)=>a+b,0),y=126+row.y;return <g key={col}><rect x={x} y={y} width={width} height={row.height} fill={index%2?'#f5f8f9':'white'} stroke="#9baeb4" strokeWidth=".4"/>{textLines(row.lines[col],x+6,y+16,11,15)}</g>;})}</g>)}
     </g>}
     {page.photos.map((photo,i)=>{const {x,y}=reportPhotoPosition(i),{width,height,padding}=reportPhotoGrid;return <g key={photo.id} data-photo-id={photo.id}><rect x={x} y={y} width={width} height={height} fill="white" stroke="#9aa6aa" strokeWidth=".35"/>{photograph(photo,{x:x+padding,y:y+padding,width:width-2*padding,height:height-2*padding})}<title>{photo.nombre}</title></g>;})}
     {page.blocks.map((block,i)=>{const y=126+block.y;if(block.heading)return <g key={block.key}><rect x="18.6" y={y-1} width="558" height="18" fill="#1a7082"/><text x="41" y={y+12} fontSize={block.fontSize} fontWeight="bold" fill="white">{block.label}</text></g>;const bullet=block.label==='•',list=bullet||block.key==='comentario'||block.key==='recomendacion';return <g key={block.key+':'+i} data-text-key={block.key}><text x="24" y={y+12} fontSize={block.fontSize} fontWeight="bold">{bullet?'':block.label}</text>{list&&block.lines.map((line,j)=>(j===0||block.lines[j-1].endsWith('\n'))&&line.trim()?<text key={j} x="36" y={y+28+j*block.lineHeight} fontSize={block.fontSize}>•</text>:null)}{textLines(block.lines,list?55:36,y+28,block.fontSize,block.lineHeight)}</g>;})}
     {page.kind==='spares'&&<g><rect x={spareTable.x} y="128" width={408} height="18" fill="#1a7082" stroke="black" strokeWidth=".5"/>{['ITEM','DESCRIPCIÓN','N° PARTE','CANT.'].map((label,i)=>{const x=spareTable.x+spareTable.widths.slice(0,i).reduce((a,b)=>a+b,0);return <text key={label} x={x+spareTable.widths[i]/2} textAnchor="middle" y="140" fill="white" fontSize="10" fontWeight="bold">{label}</text>;})}{page.rows.map((row,i)=><g key={i} data-spare-item={row.item}>{spareTable.widths.map((width,col)=>{const x=spareTable.x+spareTable.widths.slice(0,col).reduce((a,b)=>a+b,0);return <g key={x}><rect x={x} y={126+row.y} width={width} height={row.height} fill="white" stroke="black" strokeWidth=".5"/>{textLines(row.lines[col],x+4,139+row.y)}</g>;})}</g>)}</g>}
   </>}
   <g data-report-header="true"><rect x="192" y="68.8" width="120" height="13.1" fill="white"/><rect x="315" y="68.8" width="119" height="13.1" fill="white"/>
    <text data-header-field="code" x="251.5" y="79.4" textAnchor="middle" fontSize="10.56">{page.header.code}</text>
    <text data-header-field="date" x="374.4" y="79.4" textAnchor="middle" fontSize="10.56">{page.header.dateText}</text>
   </g>
 </svg>;
}
