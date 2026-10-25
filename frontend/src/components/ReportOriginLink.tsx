import {useEffect,useRef,useState} from 'react';
import {ManagementEditor} from './ManagementEditor';
import {ragRequest} from '../services/rag';
type Report={id:string;revision:number;sourceId?:string|null;sourceFilename?:string|null;editingStatus?:string};
type Preview={id:string;documentCode:string;revision:number;editingStatus:string;previewSha256:string;current:{sourceId:string;filename:string}|null;unresolved:boolean;candidates:{sourceId:string;filename:string;distinctPhotos:number;photoCount:number;pages:number[]}[]};
export function ReportOriginLink({token,report,onLinked}:{token:string;report:Report;onLinked:()=>Promise<void>}){
 const [preview,setPreview]=useState<Preview|null>(null),[selected,setSelected]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const identity=useRef({id:report.id,token});identity.current={id:report.id,token};
 const epoch=useRef(0),mounted=useRef(true),controller=useRef<AbortController|null>(null),trigger=useRef<HTMLButtonElement>(null);
 useEffect(()=>{mounted.current=true;epoch.current++;controller.current?.abort();setPreview(null);setSelected('');setError('');setBusy(false);return()=>{mounted.current=false;epoch.current++;controller.current?.abort();};},[token,report.id,report.revision]);
 const open=async()=>{controller.current?.abort();const abort=new AbortController(),request=++epoch.current;controller.current=abort;setBusy(true);setError('');try{const value=await ragRequest<Preview>('admin/retrieval-reports/'+encodeURIComponent(report.id)+'/origin-preview',token,undefined,undefined,abort.signal);if(mounted.current&&request===epoch.current){setPreview(value);setSelected(value.candidates.length===1?value.candidates[0].sourceId:'');}}catch(e){if(!abort.signal.aborted&&mounted.current&&request===epoch.current)setError((e as Error).message);}finally{if(mounted.current&&request===epoch.current)setBusy(false);}};
 const close=()=>{setPreview(null);const closing={id:report.id,token};requestAnimationFrame(()=>{if(mounted.current&&identity.current.id===closing.id&&identity.current.token===closing.token)trigger.current?.focus();});};
 const canLink=preview&&!preview.current&&!preview.unresolved&&preview.editingStatus!=='finalizado'&&preview.candidates.length>0;
 return <div className="rag-report-origin"><div className="rag-result-heading"><span>{report.sourceFilename?'Origen: '+report.sourceFilename:report.sourceId?'Vínculo de origen sin resolver':'Origen sin vincular'}</span><button ref={trigger} className="outline" disabled={busy} onClick={()=>void open()}>{busy?'Comprobando…':report.sourceId?'Revisar origen':'Vincular documento'}</button></div>{error&&<p role="alert">{error} <button className="outline" disabled={busy} onClick={()=>void open()}>Reintentar</button></p>}
  {preview&&<ManagementEditor title="Documento de origen" saveLabel={canLink?'Vincular documento':'Cerrar'} saveDisabled={!!canLink&&!selected} onClose={close} onSave={async()=>{
   if(!canLink)return;const request=epoch.current;
   await ragRequest('admin/retrieval-reports/'+encodeURIComponent(preview.id)+'/origin-link',token,{expectedRevision:preview.revision,sourceId:selected,previewSha256:preview.previewSha256});
   if(mounted.current&&request===epoch.current)await onLinked();
  }}><strong>{preview.documentCode} · V{preview.revision}</strong>
   {preview.current?<p>Origen: {preview.current.filename}</p>:preview.unresolved?<p>El vínculo anterior requiere revisión antes de reemplazarlo.</p>:<><p>Coincidencias exactas de fotos. Revisa el documento antes de vincularlo.</p>{!preview.candidates.length&&<p>No hay coincidencias exactas. El origen sigue sin vincular.</p>}<div className="rag-origin-candidates">{preview.candidates.map(candidate=><label className="rag-origin-candidate" key={candidate.sourceId}><input type="radio" name="origin-source" value={candidate.sourceId} checked={selected===candidate.sourceId} disabled={!canLink} onChange={()=>setSelected(candidate.sourceId)}/><span><strong>{candidate.filename}</strong><small>{candidate.distinctPhotos} {candidate.distinctPhotos===1?'imagen':'imágenes'}{candidate.photoCount!==candidate.distinctPhotos?' en '+candidate.photoCount+' fotos':''}{candidate.pages.length?' · '+(candidate.pages.length===1?'página ':'páginas ')+candidate.pages.join(', '):''}</small></span></label>)}</div>{preview.editingStatus==='finalizado'?<p>El informe está finalizado. Usa Volver a editar antes de cambiar su origen.</p>:!!preview.candidates.length&&<p>Se guardará una nueva versión. Sus fotos y textos se conservan.</p>}</>}
  </ManagementEditor>}
 </div>;
}
