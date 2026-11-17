import {useMemo,useState} from 'react';
import {inspectionInventory,prepareInspectionAssembly,type InspectionMapping} from '../../../shared/inspection-setup';
import {basicPieceNames,type BasicPiece} from '../../../shared/cylinder-viewer';
import type {Evaluation,EvaluationUpdate} from '../types/hpi';
import {materializeClassification} from '../services/classificationState';
import {DialogFrame} from './DialogFrame';
import './inspection-setup.css';

export function InspectionSetupButton({report,onUpdate}:{report:Evaluation;onUpdate:(patch:EvaluationUpdate)=>void}){
  const [open,setOpen]=useState(false);
  const [message,setMessage]=useState('');
  if(report.savedEditingStatus==='finalizado'||!report.componentesEvaluados.length)return null;
  return <>
    <button type="button" className="outline" onClick={()=>{setMessage('');setOpen(true);}}>Preparar inspección</button>
    {message&&<span role="status" className="inspection-setup-status">{message}</span>}
    {open&&<SetupDialog report={report} onClose={()=>setOpen(false)} onApply={assemblyView=>{
      onUpdate({assemblyView});
      setOpen(false);
      setMessage('Preparación aplicada. Guarda el informe para conservarla.');
    }}/>}
  </>;
}

type Row=InspectionMapping['parts'][number];
function SetupDialog({report,onClose,onApply}:{report:Evaluation;onClose:()=>void;onApply:(assembly:NonNullable<Evaluation['assemblyView']>)=>void}){
  const result=useMemo(()=>{
    try{return {inventory:inspectionInventory(report),error:''};}
    catch(error){return {inventory:null,error:(error as Error).message};}
  },[report]);
  const inventory=result.inventory;
  const rows=inventory?.mapping.parts.filter(row=>inventory.components.some(component=>component.id===row.componentId))||[];
  const [selected,setSelected]=useState('');
  const [draft,setDraft]=useState<Row[]>([]);
  const [zone,setZone]=useState('');
  const [error,setError]=useState('');
  const initial=rows.find(row=>row.partId===selected)||rows[0];
  const row=draft.find(item=>item.partId===initial?.partId)||initial;
  const existingPart=report.assemblyView?.parts.find(part=>part.id===row?.partId);
  const component=report.componentesEvaluados.find(item=>item.id===row?.componentId);
  const zones=inventory?.families.find(item=>item.family===row?.family)?.zones||[];
  const points=report.assemblyView?.points||[];
  const existingZones=new Set(points.filter(point=>point.partId===row?.partId).map(point=>point.referenceZoneId));
  const availableZones=zones.filter(item=>!existingZones.has(item.id));
  const activeZone=availableZones.find(item=>item.id===zone);
  const picked=row?.groups.find(group=>group.zoneId===activeZone?.id)?.photoIds||[];
  const linked=new Set([...points.flatMap(point=>point.photoIds),...draft.flatMap(item=>item.groups.flatMap(group=>group.photoIds))]);
  const pendingPhotos=report.componentesEvaluados.reduce((total,item)=>total+item.fotos.filter(photo=>!linked.has(photo.id)).length,0);
  const changes=draft.filter(item=>item.groups.length||(item.family&&item.family!==rows.find(base=>base.partId===item.partId)?.family));
  const groupCount=changes.reduce((total,item)=>total+item.groups.length,0);

  function update(next:Row){
    setError('');
    setDraft(previous=>[...previous.filter(item=>item.partId!==next.partId),next]);
  }
  function selectPhoto(photoId:string){
    if(!row||!activeZone)return;
    const photoIds=picked.includes(photoId)?picked.filter(id=>id!==photoId):[...picked,photoId];
    const groups=row.groups.filter(group=>group.zoneId!==activeZone.id);
    if(photoIds.length)groups.push({zoneId:activeZone.id,photoIds});
    update({...row,groups});
  }
  function apply(){
    try{
      const {assemblyView}=prepareInspectionAssembly(materializeClassification(report),{schemaVersion:1,parts:changes});
      onApply(assemblyView);
    }catch(error){setError((error as Error).message);}
  }

  return <DialogFrame label="Preparar inspección" onClose={onClose}>
    <section className="modal-content inspection-setup">
      <header><h2>Preparar inspección</h2><button type="button" className="outline" onClick={onClose}>Cancelar</button></header>
      <p>OT {report.ot||'pendiente'} · {report.savedRevision?'Versión '+report.savedRevision:'Borrador nuevo'}</p>
      {result.error&&<p role="alert">{result.error}</p>}
      {row&&<>
        <div className="inspection-setup-selects">
          <label>Pieza<select value={row.partId} onChange={event=>{setSelected(event.target.value);setZone('');setError('');}}>
            {rows.map(item=><option key={item.partId} value={item.partId}>{item.label||item.partId}{!item.family?' · por revisar':''}</option>)}
          </select></label>
          <label>Familia<select value={row.family||''} disabled={!!existingPart||!!row.groups.length} onChange={event=>{setZone('');update({...row,family:(event.target.value||null) as BasicPiece|null});}}>
            <option value="">Pendiente de asignación</option>
            {Object.entries(basicPieceNames).map(([key,label])=><option key={key} value={key}>{label}</option>)}
          </select></label>
        </div>
        {existingZones.size>0&&<ul className="inspection-setup-groups" aria-label="Zonas vinculadas">
          {zones.filter(item=>existingZones.has(item.id)).map(item=><li key={item.id}>{item.label} · Vinculada</li>)}
        </ul>}
        {row.family&&!!component?.fotos.length&&availableZones.length>0&&<>
          <label>Zona<select value={activeZone?.id||''} onChange={event=>setZone(event.target.value)}>
            <option value="">Elige una zona</option>
            {availableZones.map(item=><option key={item.id} value={item.id}>{item.label}{row.groups.some(group=>group.zoneId===item.id)?' · En preparación':''}</option>)}
          </select></label>
          {activeZone&&<fieldset className="inspection-setup-photos"><legend>Fotos de la pieza</legend>
            {component.fotos.map(photo=><label key={photo.id}>
              <input type="checkbox" checked={picked.includes(photo.id)} onChange={()=>selectPhoto(photo.id)}/>
              <img src={photo.dataUrl} alt="" loading="lazy"/><span>{photo.nombre}</span>
            </label>)}
          </fieldset>}
        </>}
        {row.family&&component&&!component.fotos.length&&<p>Este componente todavía no tiene fotos.</p>}
        {row.groups.length>0&&<ul className="inspection-setup-groups" aria-label="Zonas en preparación">
          {row.groups.map(group=><li key={group.zoneId}>{zones.find(item=>item.id===group.zoneId)?.label} · {group.photoIds.length} {group.photoIds.length===1?'foto':'fotos'}</li>)}
        </ul>}
      </>}
      <footer>
        <span role="status">{groupCount} {groupCount===1?'grupo por aplicar':'grupos por aplicar'} · {pendingPhotos} {pendingPhotos===1?'foto sin zona':'fotos sin zona'}</span>
        <button type="button" className="primary" disabled={!changes.length} onClick={apply}>Aplicar al borrador</button>
      </footer>
      {error&&<p role="alert">{error}</p>}
    </section>
  </DialogFrame>;
}
