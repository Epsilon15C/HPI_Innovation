import React, { useState, useEffect } from 'react';
import { Info, Wifi, WifiOff } from 'lucide-react';
import { Evaluation, PageId } from './types/hpi';
import { 
  createEmptyEvaluation, 
  getMissingRequirements 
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
import { HistoryView } from './components/HistoryView';
import { ReopenModal } from './components/ReopenModal';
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
  };

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    setMobileOpen(false);
  };

  const handleOpenEvaluation = (id: string) => {
    setSelectedId(id);
    handleNavigate('formulario');
  };

  const handleCreateNew = () => {
    const newEval = createEmptyEvaluation(records);
    setRecords(prev => [newEval, ...prev]);
    setSelectedId(newEval.id);
    handleNavigate('formulario');
    showToast(`Nuevo borrador creado (${newEval.ev}).`);
  };

  const handleSaveDraft = async () => {
    if (!current) return;
    const result = await saveDraftApi(current);
    if (result.isRemote) {
      showToast('Borrador sincronizado exitosamente con el backend Fastify.');
    } else {
      showToast('Borrador guardado localmente en tu navegador (localStorage).');
    }
  };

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

    const newIssueEntry = `Emisión Oficial R${String(current.revision).padStart(2, '0')} · ${new Date().toLocaleString('es-PE')}`;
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
    <div className="app">
      <Sidebar
        active={activePage}
        onNavigate={handleNavigate}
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
              onCreate={handleCreateNew}
              onOpen={handleOpenEvaluation}
              onViewAll={() => handleNavigate('evaluaciones')}
            />
          )}

          {activePage === 'evaluaciones' && (
            <EvaluationsListView
              records={records}
              onCreate={handleCreateNew}
              onOpen={handleOpenEvaluation}
            />
          )}

          {activePage === 'formulario' && current && (
            <EvaluationFormView
              current={current}
              onUpdate={handleUpdate}
              onSave={handleSaveDraft}
              onSubmitToReview={handleSubmitToReview}
              onNavigate={handleNavigate}
            />
          )}

          {activePage === 'documentos' && current && (
            <DocumentsView
              records={records}
              selectedId={selectedId}
              onSelectEvaluation={setSelectedId}
              onUpdate={handleUpdate}
              onNotify={showToast}
            />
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
            <HistoryView
              records={records}
              selectedId={selectedId}
              onSelectEvaluation={setSelectedId}
              onOpenReopenModal={() => setIsReopenModalOpen(true)}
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
    </div>
  );
};
