import React, { useState, useEffect, useRef } from 'react';
import { Info } from 'lucide-react';
import { Evaluation, PageId } from './types/hpi';
import {
  createEmptyEvaluation,
  getMissingRequirements
} from './utils/hpiRules';
import { loadEvaluations,readLegacyDrafts } from './utils/storage';
import {useDraftStorage} from './components/useDraftStorage';
import {DraftStorageStatus} from './components/DraftStorageStatus';
import {
  reopenEvaluationApi
} from './services/api';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { DashboardView } from './components/DashboardView';
import { EvaluationsListView } from './components/EvaluationsListView';
import { EvaluationFormView } from './components/EvaluationFormView';
import { SavedReportsView } from './components/SavedReportsView';
import {FullReportViewer} from './components/FullReportViewer';
import {saveReport,readSavedReport,changeSavedReportState} from './services/savedReports';
import {SavedReportStateDialog,type SavedStateItem} from './components/SavedReportStateDialog';
import {prepareReportPhotos} from './utils/photoOrientation';
import { ReviewApprovalView } from './components/ReviewApprovalView';
import { HistoryView } from './components/HistoryView';
import {peruDateTime} from '../../shared/calendar-date';
import { ReopenModal } from './components/ReopenModal';
import {MasterDataView} from './components/MasterDataView';
import {RagAdminView} from './components/RagAdminView';
import {NewEvaluationModal} from './components/NewEvaluationModal';
import {CloneEvaluationModal} from './components/CloneEvaluationModal';
import {cloneEvaluationAsTwin} from './utils/hpiRules';
import {UnsavedChangesModal} from './components/UnsavedChangesModal';
import {SavedHistoryModal} from './components/SavedHistoryModal';
import './styles.css';
import {materializeClassification,reconcileAssessmentEdit,copyWithoutClassification} from './services/classificationState';
import {useReportIdentities} from './components/useReportIdentities';
import './components/report-identity.css';

