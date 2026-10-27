import {useCallback,useEffect,useMemo,useRef,useState,type ComponentProps,type CSSProperties} from 'react';
import type {Evaluation,PhotoItem} from '../types/hpi';
import {OriginalReportPaper,type OriginalTemplate} from '../components/OriginalReportPaper';
import {originalReportPages} from '../../../shared/original-report-layout';
import {peruDateTime} from '../../../shared/calendar-date';
import {clientReportPhotos,clientReportCover,selectClientPhotos,type ClientPhotoEntry} from '../../../shared/client-report-presentation';
import {PageNavigator} from '../components/PageNavigator';
import {ClientPhotoDetail} from './ClientPhotoDetail';
import type {PhotoDetailProps} from '../components/AssemblyViewerCore';
import {photoDisplayRotation,photoImageFrame} from '../../../shared/photo-presentation';
import {ClientDashboard} from './ClientDashboard';
import {deferredComponent,DeferredNotice} from '../components/DeferredFeature';
import {useElementMotion,useTabMotion} from '../components/useReportMotion';
import './client-portal.css';
const Assembly=deferredComponent<ComponentProps<typeof import('../components/AssemblyViewerCore').default>>(()=>import('../components/AssemblyViewerCore'),(props,failed,retry)=><div className={props.embedded?'client-inspection-loading':undefined}><DeferredNotice name="el visor 3D" failed={failed} retry={retry} onClose={props.embedded?undefined:props.onClose}/></div>);
function backQuery(){const params=new URLSearchParams(location.search);params.delete('modo');return params.size?'?'+params:'';}
type Package={preview:boolean;assetBase:string;report:Evaluation;delivery:{revision:number;clientName:string;createdAt?:string;expiresAt?:string};pdfUrl:string|null};
async function json(response:Response){const value=await response.json();if(!response.ok)throw new Error(value.error||'No se pudo abrir el informe');return value;}
function ReportPhoto({entry,onOpen,cover=false}:{entry:ClientPhotoEntry<PhotoItem>;onOpen:(photo:PhotoItem)=>void;cover?:boolean}){
 const frame=photoImageFrame({x:0,y:0,width:420,height:280},photoDisplayRotation(entry.photo));
 return <button className={'client-evidence-photo'+(cover?' client-cover-photo':'')} onClick={()=>onOpen(entry.photo)} aria-label={'Ampliar fotografía de '+entry.componentLabel}>
  <svg viewBox="0 0 420 280" role="img" aria-label={entry.photo.nombre}><image href={entry.photo.dataUrl} x={frame.x} y={frame.y} width={frame.width} height={frame.height} preserveAspectRatio="xMidYMid meet" transform={`rotate(${frame.rotation} ${frame.cx} ${frame.cy})`}/></svg>
  <span>{entry.componentLabel}<span aria-hidden="true">↗</span></span>
 </button>;
}
export function ClientPortal(){return location.pathname.startsWith('/cliente/panel/')?<ClientDashboard/>:<ClientReport/>;}
export function ClientReport({portalId,deliveryId:portalDeliveryId}:{portalId?:string;deliveryId?:string}={}){
 const [data,setData]=useState<Package|null>(null),[error,setError]=useState(''),[tab,setTab]=useState('inspeccion'),[open3d,setOpen3d]=useState(new URLSearchParams(location.search).get('modo')==='3d'),[photo,setPhoto]=useState<PhotoItem|null>(null),[page,setPage]=useState(0),[photoGroup,setPhotoGroup]=useState('');
 const [inspectionFocus,setInspectionFocus]=useState({componentId:'',pointId:''});
 const rememberInspection=useCallback((componentId:string,pointId:string)=>setInspectionFocus(old=>old.componentId===componentId&&old.pointId===pointId?old:{componentId,pointId}),[]);
 const galleryHeading=useRef<HTMLHeadingElement>(null),tabRef=useRef<HTMLElement>(null),paperRef=useRef<HTMLDivElement>(null);
 useTabMotion(tabRef,tab+':'+(data?.delivery.revision||''));
 useElementMotion(paperRef,tab+':'+page);
 useEffect(()=>{const abort=new AbortController();(async()=>{try{
  const token=new URLSearchParams(location.hash.slice(1)).get('entrega'),preview=new URLSearchParams(location.search).get('vista');let deliveryId=location.pathname.match(/^\/cliente\/([a-f0-9-]{36})\/?$/)?.[1];
  if(token){const session=await json(await fetch('/api/client/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token}),signal:abort.signal}));deliveryId=session.deliveryId;history.replaceState(null,'','/cliente/'+deliveryId+'/');}
  if(!preview&&!deliveryId&&!portalId)throw new Error('Abre el enlace de entrega de tu informe.');
  const value=await json(await fetch(portalId?'/api/client-portal/'+portalId+'/deliveries/'+portalDeliveryId+'/report':preview?'/api/local/saved-evaluations/'+encodeURIComponent(preview)+'/client-preview':'/api/client/'+deliveryId+'/report',{signal:abort.signal,cache:'no-store'}));
  if(!abort.signal.aborted)setData(value);
 }catch(e){if(!abort.signal.aborted)setError((e as Error).message);}})();return()=>abort.abort();},[]);
 const report=data?.report,pages=useMemo(()=>report?originalReportPages(report):[],[report]);
 const photos=useMemo(()=>report?clientReportPhotos(report):[],[report]),cover=clientReportCover(photos),shownPhotos=selectClientPhotos(photos,photoGroup);
 const groups=useMemo(()=>Array.from(new Map(photos.map(entry=>[entry.componentId,entry.componentLabel])).entries()),[photos]);
 const template:OriginalTemplate|null=report?{schemaVersion:1,template:'hpi-original',sourceSha256:'',content:report,assetsBase:data!.assetBase}:null;
 const renderDetail=(detail:PhotoDetailProps)=><ClientPhotoDetail key={detail.detailKey} {...detail}/>;
 function openPhotos(componentId:string){setPhotoGroup(componentId);setTab('fotos');requestAnimationFrame(()=>galleryHeading.current?.focus());}
 const title=report?.descripcion||report?.nombreOt||'Informe de evaluación';
 const facts=report?[['Cliente',report.cliente],['Marca / modelo',[report.marca,report.modelo].filter(Boolean).join(' · ')],['Evaluación',report.fecha?.split('-').reverse().join('/')]].filter(([,value])=>value):[];
 return <div className={'client-portal client-report client-inspection-report'+(tab!=='resumen'?' is-inspecting':'')}>
  <header className="client-header"><img src="/cliente/brand/hpi-logo.png" alt="HPI Manufacturing"/><div><span>Informes técnicos</span><strong>{data?.delivery.clientName||'Portal de clientes'}</strong></div>{portalId&&<a className="client-back outline" href={'/cliente/panel/'+portalId+'/'+backQuery()}>Mis informes</a>}{data?.preview&&<span className="client-preview-badge">Vista previa</span>}</header>
  {error?<main className="client-empty"><h1>No se pudo abrir este informe</h1><p role="alert">{error}</p><p>Solicita un enlace vigente a HPI.</p></main>:!report?<main className="client-empty"><p role="status">Abriendo tu informe…</p></main>:<main className="client-main">
   <section className={'client-hero'+(!cover?' without-photo':'')} aria-labelledby="client-report-title">
    <div className="client-identity"><p className="client-eyebrow">Informe de evaluación</p><h1 id="client-report-title">{title}</h1>
     <div className="client-document-line"><strong>OT {report.ot}</strong><span>{report.documentCode} · V{String(data!.delivery.revision).padStart(4,'0')}</span></div>
     {tab==='resumen'&&<dl className="client-report-facts">{facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
     <div className="client-hero-actions">{data?.pdfUrl&&<a className="primary" href={data.pdfUrl} aria-label="Descargar PDF">{tab==='resumen'?'Descargar PDF':'PDF'} <span aria-hidden="true">↓</span></a>}{tab==='resumen'&&<button className="outline" onClick={()=>{setTab('inspeccion');}}>Inspeccionar piezas <span aria-hidden="true">↗</span></button>}</div>
     {tab==='resumen'&&data?.delivery.createdAt&&<p className="client-date">Entregado el {peruDateTime(new Date(data.delivery.createdAt))}</p>}
    </div>{tab==='resumen'&&cover&&<ReportPhoto entry={cover} onOpen={setPhoto} cover/>}
   </section>
   <nav ref={tabRef} className="client-tabs" aria-label="Vista del informe">{[['inspeccion','Inspección'],['resumen','Resumen'],['fotos',`Fotos (${photos.length})`],['paginas',`Informe (${pages.length})`]].map(([id,label])=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{label}</button>)}</nav>
   {tab==='inspeccion'&&<Assembly current={report} assetBase={data!.assetBase} embedded presentation="client" initialComponentId={inspectionFocus.componentId||undefined} initialPointId={inspectionFocus.pointId||undefined} onSelectionChange={rememberInspection} onExpand={()=>setOpen3d(true)} onPhotos={openPhotos} renderDetail={renderDetail} onClose={()=>setTab('resumen')}/>}
   {tab==='resumen'&&<><section className="client-findings" aria-labelledby="client-findings-title"><div className="client-section-heading"><h2 id="client-findings-title">Componentes evaluados</h2><span>{report.componentesEvaluados.length} {report.componentesEvaluados.length===1?'componente':'componentes'}</span></div>
     {report.componentesEvaluados.map((component,index)=>{const entries=selectClientPhotos(photos,component.id);return <article key={component.id} className={'client-component'+(!entries.length?' without-photo':'')}>
       {entries.length>0&&<div className="client-component-evidence"><ReportPhoto entry={entries[0]} onOpen={setPhoto}/>{entries.length>1&&<div className="client-photo-strip">{entries.slice(1,4).map(entry=><ReportPhoto key={entry.key} entry={entry} onOpen={setPhoto}/>)}</div>}</div>}
       <div className="client-component-copy"><div className="client-component-title"><span className="client-section-number">{String(index+1).padStart(2,'0')}</span><h3>{component.tipo}{component.posicion?' · '+component.posicion:''}</h3></div>
        {component.comentario&&<div className="client-observation"><h4>Observación</h4><p>{component.comentario}</p></div>}
        {component.recomendacion&&<div className="client-recommendation"><h4>Recomendación</h4><p>{component.recomendacion}</p></div>}
        {entries.length>0&&<button className="client-text-action" onClick={()=>openPhotos(component.id)}>Ver fotos de esta pieza ({entries.length}) <span aria-hidden="true">→</span></button>}
       </div></article>;})}
    </section>{report.conclusiones.some(line=>line.trim())&&<section className="client-conclusions"><h2>Conclusiones</h2><ul>{report.conclusiones.filter(line=>line.trim()).map((line,i)=><li key={i}>{line}</li>)}</ul></section>}</>}
   {tab==='fotos'&&<section className="client-gallery"><div className="client-gallery-heading"><h2 ref={galleryHeading} tabIndex={-1}>Fotografías</h2><label>Pieza<select aria-label="Filtrar fotografías por pieza" value={photoGroup} onChange={e=>setPhotoGroup(e.target.value)}><option value="">Todas las fotografías</option>{groups.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div><p className="client-photo-count" role="status">{shownPhotos.length} {shownPhotos.length===1?'fotografía':'fotografías'}{photoGroup?' · '+groups.find(([id])=>id===photoGroup)?.[1]:''}</p><div className="client-photo-grid">{shownPhotos.map(entry=><ReportPhoto key={entry.key} entry={entry} onOpen={setPhoto}/>)}</div></section>}
   {tab==='paginas'&&template&&<section className="client-pages"><PageNavigator pages={pages} selectedId={pages[page]?.id||pages[0].id} label="Página del informe del cliente" onSelect={id=>setPage(Math.max(0,pages.findIndex(p=>p.id===id)))}/><div ref={paperRef} className="client-paper" style={{'--paper-width':'100%'} as CSSProperties}><OriginalReportPaper page={pages[page]||pages[0]} report={report} template={template}/></div></section>}
  </main>}
  {open3d&&report&&<Assembly current={report} assetBase={data!.assetBase} presentation="client" initialComponentId={inspectionFocus.componentId||undefined} initialPointId={inspectionFocus.pointId||undefined} onSelectionChange={rememberInspection} renderDetail={renderDetail} onClose={()=>setOpen3d(false)}/>}
  {photo&&<ClientPhotoDetail detailKey={photo.id} photo={photo} onClose={()=>setPhoto(null)}/>}
  <footer className="client-footer">HPI Manufacturing <span>Informe técnico de evaluación</span></footer>
 </div>;
}
