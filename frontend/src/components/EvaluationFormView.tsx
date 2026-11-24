import React, { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, Save } from 'lucide-react';
import type { Evaluation, FormTab, PageId } from '../types/hpi';
import type { SuggestionUndo } from '../services/suggestionUndo';
import { peruDateTime } from '../../../shared/calendar-date';
import {
  evaluationTabs,
  formStepProgress,
  formStepSummary,
  normalizeOt,
  syncLegacyComponentsMap,
} from '../utils/hpiRules';
import { getStatusClass } from './EvaluationsTable';
import { DimensionalControl, getDimensionalPieces } from './DimensionalControl';
import { DeferredNotice, deferredComponent } from './DeferredFeature';
import { GeneralInfoTab } from './evaluation-form/GeneralInfoTab';
import { ComponentsTab } from './evaluation-form/ComponentsTab';
import { PartsAndClosingTab } from './evaluation-form/PartsAndClosingTab';
import { DocumentsDeliveryTab } from './evaluation-form/DocumentsDeliveryTab';
import { ReportClosingCard } from './evaluation-form/ReportClosingCard';
import { ConfirmDeleteDialog } from './evaluation-form/ConfirmDeleteDialog';

const CadSectionView = deferredComponent(
  () => import('./CadSectionView'),
  (_props, failed, retry) => <DeferredNotice name="la sección CAD" failed={failed} retry={retry} />,
);

interface EvaluationFormViewProps {
  identity?: string;
  current: Evaluation;
  showPreview?: boolean;
  onTogglePreview?: () => void;
  onUpdate: (changes: Partial<Evaluation> | ((latest: Evaluation) => Partial<Evaluation>)) => void;
  onRestoreSuggestion?: (token: SuggestionUndo) => void;
  onSave: () => void;
  onNavigate: (page: PageId) => void;
  onLoadOriginal: (report: Evaluation) => void;
  onStateChange?: (target: 'borrador' | 'finalizado') => void;
}