export const App:React.FC=()=>{
 const [initial,setInitial]=useState<{records:Evaluation[];error:string}|null>(null);
 useEffect(()=>{let active=true;loadEvaluations().then(records=>{if(active)setInitial({records,error:''});}).catch(e=>{let records:Evaluation[]=[];try{records=readLegacyDrafts(globalThis.localStorage);}catch{/* Keep unreadable legacy data untouched and allow access to PostgreSQL. */}if(active)setInitial({records,error:(e as Error).message});});return()=>{active=false;};},[]);
 return initial?<WorkspaceApp initialRecords={initial.records} initialError={initial.error}/>:<p className="draft-loading" role="status">Abriendo borradores…</p>;
};
const WorkspaceApp:React.FC<{initialRecords:Evaluation[];initialError:string}>=({initialRecords,initialError})=>{
  const [records, setRecords] = useState<Evaluation[]>(initialRecords);
  const [activePage, setActivePage] = useState<PageId>('inicio');
  const dirty=useRef(new Set<string>(initialRecords.filter(r=>!r.savedAt).map(r=>r.id))),editEpoch=useRef(new Map<string,number>()),savingNavigation=useRef(false);
  const [navigationBusy,setNavigationBusy]=useState(false);
  const [pendingNavigation,setPendingNavigation]=useState<(()=>void)|null>(null),[historyOpen,setHistoryOpen]=useState(false),[navigationError,setNavigationError]=useState('');
  const [newEvaluationOpen,setNewEvaluationOpen]=useState(false),[cloneSource,setCloneSource]=useState<Evaluation|null>(null);
  const [selectedId, setSelectedId] = useState<string>(() => records[0]?.id || '');
  const [notice, setNotice] = useState<string>('');
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 780);
  const [showPreview, setShowPreview] = useState(() => window.innerWidth > 900);
  const [viewerReport,setViewerReport]=useState<Evaluation|null>(null);
  const [isReopenModalOpen, setIsReopenModalOpen] = useState<boolean>(false);
  const [savedRefresh,setSavedRefresh]=useState(0),[savedTransition,setSavedTransition]=useState<{item:SavedStateItem;target:'borrador'|'finalizado';draft?:Evaluation}|null>(null);

  const localDraft=useDraftStorage(records,initialError),localDraftRef=useRef(localDraft);localDraftRef.current=localDraft;
  const identities=useReportIdentities(records,savedRefresh);
  useEffect(()=>{
    const compact=window.matchMedia('(max-width:900px)'),mobile=window.matchMedia('(max-width:780px)');
    const closePreview=(event:MediaQueryListEvent)=>{if(event.matches){const focused=document.getElementById('report-preview-panel')?.contains(document.activeElement);setShowPreview(false);if(focused)document.querySelector<HTMLButtonElement>('.preview-toggle')?.focus();}};
    const closeSidebar=(event:MediaQueryListEvent)=>{if(event.matches){const focused=document.getElementById('workspace-sidebar')?.contains(document.activeElement);setSidebarOpen(false);if(focused)document.getElementById('show-workspace-sidebar')?.focus();}};
    compact.addEventListener('change',closePreview);mobile.addEventListener('change',closeSidebar);
    return()=>{compact.removeEventListener('change',closePreview);mobile.removeEventListener('change',closeSidebar);};
  },[]);

  const current = records.find(r => r.id === selectedId) || records[0];
  const currentTitle=current?(identities.values.get(current.id)?.primary||current.ev):'';

  const showToast = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 4500);
  };

  const handleUpdate = (changes: Partial<Evaluation>|((latest:Evaluation)=>Partial<Evaluation>)) => {
    if(current?.savedEditingStatus==='finalizado')return;
    dirty.current.add(selectedId);
    editEpoch.current.set(selectedId,(editEpoch.current.get(selectedId)||0)+1);
    setRecords(prev => prev.map(r => {if(r.id!==selectedId||r.savedEditingStatus==='finalizado')return r;const base=materializeClassification(r);return {...reconcileAssessmentEdit(r,{...base,...(typeof changes==='function'?changes(base):changes)}),savedAt:undefined};}));
  };

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    if(window.matchMedia('(max-width:780px)').matches)setSidebarOpen(false);
  };
  const attemptNavigate=(page:PageId)=>{if(activePage==='formulario'&&current&&dirty.current.has(current.id)&&page!==activePage){setNavigationError('');setPendingNavigation(()=>()=>handleNavigate(page));return;}handleNavigate(page);};
  useEffect(()=>{const unload=(event:BeforeUnloadEvent)=>{if(dirty.current.size&&!localDraftRef.current.isDurable()){event.preventDefault();event.returnValue='';}};window.addEventListener('beforeunload',unload);return()=>window.removeEventListener('beforeunload',unload);},[]);

  const handleOpenEvaluation = async (id: string) => {
    const original=records.find(row=>row.id===id);
    if(original){
      let record=original;
      if(record.savedRevision||identities.values.get(id)?.persisted){try{
        const saved=await readSavedReport(id);
        record={...record,documentCode:saved.documentCode};
        if(saved.savedEditingStatus==='finalizado'){setViewerReport(saved);setRecords(previous=>previous.map(row=>row.id===id?{...row,savedEditingStatus:'finalizado'}:row));return;}
      }catch(e){showToast('No se pudo comprobar el estado del informe. '+(e as Error).message);return;}}
      const prepared=await prepareReportPhotos(record);
      setRecords(previous=>previous.map(row=>row.id===id&&row===original?prepared:row));
    }
    setSelectedId(id);
    handleNavigate('formulario');
  };

  const handleCreateNew = () => setNewEvaluationOpen(true);
  const confirmCreateNew = () => {
    setNewEvaluationOpen(false);
    const newEval = createEmptyEvaluation(records);
    setRecords(prev => [newEval, ...prev]);
    setSelectedId(newEval.id);
    handleNavigate('formulario');
    showToast(`Nuevo borrador creado (${newEval.ev}).`);
  };

  const handleSaveDraft = async () => {
    if (!current) return;
    try{await persistReport(current);showToast('Informe guardado en la base local.');}catch(error){showToast('No se guardó en la base: '+(error as Error).message);}
  };
  const persistReport=async(report:Evaluation)=>{
    const epoch=editEpoch.current.get(report.id)||0;
    const receipt=await saveReport(report),saved={...report,documentCode:receipt.documentCode,savedRevision:receipt.revision,savedAt:receipt.savedAt,savedEditingStatus:receipt.editingStatus};
    setRecords(previous=>previous.some(r=>r.id===report.id)?previous.map(r=>r.id===report.id?{...r,documentCode:receipt.documentCode,savedRevision:receipt.revision,savedEditingStatus:receipt.editingStatus,savedAt:r===report||JSON.stringify(r)===JSON.stringify(report)?receipt.savedAt:undefined}:r):[saved,...previous]);
    if((editEpoch.current.get(report.id)||0)===epoch)dirty.current.delete(report.id);
    setViewerReport(previous=>previous?.id===report.id?saved:previous);
    return receipt;
  };
  const openSavedForEdit=(report:Evaluation)=>{
    if(report.savedEditingStatus==='finalizado'){setViewerReport(report);return;}
    const existing=records.find(row=>row.id===report.id);
    if(existing&&!existing.savedAt){showToast('Se conservan los cambios de este navegador al continuar.');}
    else setRecords(previous=>previous.some(row=>row.id===report.id)?previous.map(row=>row.id===report.id?report:row):[report,...previous]);
    setViewerReport(null);setSelectedId(report.id);handleNavigate('formulario');
  };
  const copyReport=(report:Evaluation)=>{
    const next=createEmptyEvaluation(records),copy:Evaluation={...copyWithoutClassification(JSON.parse(JSON.stringify(report))),id:next.id,ev:next.ev,nombreOt:(report.nombreOt||report.descripcion||'Informe')+' · Copia',documentCode:undefined,savedRevision:undefined,savedAt:undefined,savedEditingStatus:undefined,numeroCotizacion:'',estado:'Borrador',emitidos:[],docx:'',pdf:''};
    setRecords(previous=>[copy,...previous]);setViewerReport(null);setSelectedId(copy.id);handleNavigate('formulario');showToast('Copia creada; el informe guardado se conserva.');
  };

  const requestSavedState=(item:SavedStateItem,target:'borrador'|'finalizado')=>{const local=records.find(row=>row.id===item.id);setSavedTransition({item,target,draft:target==='finalizado'&&local&&!local.savedAt?local:undefined});};
  const confirmSavedState=async()=>{if(!savedTransition)return;let item=savedTransition.item;if(savedTransition.draft){const receipt=await persistReport(savedTransition.draft);item={...item,revision:receipt.revision};}await changeSavedReportState(item,savedTransition.target);const report=await readSavedReport(item.id);setRecords(previous=>previous.some(row=>row.id===report.id)?previous.map(row=>row.id===report.id?report:row):[report,...previous]);setSavedRefresh(n=>n+1);setSavedTransition(null);if(report.savedEditingStatus==='borrador'){setViewerReport(null);setSelectedId(report.id);handleNavigate('formulario');showToast('Edición habilitada. La versión anterior se conserva.');}else{setViewerReport(previous=>previous?.id===report.id?report:previous);showToast('Informe finalizado. Edición bloqueada.');}};

  const handleSubmitToReview = () => {
    if (!current) return;
    const missing = getMissingRequirements(current);
    if (missing.length > 0) {
      showToast(`Faltan ${missing.length} requisitos obligatorios para enviar a revisión.`);
      handleNavigate('formulario');
      return;
    }

    handleUpdate({ estado: 'En revisión' });
    showToast('Evaluación enviada a revisión técnica satisfactoriamente.');
  };

  const handleApprove = () => {
    if (!current) return;
    if (current.estado !== 'En revisión') {
      showToast('La evaluación debe estar en estado "En revisión" para ser aprobada.');
      return;
    }

    const missing = getMissingRequirements(current);
    if (missing.length > 0) {
      showToast('No se puede aprobar: Existen requisitos técnicos pendientes.');
      return;
    }

    if (!current.docx || !current.pdf) {
      showToast('No se puede aprobar: Se requiere la pareja completa de archivos DOCX y PDF.');
      return;
    }

    handleUpdate({ estado: 'Aprobada' });
    showToast('Aprobación técnica registrada con éxito.');
  };

  const handleIssue = () => {
    if (!current) return;
    if (current.estado !== 'Aprobada') {
      showToast('Solo pueden emitirse evaluaciones con aprobación vigente.');
      return;
    }

    const newIssueEntry = `Emisión Oficial R${String(current.revision).padStart(2, '0')} · ${peruDateTime()}`;
    handleUpdate({
      estado: 'Emitida',
      emitidos: [...current.emitidos, newIssueEntry]
    });
    showToast('Informe emitido oficialmente. Historial inmutable actualizado.');
  };

  const handleConfirmReopen = async (reason: string) => {
    if (!current) return;
    const nextRevision = current.revision + 1;

    await reopenEvaluationApi(current.id, reason);

    handleUpdate({
      estado: 'Borrador',
      revision: nextRevision,
      motivo: reason,
      docx: '',
      pdf: ''
    });
    setIsReopenModalOpen(false);
    showToast(`Reapertura exitosa. Iniciada nueva revisión R${String(nextRevision).padStart(2, '0')}.`);
  };

  return (
    <div className={'app'+(!sidebarOpen?' sidebar-hidden':'')}>
      <Sidebar
        active={activePage}
        onNavigate={attemptNavigate}
        open={sidebarOpen}
      />

      <div className="main">
        <Topbar
          active={activePage}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen(open=>!open)}
        />

        <main className="content">
          <DraftStorageStatus status={localDraft.status} error={localDraft.error} records={records} onRetry={()=>void localDraft.flush().catch(()=>{})} showSuccess={activePage==='formulario'}/>
          {identities.error&&activePage!=='documentos'&&<p className="identity-index-error" role="status">No se pudieron consultar los códigos de informes guardados. <button type="button" className="text-link" onClick={identities.reload}>Reintentar</button></p>}
          {activePage==='maestros'&&<MasterDataView/>}
          {activePage==='rag'&&<RagAdminView/>}
          {activePage === 'inicio' && (
            <DashboardView
              records={records}
              identities={identities.values}
              onCreate={handleCreateNew}
              onOpen={handleOpenEvaluation}
              onViewAll={() => handleNavigate('evaluaciones')}
            />
          )}

          {activePage === 'evaluaciones' && (
            <EvaluationsListView
              records={records}
              identities={identities.values}
              onCreate={handleCreateNew}
              onOpen={handleOpenEvaluation}
              onClone={setCloneSource}
            />
          )}

          {activePage === 'formulario' && current?.savedEditingStatus==='finalizado'&&<div className="section"><h1>{currentTitle} · Finalizado</h1><p>Este informe tiene la edición bloqueada.</p><div className="button-row"><button className="primary" onClick={()=>handleOpenEvaluation(current.id)}>Ver reporte completo</button><button className="outline" onClick={()=>requestSavedState({id:current.id,ev:current.ev,ot:current.ot,revision:current.savedRevision||1},'borrador')}>Volver a editar</button></div></div>}
          {activePage === 'formulario' && current && current.savedEditingStatus!=='finalizado' && (
            <EvaluationFormView
              identity={identities.values.get(current.id)?.primary}
              current={current}
              showPreview={showPreview}
              onTogglePreview={() => setShowPreview(value => !value)}
              onUpdate={handleUpdate}
              onSave={handleSaveDraft}
              onViewReport={()=>setViewerReport(current)}
              onNavigate={attemptNavigate}
              onLoadOriginal={source => {
                // Additive import: keep an existing edited draft and every other evaluation.
                setRecords(previous => previous.some(r => r.id === source.id) ? previous : [source, ...previous]);
                setSelectedId(source.id);
                showToast('OT 2321 cargada como borrador local. La fuente original permanece intacta.');
              }}
            />
          )}

          {activePage === 'documentos' && (
            <SavedReportsView onView={setViewerReport} onEdit={openSavedForEdit} onCopy={copyReport} onStateChange={requestSavedState} refreshKey={savedRefresh}/>
          )}

          {activePage === 'revision' && current && (
            <ReviewApprovalView
              records={records}
              selectedId={selectedId}
              onSelectEvaluation={setSelectedId}
              onSubmitToReview={handleSubmitToReview}
              onApprove={handleApprove}
              onIssue={handleIssue}
            />
          )}

          {activePage === 'historial' && current && (
            <><button className="primary" onClick={()=>setHistoryOpen(true)}>Ver versiones guardadas</button><HistoryView
              records={records}
              selectedId={selectedId}
              onSelectEvaluation={setSelectedId}
              onOpenReopenModal={() => setIsReopenModalOpen(true)}
            /></>
          )}
        </main>
      </div>

      {notice && (
        <div className="toast">
          <Info size={17} />
          {notice}
        </div>
      )}

      {historyOpen&&current&&<SavedHistoryModal evaluation={current} onClose={()=>setHistoryOpen(false)}/>}
      {pendingNavigation&&current&&<UnsavedChangesModal isOpen busy={navigationBusy} error={navigationError} evaluationEv={currentTitle} evaluationOt={current.ot} onCancel={()=>{if(!savingNavigation.current)setPendingNavigation(null);}} onDiscardAndContinue={async()=>{if(savingNavigation.current)return;savingNavigation.current=true;setNavigationBusy(true);setNavigationError('');try{await localDraft.flush();const action=pendingNavigation;setPendingNavigation(null);action();}catch(e){setNavigationError((e as Error).message);}finally{savingNavigation.current=false;setNavigationBusy(false);}}} onSaveAndContinue={async()=>{if(savingNavigation.current)return;savingNavigation.current=true;setNavigationBusy(true);setNavigationError('');const snapshot=current;try{await persistReport(snapshot);if(dirty.current.has(snapshot.id))throw new Error('Hay cambios nuevos pendientes. Guarda de nuevo antes de continuar.');setPendingNavigation(null);pendingNavigation();}catch(e){setNavigationError('No se guardó el informe: '+(e as Error).message);}finally{savingNavigation.current=false;setNavigationBusy(false);}}}/>}
      {viewerReport&&<FullReportViewer report={viewerReport} identity={identities.values.get(viewerReport.id)?.primary} onClose={()=>setViewerReport(null)} onSave={persistReport} onEdit={()=>viewerReport.savedEditingStatus==='finalizado'?requestSavedState({id:viewerReport.id,ev:viewerReport.ev,ot:viewerReport.ot,revision:viewerReport.savedRevision||1},'borrador'):openSavedForEdit(viewerReport)} onSavedReports={()=>{setViewerReport(null);handleNavigate('documentos');}}/>}
      {savedTransition&&<SavedReportStateDialog item={{...savedTransition.item,ev:identities.values.get(savedTransition.item.id)?.primary||savedTransition.item.documentCode||savedTransition.item.ev}} target={savedTransition.target} saveDraft={!!savedTransition.draft} onClose={()=>setSavedTransition(null)} onConfirm={confirmSavedState}/>}

      <NewEvaluationModal isOpen={newEvaluationOpen} onClose={()=>setNewEvaluationOpen(false)} onConfirm={confirmCreateNew} nextEv={createEmptyEvaluation(records).ev}/>
      <CloneEvaluationModal isOpen={!!cloneSource} sourceEvaluation={cloneSource} sourceTitle={cloneSource?identities.values.get(cloneSource.id)?.primary:undefined} onClose={()=>setCloneSource(null)} onConfirm={(source,ot)=>{const twin=cloneEvaluationAsTwin(source,records,ot||undefined);setRecords(previous=>[twin,...previous]);setSelectedId(twin.id);setCloneSource(null);handleNavigate('formulario');showToast('Nueva evaluación creada sin fotografías ni observaciones anteriores.');}}/>
      <ReopenModal
        isOpen={isReopenModalOpen}
        onClose={() => setIsReopenModalOpen(false)}
        onConfirm={handleConfirmReopen}
      />
    </div>
  );
};
