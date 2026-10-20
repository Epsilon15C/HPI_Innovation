import React, { useState, useEffect } from 'react';
import { Info, Wifi, WifiOff } from 'lucide-react';
import { Evaluation, PageId } from './types/hpi';
import { 
  createEmptyEvaluation, 
  getMissingRequirements,
  cloneEvaluationAsTwin,
  generateNextEvId
} from './utils/hpiRules';
import { loadEvaluations, saveEvaluations } from './utils/storage';
import { 
  checkBackendHealth, 
  saveDraftApi, 
  reopenEvaluationApi 
} from './services/api';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { DashboardView } from './components/DashboardView';
import { EvaluationsListView } from './components/EvaluationsListView';
import { EvaluationFormView } from './components/EvaluationFormView';
import { DocumentsView } from './components/DocumentsView';
import { ReviewApprovalView } from './components/ReviewApprovalView';
import { HistoryModal } from './components/HistoryModal';
import { ReopenModal } from './components/ReopenModal';
import { UnsavedChangesModal } from './components/UnsavedChangesModal';
import { CloneEvaluationModal } from './components/CloneEvaluationModal';
import { NewEvaluationModal } from './components/NewEvaluationModal';
import './styles.css';

export const App: React.FC = () => {
  const [records, setRecords] = useState<Evaluation[]>(() => loadEvaluations());
  const [activePage, setActivePage] = useState<PageId>('inicio');
  const [selectedId, setSelectedId] = useState<string>(() => records[0]?.id || 'demo-eval-001');
  const [notice, setNotice] = useState<string>('');
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);
  const [isReopenModalOpen, setIsReopenModalOpen] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(false);
  const [connectionText, setConnectionText] = useState<string>('Modo Local (localStorage)');

  // Fase 3: Gestión de cambios locales sin sincronizar en el servidor (isDirty) y clonación
  type PendingAction =
    | { type: 'navigate'; page: PageId }
    | { type: 'openEval'; id: string }
    | { type: 'create' };

  const [hasUnsyncedChanges, setHasUnsyncedChanges] = useState<boolean>(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [isUnsavedModalOpen, setIsUnsavedModalOpen] = useState<boolean>(false);
  const [cloneSource, setCloneSource] = useState<Evaluation | null>(null);
  const [isCloneModalOpen, setIsCloneModalOpen] = useState<boolean>(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState<boolean>(false);
  const [isNewEvalModalOpen, setIsNewEvalModalOpen] = useState<boolean>(false);

  // Proteger contra recarga (F5) o cierre de pestaña si existen cambios pendientes de sincronizar
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsyncedChanges) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [hasUnsyncedChanges]);

  // Comprobar estado del backend al montar y periódicamente cada 15 segundos
  useEffect(() => {
    let isMounted = true;
    const checkConnection = async () => {
      const status = await checkBackendHealth();
      if (isMounted) {
        setIsOnline(status.online);
        setConnectionText(status.message);
      }
    };

    checkConnection();
    const interval = setInterval(checkConnection, 15000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  // Sincronizar persistencia local en cada cambio de records
  useEffect(() => {
    saveEvaluations(records);
  }, [records]);

  const current = records.find(r => r.id === selectedId) || records[0];

  const showToast = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 4500);
  };

  const handleUpdate = (changes: Partial<Evaluation>) => {
    setRecords(prev => prev.map(r => (r.id === selectedId ? { ...r, ...changes } : r)));
    setHasUnsyncedChanges(true);
  };

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    setMobileOpen(false);
  };

  const attemptNavigate = (page: PageId) => {
    if (hasUnsyncedChanges && (page === 'inicio' || page === 'evaluaciones')) {
      setPendingAction({ type: 'navigate', page });
      setIsUnsavedModalOpen(true);
      return;
    }
    handleNavigate(page);
  };

  const handleOpenEvaluation = (id: string) => {
    setSelectedId(id);
    handleNavigate('formulario');
  };

  const attemptOpenEvaluation = (id: string) => {
    if (hasUnsyncedChanges && id !== selectedId) {
      setPendingAction({ type: 'openEval', id });
      setIsUnsavedModalOpen(true);
      return;
    }
    handleOpenEvaluation(id);
  };

  const handleConfirmCreateNew = () => {
    const newEval = createEmptyEvaluation(records);
    setRecords(prev => [newEval, ...prev]);
    saveDraftApi(newEval);
    setSelectedId(newEval.id);
    handleNavigate('formulario');
    setHasUnsyncedChanges(false);
    setIsNewEvalModalOpen(false);
    showToast(`Nuevo borrador creado (${newEval.ev}).`);
  };

  const attemptCreateNew = () => {
    if (hasUnsyncedChanges) {
      setPendingAction({ type: 'create' });
      setIsUnsavedModalOpen(true);
      return;
    }
    setIsNewEvalModalOpen(true);
  };

  const executePendingAction = (action: PendingAction | null) => {
    if (!action) return;
    if (action.type === 'navigate') {
      handleNavigate(action.page);
    } else if (action.type === 'openEval') {
      setSelectedId(action.id);
      handleNavigate('formulario');
    } else if (action.type === 'create') {
      setIsNewEvalModalOpen(true);
    }
  };

  const handleConfirmSaveAndContinue = async () => {
    if (current) {
      const result = await saveDraftApi(current);
      if (result.isRemote) {
        showToast('Borrador sincronizado exitosamente con el backend Fastify.');
      } else {
        showToast('Borrador guardado localmente en tu navegador (localStorage).');
      }
    }
    setHasUnsyncedChanges(false);
    setIsUnsavedModalOpen(false);
    executePendingAction(pendingAction);
    setPendingAction(null);
  };

  const handleConfirmDiscardAndContinue = () => {
    setHasUnsyncedChanges(false);
    setIsUnsavedModalOpen(false);
    executePendingAction(pendingAction);
    setPendingAction(null);
  };

  const handleCancelUnsavedModal = () => {
    setIsUnsavedModalOpen(false);
    setPendingAction(null);
  };

  const handleOpenCloneModal = (evalToClone: Evaluation) => {
    setCloneSource(evalToClone);
    setIsCloneModalOpen(true);
  };

  const handleConfirmClone = async (source: Evaluation, newOt: string) => {
    if (hasUnsyncedChanges && current) {
      await saveDraftApi(current);
    }

    const newTwin = cloneEvaluationAsTwin(source, records, newOt.trim() || undefined);
    setRecords(prev => [newTwin, ...prev]);

    // Respaldar nuevo gemelo en backend si está disponible
    saveDraftApi(newTwin);

    setSelectedId(newTwin.id);
    setActivePage('formulario');
    setHasUnsyncedChanges(false);
    setIsCloneModalOpen(false);
    setCloneSource(null);

    showToast(`Cilindro gemelo creado con éxito (${newTwin.ev}). Estructura y datos base replicados.`);
  };

  const handleSaveDraft = async () => {
    if (!current) return;
    const result = await saveDraftApi(current);
    setHasUnsyncedChanges(false);
    if (result.isRemote) {
      showToast('Borrador sincronizado exitosamente con el backend Fastify.');
    } else {
      showToast('Borrador guardado localmente en tu navegador (localStorage).');
    }
  };

  const handleSubmitToReview = async () => {
    if (!current) return;
    const missing = getMissingRequirements(current);
    if (missing.length > 0) {
      showToast(`Faltan ${missing.length} requisitos obligatorios para enviar a revisión.`);
      handleNavigate('formulario');
      return;
    }

    const updated = { ...current, estado: 'En revisión' as const };
    handleUpdate({ estado: 'En revisión' });
    await saveDraftApi(updated);
    setHasUnsyncedChanges(false);
    showToast('Evaluación enviada a revisión técnica satisfactoriamente.');
  };

  const handleApprove = async () => {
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

    const updated = { ...current, estado: 'Aprobada' as const };
    handleUpdate({ estado: 'Aprobada' });
    await saveDraftApi(updated);
    setHasUnsyncedChanges(false);
    showToast('Aprobación técnica registrada con éxito.');
  };

  const handleIssue = async () => {
    if (!current) return;
    if (current.estado !== 'Aprobada') {
      showToast('Solo pueden emitirse evaluaciones con aprobación vigente.');
      return;
    }

    const newIssueEntry = `Emisión Oficial R${String(current.revision).padStart(2, '0')} · ${new Date().toLocaleString('es-PE')}`;
    const updated = {
      ...current,
      estado: 'Emitida' as const,
      emitidos: [...current.emitidos, newIssueEntry]
    };
    handleUpdate({
      estado: 'Emitida',
      emitidos: [...current.emitidos, newIssueEntry]
    });
    await saveDraftApi(updated);
    setHasUnsyncedChanges(false);
    showToast('Informe emitido oficialmente. Historial inmutable actualizado.');
  };

  const handleConfirmReopen = async (reason: string) => {
    if (!current) return;
    const nextRevision = current.revision + 1;

    await reopenEvaluationApi(current.id, reason);

    const changes = {
      estado: 'Borrador' as const,
      revision: nextRevision,
      motivo: reason,
      docx: '',
      pdf: '',
      docxBaseGenerado: '',
      docxBaseFecha: ''
    };
    handleUpdate(changes);
    await saveDraftApi({ ...current, ...changes });
    setHasUnsyncedChanges(false);
    setIsReopenModalOpen(false);
    handleNavigate('formulario');
    showToast(`Reapertura exitosa. Iniciada nueva revisión R${String(nextRevision).padStart(2, '0')}.`);
  };

  return (
    <div className="app">
      <Sidebar
        active={activePage}
        onNavigate={attemptNavigate}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="main">
        <Topbar
          active={activePage}
          onOpenMobile={() => setMobileOpen(true)}
        />

        <main className="content">
          <div className="notice-security">
            {isOnline ? (
              <Wifi size={18} style={{ color: '#16788a' }} />
            ) : (
              <WifiOff size={18} style={{ color: '#889ea8' }} />
            )}
            <span>
              <strong>{connectionText}:</strong> Acceso interno sin login (Decisión D-HPI-027).
              Los datos se mantienen sincronizados y protegidos en tu sesión de trabajo.
            </span>
          </div>

          {activePage === 'inicio' && (
            <DashboardView
              records={records}
              onCreate={attemptCreateNew}
              onOpen={attemptOpenEvaluation}
              onViewAll={() => attemptNavigate('evaluaciones')}
              onClone={handleOpenCloneModal}
            />
          )}

          {activePage === 'evaluaciones' && (
            <EvaluationsListView
              records={records}
              onCreate={attemptCreateNew}
              onOpen={attemptOpenEvaluation}
              onClone={handleOpenCloneModal}
            />
          )}

          {activePage === 'formulario' && current && (
            <EvaluationFormView
              current={current}
              onUpdate={handleUpdate}
              onSave={handleSaveDraft}
              onSubmitToReview={handleSubmitToReview}
              onNavigate={attemptNavigate}
              onOpenReopenModal={() => setIsReopenModalOpen(true)}
              hasUnsyncedChanges={hasUnsyncedChanges}
              onClone={handleOpenCloneModal}
              onOpenHistoryModal={() => setIsHistoryModalOpen(true)}
            />
          )}

          {activePage === 'documentos' && current && (
            <DocumentsView
              current={current}
              onUpdate={handleUpdate}
              onNotify={showToast}
              onNavigate={attemptNavigate}
              onOpenHistoryModal={() => setIsHistoryModalOpen(true)}
            />
          )}

          {activePage === 'revision' && current && (
            <ReviewApprovalView
              current={current}
              onSubmitToReview={handleSubmitToReview}
              onApprove={handleApprove}
              onIssue={handleIssue}
              onOpenReopenModal={() => setIsReopenModalOpen(true)}
              onNavigate={attemptNavigate}
              onOpenHistoryModal={() => setIsHistoryModalOpen(true)}
            />
          )}
        </main>
      </div>

      {notice && (
        <div className="toast">
          <Info size={17} />
          {notice}
        </div>
      )}

      <ReopenModal
        isOpen={isReopenModalOpen}
        onClose={() => setIsReopenModalOpen(false)}
        onConfirm={handleConfirmReopen}
      />

      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        evaluation={current}
        onOpenReopenModal={() => {
          setIsHistoryModalOpen(false);
          setIsReopenModalOpen(true);
        }}
      />

      <UnsavedChangesModal
        isOpen={isUnsavedModalOpen}
        evaluationEv={current?.ev || 'Evaluación'}
        evaluationOt={current?.ot}
        onSaveAndContinue={handleConfirmSaveAndContinue}
        onDiscardAndContinue={handleConfirmDiscardAndContinue}
        onCancel={handleCancelUnsavedModal}
      />

      <CloneEvaluationModal
        isOpen={isCloneModalOpen}
        sourceEvaluation={cloneSource}
        onClose={() => {
          setIsCloneModalOpen(false);
          setCloneSource(null);
        }}
        onConfirm={handleConfirmClone}
      />

      <NewEvaluationModal
        isOpen={isNewEvalModalOpen}
        onClose={() => setIsNewEvalModalOpen(false)}
        onConfirm={handleConfirmCreateNew}
        nextEv={generateNextEvId(records)}
      />
    </div>
  );
};