export const EvaluationFormView: React.FC<EvaluationFormViewProps> = ({
  identity,
  current,
  onUpdate,
  onRestoreSuggestion: _onRestoreSuggestion,
  onSave,
  onNavigate,
  onLoadOriginal: _onLoadOriginal,
  onStateChange,
}) => {
  const [tab, setTab] = useState<FormTab>('generales');
  const [downloadError, setDownloadError] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [selectedCompId, setSelectedCompId] = useState<string>(
    () => current.componentesEvaluados?.[0]?.id || '',
  );
  const [pendingRemove, setPendingRemove] = useState<{ id: string; name: string } | null>(null);
  const [pendingRemoveSpare, setPendingRemoveSpare] = useState<{
    index: number;
    descripcion: string;
    np?: string;
  } | null>(null);

  const comps = current.componentesEvaluados || [];
  const sectionProgress = formStepProgress(current, tab);

  useEffect(() => {
    setTab('generales');
    setSelectedCompId(current.componentesEvaluados?.[0]?.id || '');
  }, [current.id]);

  const advanceSection = () => {
    if (!sectionProgress.complete || !sectionProgress.next) return;
    const next = sectionProgress.next;
    setTab(next);
    requestAnimationFrame(() =>
      document.querySelector<HTMLButtonElement>('[data-step="' + next + '"]')?.focus(),
    );
  };

  const confirmRemoveComponent = () => {
    if (!pendingRemove) return;
    const updated = comps.filter((c) => c.id !== pendingRemove.id);
    if (selectedCompId === pendingRemove.id) {
      setSelectedCompId(updated[0]?.id || '');
    }
    const activePieces = new Set(
      getDimensionalPieces({ ...current, componentesEvaluados: updated }),
    );
    const nextDims = { ...(current.dimensiones || {}) };
    const nextUnits = { ...(current.dimensionUnits || {}) };
    for (const key of Object.keys(nextDims)) {
      if (!activePieces.has(key)) delete nextDims[key];
    }
    for (const key of Object.keys(nextUnits)) {
      if (!activePieces.has(key)) delete nextUnits[key];
    }
    onUpdate({
      componentesEvaluados: updated,
      componentes: syncLegacyComponentsMap(updated),
      dimensiones: nextDims,
      dimensionUnits: nextUnits,
    });
    setPendingRemove(null);
  };

  const confirmRemoveSpare = () => {
    if (!pendingRemoveSpare) return;
    const updated = current.repuestos
      .filter((_, j) => j !== pendingRemoveSpare.index)
      .map((row, idx) => ({ ...row, item: idx + 1 }));
    onUpdate({ repuestos: updated });
    setPendingRemoveSpare(null);
  };

  const sectionNext = sectionProgress.next && (
    <div className="section-next">
      <div>
        <small>Resumen</small>
        <p>{formStepSummary(current, tab).join(' · ')}</p>
        {!sectionProgress.complete && (
          <span>{sectionProgress.missing.length} obligatorios pendientes</span>
        )}
      </div>
      <button className="outline" disabled={!sectionProgress.complete} onClick={advanceSection}>
        Siguiente <ChevronRight size={16} />
      </button>
    </div>
  );

  return (
    <>
      <div className="form-layout without-report-preview">
        <div className="form-main">
          <div className="page-head form-head">
            <div>
              <h1>
                {current.documentCode || identity || 'Borrador'}
                {!current.documentCode && !identity?.startsWith('INF-') && (
                  <span
                    className="counter status-draft"
                    style={{
                      marginLeft: '12px',
                      fontSize: '11px',
                      fontWeight: 600,
                      verticalAlign: 'middle',
                    }}
                  >
                    Borrador local no persistido
                  </span>
                )}
              </h1>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  flexWrap: 'wrap',
                  marginTop: '6px',
                  fontSize: '13px',
                  color: '#526e79',
                }}
              >
                <span>{current.ot ? `OT ${normalizeOt(current.ot)}` : 'Sin OT asignada'}</span>
                <span>·</span>
                <span>{current.tipoCilindro || 'Clasificación pendiente'}</span>
                <span>·</span>
                <span
                  className={`counter ${
                    current.savedEditingStatus === 'finalizado' ? 'status-approved' : ''
                  }`}
                  style={{ padding: '2px 8px', fontSize: '11px', fontWeight: 600 }}
                >
                  {current.savedEditingStatus === 'finalizado' ? 'Finalizado' : 'Borrador'}
                </span>
                {current.savedAt && (
                  <>
                    <span>·</span>
                    <span style={{ color: '#64748b' }} title="Fecha y hora del último guardado">
                      Guardado: {peruDateTime(new Date(current.savedAt))}
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="form-head-right">
              <span className={`status ${getStatusClass(current.estado)}`}>{current.estado}</span>
              <button
                className="outline"
                onClick={onSave}
                title="Guardar avance en la base de datos"
              >
                <Save size={16} /> Guardar avance
              </button>
              <button
                className="outline"
                type="button"
                onClick={() => onNavigate('evaluaciones')}
                title="Volver al listado de evaluaciones"
              >
                <ArrowLeft size={16} /> Volver a evaluaciones
              </button>
            </div>
          </div>

          {downloadError && (
            <div
              className="banner error-banner"
              style={{
                margin: '0 0 16px 0',
                padding: '10px 14px',
                background: '#fef2f2',
                border: '1px solid #f87171',
                borderRadius: '6px',
                color: '#991b1b',
                fontSize: '13px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>{downloadError}</span>
              <button
                type="button"
                onClick={() => setDownloadError('')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#991b1b',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>
          )}

          <div className="tabs">
            {evaluationTabs.map(([id, label], index) => (
              <button
                key={id}
                className={tab === id ? 'tab-active' : ''}
                data-step={id}
                onClick={() => setTab(id)}
              >
                {index + 1}. {label}
                {id === 'componentes' && ' (' + comps.length + ')'}
              </button>
            ))}
          </div>

          {uploadError && (
            <div
              className="banner error-banner"
              style={{
                margin: '12px 0',
                padding: '10px 14px',
                background: '#fef2f2',
                border: '1px solid #f87171',
                borderRadius: '6px',
                color: '#991b1b',
                fontSize: '13px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>{uploadError}</span>
              <button
                type="button"
                onClick={() => setUploadError('')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#991b1b',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>
          )}

          {uploadSuccess && (
            <div
              className="banner success-banner"
              style={{
                margin: '12px 0',
                padding: '10px 14px',
                background: '#f0fdf4',
                border: '1px solid #86efac',
                borderRadius: '6px',
                color: '#166534',
                fontSize: '13px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>{uploadSuccess}</span>
              <button
                type="button"
                onClick={() => setUploadSuccess('')}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#166534',
                  cursor: 'pointer',
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>
          )}

          {tab === 'generales' && (
            <GeneralInfoTab
              current={current}
              onUpdate={onUpdate}
              onPresetApplied={(firstId) => setSelectedCompId(firstId)}
            />
          )}

          {tab === 'componentes' && (
            <ComponentsTab
              current={current}
              selectedCompId={selectedCompId}
              onSelectCompId={setSelectedCompId}
              onUpdate={onUpdate}
              onRequestRemoveComponent={setPendingRemove}
              onGoToDimensions={() => setTab('dimensiones')}
            />
          )}

          {tab === 'dimensiones' && (
            <DimensionalControl current={current} onUpdate={onUpdate} onPieceChange={() => {}} />
          )}

          {tab === 'repuestos' && (
            <PartsAndClosingTab
              current={current}
              onUpdate={onUpdate}
              onRequestRemoveSpare={setPendingRemoveSpare}
            />
          )}

          {tab === 'documentos' && (
            <DocumentsDeliveryTab
              current={current}
              onUpdate={onUpdate}
              onDownloadError={setDownloadError}
              onUploadError={setUploadError}
              onUploadSuccess={setUploadSuccess}
            />
          )}

          {tab === 'cad' && (
            <>
              <CadSectionView
                current={current}
                onUpdate={onUpdate}
                onNotify={(msg) => setUploadSuccess(msg)}
              />
              <ReportClosingCard current={current} onSave={onSave} onStateChange={onStateChange} />
            </>
          )}

          {sectionNext}
        </div>
      </div>

      {pendingRemove && (
        <ConfirmDeleteDialog
          label="Quitar componente"
          title="¿Eliminar componente?"
          itemName={pendingRemove.name}
          description="Se quitará esta pieza y toda su información (fotografías, comentarios y recomendaciones) de este borrador."
          confirmLabel="Eliminar componente"
          onCancel={() => setPendingRemove(null)}
          onConfirm={confirmRemoveComponent}
        />
      )}

      {pendingRemoveSpare && (
        <ConfirmDeleteDialog
          label="Eliminar repuesto"
          title="¿Eliminar repuesto?"
          itemName={
            pendingRemoveSpare.descripcion +
            (pendingRemoveSpare.np ? ` (N/P: ${pendingRemoveSpare.np})` : '')
          }
          description="Se quitará este repuesto del listado y se reenumerarán los elementos restantes."
          confirmLabel="Eliminar repuesto"
          onCancel={() => setPendingRemoveSpare(null)}
          onConfirm={confirmRemoveSpare}
        />
      )}
    </>
  );
};
