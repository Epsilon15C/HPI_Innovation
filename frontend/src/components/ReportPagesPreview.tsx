import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import type {CSSProperties} from 'react';
import type {Evaluation} from '../types/hpi';
import {getMissingRequirements} from '../utils/hpiRules';
import {pageState,pageFingerprint} from '../../../shared/page-progress';
import {originalReportPages} from '../../../shared/original-report-layout';
import {OriginalReportPaper} from './OriginalReportPaper';
import type {OriginalTemplate} from './OriginalReportPaper';
import './report-pages.css';
const wording={red:'Obligatorio pendiente',yellow:'Pendiente de revisión',green:'Revisada y completa'};
const zoomStyle=(zoom:string)=>({'--paper-width':zoom==='width'||zoom==='page'?'100%':594.96*4/3*Number(zoom)/100+'px'} as CSSProperties);
function emptyMessage(page:{kind:string;payload:unknown}){
 if(!['conclusions','work','spares'].includes(page.kind))return '';
 const values=page.payload as (string|{descripcion:string})[];
 if(values.some(value=>(typeof value==='string'?value:value.descripcion).trim()))return '';
 return page.kind==='conclusions'?'Falta completar las conclusiones.':page.kind==='work'?'Falta registrar los trabajos.':'Falta registrar los repuestos.';
}
const emptyNotice=(page:{kind:string;payload:unknown})=>emptyMessage(page)?<p className="preview-empty-note" role="status">{emptyMessage(page)}</p>:null;
function ZoomControl({value,onChange,panel=false}:{value:string;onChange:(value:string)=>void;panel?:boolean}){
 return <label className="preview-zoom-control">Zoom <select aria-label={panel?'Zoom del panel':'Zoom del lector'} value={value} onChange={event=>onChange(event.target.value)}>{panel&&<option value="page">Hoja completa</option>}<option value="width">Ancho de página</option>{['100','125','150','200'].map(zoom=><option key={zoom} value={zoom}>{zoom}%</option>)}</select></label>;
}
export function ReportPagesPreview({current,onUpdate,onLoadOriginal,onHide,onViewReport,activeSection,activeComponentId}:{current:Evaluation;onUpdate:(changes:Partial<Evaluation>)=>void;onLoadOriginal:(report:Evaluation)=>void;onHide:()=>void;onViewReport?:()=>void;activeSection:string;activeComponentId:string}){
 const [template,setTemplate]=useState<OriginalTemplate|null>(null),[templateError,setTemplateError]=useState('');
 useEffect(()=>{const abort=new AbortController();fetch('/api/local/report-template/ot2321',{signal:abort.signal}).then(async response=>{if(!response.ok)throw new Error('No se pudo cargar el formato original.');return response.json();}).then(setTemplate).catch(e=>{if(e.name!=='AbortError')setTemplateError(e.message);});return()=>abort.abort();},[]);
 const missing=getMissingRequirements(current);
 const pages=useMemo(()=>originalReportPages(current).map(p=>({...p,missing:p.kind==='cover'?missing.filter(m=>/^[1-5]\./.test(m)):p.kind==='component'?missing.filter(m=>m.includes(`(#${current.componentesEvaluados.findIndex(c=>c.id===p.componentId)+1}):`)):p.kind==='spares'?missing.filter(m=>m.startsWith('7.')):p.kind==='work'?missing.filter(m=>m.startsWith('8.')):p.kind==='conclusions'?missing.filter(m=>m.startsWith('9.')):[],pending:p.kind==='dimensions'&&!Object.values(current.dimensiones||{}).some(rows=>Object.values(rows).some(v=>String(v).trim()))})),[current]);
 const [selected,setSelected]=useState('cover:0'),[expanded,setExpanded]=useState(false),[allPages,setAllPages]=useState(false),closeButton=useRef<HTMLButtonElement>(null);
 const [panelZoom,setPanelZoom]=useState('page'),[readerZoom,setReaderZoom]=useState('100');
 const panelRef=useRef<HTMLElement>(null);
 useEffect(()=>{const fit=()=>{const panel=panelRef.current;if(panel)panel.style.setProperty('--preview-height',Math.max(240,window.innerHeight-Math.max(16,panel.getBoundingClientRect().top)-16)+'px');};const frame=requestAnimationFrame(fit);window.addEventListener('scroll',fit,{passive:true});window.addEventListener('resize',fit);return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',fit);window.removeEventListener('resize',fit);};},[activeSection,current.id]);
 useEffect(()=>{setSelected(activeSection==='generales'?'cover:0':activeSection==='dimensiones'?'dimensions:0':activeSection==='repuestos'?(activeComponentId==='trabajos'?'work:0':activeComponentId==='conclusiones'?'conclusions:0':'spares:0'):activeSection==='componentes'?(activeComponentId==='recepcion'?'cover:0':'pieza:'+(activeComponentId||current.componentesEvaluados[0]?.id)+':0'):selected);},[activeSection,activeComponentId,current.id]);
 const page=pages.find(p=>p.id===selected)||pages[0],index=pages.findIndex(p=>p.id===page.id),state=pageState(page.missing,page.payload,current.pageReviews?.[page.id],page.pending);
 const templateFingerprint=useMemo(()=>template?pageFingerprint(originalReportPages(template.content).map(p=>p.payload)):null,[template]);
 const currentFingerprint=useMemo(()=>current.sourceDocument?.sha256===template?.sourceSha256?pageFingerprint(pages.map(p=>p.payload)):null,[pages,current.sourceDocument?.sha256,template?.sourceSha256]);
 const sourceUnchanged=!!template&&current.sourceDocument?.sha256===template.sourceSha256&&currentFingerprint===templateFingerprint;
 const downloadDetails=()=>{const value={schemaVersion:1,status:'borrador_pendiente_revision',template:template?.template,source:current.sourceDocument||null,report:current,composition:pages.map((p,i)=>({page:i+1,id:p.id,section:p.kind,componentId:p.componentId,continuation:p.continuation,photoIds:p.photos.map(f=>f.id),blocks:p.blocks,rows:p.rows})),limits:'Composición editable local. No es aprobación ni inferencia de modelo.'};const url=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));const anchor=document.createElement('a');anchor.href=url;anchor.download='HPI-OT-'+current.ot+'-composicion.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 useEffect(()=>{if(!expanded)return;const old=document.activeElement as HTMLElement|null;closeButton.current?.focus();const key=(e:KeyboardEvent)=>{if(e.key==='Escape')setExpanded(false);if(e.key==='Tab'){const modal=document.querySelector('.pages-modal'),items=Array.from(modal?.querySelectorAll<HTMLElement>('button,input,select,summary,[tabindex="0"]')||[]).filter(item=>item.getClientRects().length&&!item.hasAttribute('disabled'));if(items.length){const first=items[0],last=items[items.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}}};document.addEventListener('keydown',key);const overflow=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{document.removeEventListener('keydown',key);document.body.style.overflow=overflow;old?.focus();};},[expanded]);
 const review=(checked:boolean)=>onUpdate({pageReviews:{...current.pageReviews,[page.id]:{checked,fingerprint:pageFingerprint(page.payload),notApplicable:page.pending?current.pageReviews?.[page.id]?.notApplicable:false}}});
 const body=()=> template?<OriginalReportPaper page={page} report={current} template={template} sourceUnchanged={sourceUnchanged}/>:<div className="template-loading">{templateError||'Cargando formato original…'}</div>;
 const controls=()=> <><div className="page-switcher"><button onClick={()=>setSelected(pages[Math.max(0,index-1)].id)} disabled={!index} aria-label="Página anterior">←</button><select aria-label="Página del informe" value={page.id} onChange={e=>setSelected(e.target.value)}>{pages.map((p,i)=><option key={p.id} value={p.id}>{i+1}. {p.title}</option>)}</select><button onClick={()=>setSelected(pages[Math.min(pages.length-1,index+1)].id)} disabled={index===pages.length-1} aria-label="Página siguiente">→</button></div><div className={'page-progress '+state} role="status">{state==='green'?'✓':state==='red'?'!':'●'} {state==='green'&&page.pending&&current.pageReviews?.[page.id]?.notApplicable?'Revisada · No aplica':wording[state]}</div>{page.kind==='dimensions'&&page.pending&&<label className="page-review"><input type="checkbox" checked={!!current.pageReviews?.[page.id]?.notApplicable} onChange={e=>onUpdate({pageReviews:{...current.pageReviews,[page.id]:{checked:e.target.checked,notApplicable:e.target.checked,fingerprint:pageFingerprint(page.payload)}}})}/>Control dimensional no aplica para este informe</label>}<label className="page-review"><input type="checkbox" checked={state==='green'} disabled={page.missing.length>0||!!(page.pending&&!current.pageReviews?.[page.id]?.notApplicable)} onChange={e=>review(e.target.checked)}/>Marcar página revisada</label>{page.missing.length>0&&<details className="page-required"><summary>{page.missing.length} obligatorios por completar</summary><ul>{page.missing.map(m=><li key={m}>{m}</li>)}</ul></details>}</>;
 const navigation=()=> <div className="page-switcher"><button onClick={()=>setSelected(pages[Math.max(0,index-1)].id)} disabled={!index} aria-label="Página anterior">←</button><select aria-label="Página del informe" value={page.id} onChange={e=>setSelected(e.target.value)}>{pages.map((p,i)=><option key={p.id} value={p.id}>{i+1} / {pages.length} · {p.title}</option>)}</select><button onClick={()=>setSelected(pages[Math.min(pages.length-1,index+1)].id)} disabled={index===pages.length-1} aria-label="Página siguiente">→</button></div>;
 return <aside id="report-preview-panel" ref={panelRef} className="right-panel report-pages-panel" aria-label="Vista previa del informe">
   <div className="preview-heading"><h3>Vista previa</h3><div><button onClick={()=>onViewReport?onViewReport():setExpanded(true)}>Ampliar</button><button onClick={onHide} aria-label="Ocultar vista previa">Ocultar</button></div></div>
   {navigation()}
   <div className="preview-reading-tools"><ZoomControl value={panelZoom} onChange={setPanelZoom} panel/></div>
   {emptyNotice(page)}
   <div key={page.id} className={'paper-frame frame-'+state} role="region" aria-label="Área de la vista previa" tabIndex={0} data-zoom={panelZoom} style={zoomStyle(panelZoom)} title={wording[state]}>{body()}</div>
   {expanded&&createPortal(<div className="pages-modal-backdrop"><div className="pages-modal" role="dialog" aria-modal="true" aria-label="Páginas del informe ampliadas">
     <div className="pages-modal-head"><h2>Vista previa · {current.ot?('OT '+current.ot):current.ev}</h2><button ref={closeButton} onClick={()=>setExpanded(false)}>Cerrar páginas</button></div>
     {navigation()}
     <div className="preview-reading-tools"><label className="page-review"><input type="checkbox" checked={allPages} onChange={e=>setAllPages(e.target.checked)}/>Mostrar todas las páginas</label><ZoomControl value={readerZoom} onChange={setReaderZoom}/></div>
     <div key={page.id+':'+allPages} className="preview-reader-viewport" role="region" aria-label="Páginas del informe" tabIndex={0} data-zoom={readerZoom} style={zoomStyle(readerZoom)}>
     {allPages&&template?<div className="all-report-pages">{pages.map((p,i)=><div className="large-paper" key={p.id}><p className="page-number">Página {i+1} de {pages.length} · {p.title}</p>{emptyNotice(p)}<OriginalReportPaper page={p} report={current} template={template} sourceUnchanged={sourceUnchanged}/></div>)}</div>:<div className="large-paper">{emptyNotice(page)}{body()}</div>}
     <details className="preview-options"><summary>Revisión y opciones del informe</summary>{controls()}<div className="preview-source-actions"><button disabled={!template} onClick={()=>template&&onLoadOriginal(template.content)}>Cargar OT 2321 de referencia</button><button onClick={downloadDetails}>JSON de esta composición</button></div></details>
     </div>
   </div></div>,document.body)}
 </aside>;
}
