import React, { useState, useEffect } from 'react';
import {
  Save,
  Plus,
  X,
  Image as ImageIcon,
  AlertTriangle,
  Check,
  ChevronRight,
  ChevronDown,
  Upload,
  Trash2,
  Sparkles,
  Layers,
  Boxes,
  Maximize2,
  Minimize2,
  Copy,
  Camera,
  RotateCcw,
  Lock,
  AlertCircle,
  History
} from 'lucide-react';
import {
  Evaluation,
  FormTab,
  ComponenteEvaluado,
  TipoCilindro,
  CategoriaComponente,
  PageId,
  PhotoItem,
  EvaluatedPhotoItem,
  MissingRequirementItem,
  EvaluationStepId,
  EvaluationStepInfo
} from '../types/hpi';
import {
  getDetailedMissingRequirements,
  CATALOGO_COMPONENTES_DISPONIBLES,
  crearComponenteEvaluado,
  generarPresetComponentes,
  syncLegacyComponentsMap,
  normalizeOt
} from '../utils/hpiRules';
import { EvaluationStepper } from './EvaluationStepper';
import { processImageFile } from '../utils/imageUtils';
import { getStatusClass } from './EvaluationsTable';
import { ComponentAutomationAssistant } from './ComponentAutomationAssistant';
import { PhotoHubManager } from './PhotoHubManager';
import { consolidarInformeDesdeRecomendaciones } from '../utils/automationEngine';

interface EvaluationFormViewProps {
  current: Evaluation;
  onUpdate: (changes: Partial<Evaluation>) => void;
  onSave: () => void;
  onSubmitToReview: () => void;
  onNavigate: (page: PageId) => void;
  onOpenReopenModal: () => void;
  hasUnsyncedChanges?: boolean;
  onClone?: (evaluation: Evaluation) => void;
  onOpenHistoryModal?: () => void;
}

const TIPOS_CILINDRO: { value: TipoCilindro; label: string }[] = [
  { value: 'Cilindro hidráulico simple', label: 'Cilindro hidráulico simple (Estándar 1 etapa)' },
  { value: 'Cilindro hidráulico telescópico / multietapa', label: 'Cilindro hidráulico telescópico / multietapa (Cuerpos intermedios)' },
  { value: 'Cilindro neumático', label: 'Cilindro neumático' },
  { value: 'Cilindro especial', label: 'Cilindro especial / a medida' }
];

export const EvaluationFormView: React.FC<EvaluationFormViewProps> = ({
  current,
  onUpdate,
  onSave,
  onSubmitToReview,
  onNavigate,
  onOpenReopenModal,
  hasUnsyncedChanges,
  onClone,
  onOpenHistoryModal
}) => {
  const [tab, setTab] = useState<FormTab>('generales');
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [consolidadoMsg, setConsolidadoMsg] = useState<string | null>(null);

  // Estado para acordeón de componentes: conjunto de IDs abiertos
  const [expandedCompIds, setExpandedCompIds] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    (current.componentesEvaluados || []).forEach((c, idx) => {
      init[c.id] = idx === 0; // Primer componente abierto por defecto
    });
    return init;
  });

  // Modal / selector para añadir nuevo componente del catálogo
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>('Todos');
  const [customPosicion, setCustomPosicion] = useState<string>('');

  // Modal para seleccionar fotos de la orden para un componente
  const [activeGalleryModalCompId, setActiveGalleryModalCompId] = useState<string | null>(null);

  // Modal visor de zoom en alta resolución para fotografías
  const [zoomPhoto, setZoomPhoto] = useState<PhotoItem | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setZoomPhoto(null);
      }
    };
    if (zoomPhoto) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [zoomPhoto]);

  const detailedMissing = getDetailedMissingRequirements(current);
  const comps = current.componentesEvaluados || [];

  const getActiveStep = (): EvaluationStepId => {
    if (tab === 'generales') return 'datos';
    if (tab === 'componentes' || tab === 'dimensiones') return 'componentes';
    if (tab === 'repuestos' || tab === 'validacion') return 'repuestos';
    return 'datos';
  };

  const handleStepClick = (step: EvaluationStepInfo) => {
    if (step.page === 'formulario' && step.tab) {
      setTab(step.tab);
    } else {
      onNavigate(step.page);
    }
  };

  const handleGoToRequirement = (req: MissingRequirementItem) => {
    // 1. Cambiar a la pestaña correspondiente
    if (tab !== req.tab) {
      setTab(req.tab);
    }

    // 2. Si pertenece a un componente evaluado, expandir su acordeón
    if (req.compId) {
      setExpandedCompIds(prev => ({ ...prev, [req.compId!]: true }));
    }

    // 3. Scroll suave y resaltado visual con foco automático
    setTimeout(() => {
      let targetEl: HTMLElement | null = null;
      if (req.targetId) {
        targetEl = document.getElementById(req.targetId);
      }
      if (!targetEl && req.compId) {
        targetEl = document.getElementById(`comp-box-${req.compId}`);
      }
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        targetEl.classList.remove('highlight-pulse');
        void targetEl.offsetWidth;
        targetEl.classList.add('highlight-pulse');

        const inputOrTextarea = targetEl.tagName === 'INPUT' || targetEl.tagName === 'TEXTAREA'
          ? targetEl as HTMLInputElement | HTMLTextAreaElement
          : targetEl.querySelector<HTMLInputElement | HTMLTextAreaElement>('input:not([type="hidden"]), textarea, select');
        if (inputOrTextarea) {
          inputOrTextarea.focus();
        }

        setTimeout(() => {
          targetEl?.classList.remove('highlight-pulse');
        }, 2200);
      }
    }, 120);
  };

  const handleFieldChange = (key: keyof Evaluation, value: any) => {
    onUpdate({ [key]: value } as Partial<Evaluation>);
  };

  // Manejo de componentes dinámicos
  const updateComponenteEvaluado = (id: string, patch: Partial<ComponenteEvaluado>) => {
    const updated = comps.map(c => c.id === id ? { ...c, ...patch } : c);
    onUpdate({
      componentesEvaluados: updated,
      componentes: syncLegacyComponentsMap(updated)
    });
  };

  // Añadir una foto proveniente de la galería masiva a un componente
  const handleAddFotoFromGaleria = (componenteId: string, foto: EvaluatedPhotoItem) => {
    const comp = comps.find(c => c.id === componenteId);
    if (!comp) return;
    if (comp.fotos.length >= 6) {
      alert('Este componente ya cuenta con el máximo de 6 fotos permitidas.');
      return;
    }
    if (comp.fotos.some(f => f.id === foto.id)) return;

    const nuevasFotos = [...comp.fotos, { id: foto.id, nombre: foto.nombre, dataUrl: foto.dataUrl }];
    updateComponenteEvaluado(componenteId, { fotos: nuevasFotos });

    // Marcar como asignada en la galería
    if (current.galeriaFotos) {
      const nuevaGaleria = current.galeriaFotos.map(f => f.id === foto.id ? { ...f, asignadoAComponenteId: componenteId } : f);
      onUpdate({ galeriaFotos: nuevaGaleria });
    }
  };

  const handleAddComponente = (tipo: string, categoria: CategoriaComponente, posicion: string = '') => {
    const nuevo = crearComponenteEvaluado(tipo, categoria, posicion || customPosicion);
    const updated = [...comps, nuevo];
    onUpdate({
      componentesEvaluados: updated,
      componentes: syncLegacyComponentsMap(updated)
    });
    setExpandedCompIds(prev => ({ ...prev, [nuevo.id]: true }));
    setShowAddModal(false);
    setCustomPosicion('');
  };

  const handleDuplicateComponente = (c: ComponenteEvaluado) => {
    const copia: ComponenteEvaluado = {
      ...c,
      id: 'comp-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      posicion: c.posicion ? `${c.posicion} (Copia)` : 'Duplicado',
      fotos: [] // Las fotos se toman nuevas para el duplicado
    };
    const updated = [...comps, copia];
    onUpdate({
      componentesEvaluados: updated,
      componentes: syncLegacyComponentsMap(updated)
    });
    setExpandedCompIds(prev => ({ ...prev, [copia.id]: true }));
  };

  const handleRemoveComponente = (id: string, nombre: string) => {
    if (comps.length <= 1) {
      alert('Debe existir al menos un componente evaluado en el informe.');
      return;
    }
    if (confirm(`¿Está seguro de eliminar el componente "${nombre}"? Esta acción borrará sus fotos y hallazgos registrados.`)) {
      const updated = comps.filter(c => c.id !== id);
      onUpdate({
        componentesEvaluados: updated,
        componentes: syncLegacyComponentsMap(updated)
      });
    }
  };

  const toggleExpand = (id: string) => {
    setExpandedCompIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const all: Record<string, boolean> = {};
    comps.forEach(c => { all[c.id] = true; });
    setExpandedCompIds(all);
  };

  const collapseAll = () => {
    const all: Record<string, boolean> = {};
    comps.forEach(c => { all[c.id] = false; });
    setExpandedCompIds(all);
  };

  // Manejo de presets según Tipo de Cilindro y Número de Etapas
  const handleApplyPreset = () => {
    const tipo = current.tipoCilindro || 'Cilindro hidráulico simple';
    const etapas = current.numeroEtapas || 1;
    if (confirm(`¿Desea reconfigurar los componentes evaluados según la arquitectura de "${tipo}" (${etapas} etapas)? Los componentes actuales serán reemplazados por el preset oficial.`)) {
      const preset = generarPresetComponentes(tipo, etapas);
      onUpdate({
        componentesEvaluados: preset,
        componentes: syncLegacyComponentsMap(preset)
      });
      const exp: Record<string, boolean> = {};
      preset.forEach((c, idx) => { exp[c.id] = idx === 0; });
      setExpandedCompIds(exp);
      alert(`Preset de componentes aplicado: ${preset.length} componentes listos para evaluación.`);
    }
  };

  // Manejo de carga de foto en Recepción
  const handleUploadReceptionPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setProcessingPhoto(true);
      const photoItem = await processImageFile(file);
      onUpdate({ recepcionFoto: photoItem });
    } catch (err) {
      console.error('Error procesando imagen de recepción:', err);
      alert('No se pudo procesar la imagen seleccionada.');
    } finally {
      setProcessingPhoto(false);
      e.target.value = '';
    }
  };

  // Manejo de carga de fotos en Componentes Evaluados (2 a 6 por componente)
  const handleUploadComponentPhoto = async (comp: ComponenteEvaluado, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (comp.fotos.length >= 6) {
      alert('Se permite un máximo de 6 fotografías por componente.');
      return;
    }
    try {
      setProcessingPhoto(true);
      const photoItem = await processImageFile(file);
      updateComponenteEvaluado(comp.id, {
        fotos: [...comp.fotos, photoItem]
      });
    } catch (err) {
      console.error(`Error procesando foto de ${comp.tipo}:`, err);
      alert('No se pudo procesar la imagen seleccionada.');
    } finally {
      setProcessingPhoto(false);
      e.target.value = '';
    }
  };

  const handleConsolidarTodo = () => {
    const resultado = consolidarInformeDesdeRecomendaciones(current);
    onUpdate({
      repuestos: resultado.repuestos,
      trabajos: resultado.trabajos,
      conclusiones: resultado.conclusiones
    });
    setConsolidadoMsg(
      `¡Consolidación exitosa! Se consolidaron ${resultado.trabajos.length} trabajos de taller (Sección 8) y ${resultado.conclusiones.length} conclusiones técnicas (Sección 9). La lista de repuestos requeridos (Sección 7) se mantiene según tu ingreso manual.`
    );
    setTimeout(() => setConsolidadoMsg(null), 6000);
  };

  const renderTextField = (label: string, key: keyof Evaluation, placeholder = '') => (
    <label className="field" key={String(key)} id={`field-${String(key)}`}>
      <span>{label}</span>
      <input
        value={String(current[key] || '')}
        placeholder={placeholder}
        onChange={e => handleFieldChange(key, e.target.value)}
      />
    </label>
  );

  return (
    <>
      <div className="page-head form-head">
        <div>
          <button className="back" onClick={() => onNavigate('evaluaciones')}>
            ← Volver a evaluaciones
          </button>
          <h1>{current.ev}</h1>
          <p>
            {current.ot ? `OT ${normalizeOt(current.ot)}` : 'Sin OT asignada'} · Revisión R
            {String(current.revision).padStart(2, '0')} · {current.tipoCilindro || 'Cilindro simple'}
          </p>
        </div>
        <div className="form-head-right" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span className={`status ${getStatusClass(current.estado)}`}>
            {current.estado}
          </span>
          {hasUnsyncedChanges ? (
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#b45309', background: '#fef3c7', padding: '3px 8px', borderRadius: '12px', border: '1px solid #fde68a', whiteSpace: 'nowrap' }}>
              ● Cambios sin sincronizar
            </span>
          ) : (
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#166534', background: '#f0fdf4', padding: '3px 8px', borderRadius: '12px', border: '1px solid #bbf7d0', whiteSpace: 'nowrap' }}>
              ✓ Sincronizado
            </span>
          )}
          {onOpenHistoryModal && (
            <button
              type="button"
              className="outline"
              onClick={onOpenHistoryModal}
              title="Ver historial de revisiones y trazabilidad de esta orden"
              style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '12px' }}
            >
              <History size={14} /> Historial
            </button>
          )}
          {(current.estado === 'Aprobada' || current.estado === 'Emitida') ? (
            <button
              type="button"
              className="primary"
              onClick={onOpenReopenModal}
              style={{
                background: '#d97706',
                borderColor: '#b45309',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <RotateCcw size={15} /> Corregir / Reabrir
            </button>
          ) : (
            <button className="outline" onClick={onSave}>
              <Save size={16} /> Guardar avance
            </button>
          )}
        </div>
      </div>

      {/* Banner de Modo Sólo Lectura para evaluaciones Aprobadas o Emitidas */}
      {(current.estado === 'Aprobada' || current.estado === 'Emitida') && (
        <div className="locked-evaluation-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Lock size={19} style={{ color: '#0369a1', flexShrink: 0 }} />
            <div>
              <strong>Evaluación en modo sólo lectura ({current.estado} · R{String(current.revision).padStart(2, '0')}).</strong>
              <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#334155' }}>
                Los datos técnicos e informes emitidos están protegidos. Para modificar valores técnicos, fotos o tolerancias, genera una nueva revisión oficial.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="outline"
            onClick={onOpenReopenModal}
            style={{ whiteSpace: 'nowrap', fontWeight: 600, borderColor: '#d97706', color: '#b45309', background: '#fff' }}
          >
            <RotateCcw size={14} style={{ marginRight: '6px' }} /> Iniciar Revisión R{String(current.revision + 1).padStart(2, '0')}
          </button>
        </div>
      )}

      {/* Banner Informativo de Revisión Activa R0X */}
      {current.revision > 1 && current.estado !== 'Aprobada' && current.estado !== 'Emitida' && (
        <div className="revision-active-banner">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <div style={{ background: '#fef3c7', padding: '8px', borderRadius: '8px', color: '#b45309', flexShrink: 0 }}>
              <AlertCircle size={20} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '14px', color: '#92400e' }}>
                  EDITANDO REVISIÓN R{String(current.revision).padStart(2, '0')} (Borrador)
                </strong>
                <span style={{ fontSize: '11px', fontWeight: 700, background: '#fde68a', color: '#92400e', padding: '2px 8px', borderRadius: '12px', border: '1px solid #f59e0b' }}>
                  NUEVA REVISIÓN ACTIVA
                </span>
              </div>
              {current.motivo && (
                <div style={{ marginTop: '5px', fontSize: '13px', color: '#78350f' }}>
                  <strong>Motivo registrado de reapertura:</strong> {current.motivo}
                </div>
              )}
              <div style={{ marginTop: '5px', fontSize: '11px', color: '#92400e', opacity: 0.9 }}>
                Nota: Los informes emitidos en la versión anterior se conservan protegidos en el Historial. Al terminar tus ajustes, genera el nuevo Word para emitir la revisión oficial R{String(current.revision).padStart(2, '0')}.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Stepper de Ciclo de Vida y Avance Global (UX Fase 2) */}
      <EvaluationStepper
        current={current}
        activeStep={getActiveStep()}
        onStepClick={handleStepClick}
      />

      <div className="form-layout">
        <div className="form-main">
          {/* Sub-navegación contextual solo en Paso 2 (Inspección vs Control Dimensional) */}
          {(tab === 'componentes' || tab === 'dimensiones') && (
            <div className="step-subnav-pills">
              <button
                type="button"
                className={`subnav-pill ${tab === 'componentes' ? 'subnav-pill-active' : ''}`}
                onClick={() => setTab('componentes')}
              >
                <Boxes size={15} /> PASO 2.1 · Inspección y Fotos de Piezas ({comps.length})
              </button>
              <button
                type="button"
                className={`subnav-pill ${tab === 'dimensiones' ? 'subnav-pill-active' : ''}`}
                onClick={() => setTab('dimensiones')}
              >
                <Layers size={15} /> PASO 2.2 · Control Dimensional (Metrología)
              </button>
            </div>
          )}

          {/* Pestaña 1: Datos Generales y Clasificación */}
          {tab === 'generales' && (
            <>
              <div className="section form-section">
                <div className="section-head">
                  <h2>1. Datos generales (HPI-OP-F004)</h2>
                  <span className="counter" style={{ background: '#f0fdf4', color: '#166534', border: '1px solid #bbf7d0', fontWeight: 600 }}>
                    Identificador de evaluación: {current.ev}
                  </span>
                </div>
                <p className="subtle">Campos de cabecera de la orden y del cliente según formato físico oficial.</p>
                <div className="form-grid">
                  {renderTextField('Cliente / Razón Social', 'cliente', 'Nombre de la empresa')}
                  {renderTextField('Orden de Trabajo (OT)', 'ot', 'Ej: 2045')}
                  {renderTextField('Atención Sr.', 'atencion', 'Contacto o responsable')}
                  {renderTextField('Fecha de evaluación', 'fecha', 'AAAA-MM-DD')}
                  {renderTextField('Referencia del cliente', 'referencia', 'N° cotización u orden de compra')}
                  {renderTextField('N° Guía de remisión', 'guia', 'GR-XXXXX')}
                </div>
              </div>

              {/* Bloque 3: Datos del Componente Principal y Clasificación Multi-etapa */}
              <div className="section form-section">
                <div className="section-head">
                  <h2>2. Datos del componente hidráulico</h2>
                  <span className="counter" style={{ background: '#e0f2fe', color: '#0369a1', fontWeight: 600 }}>
                    Bloque 3 Oficial
                  </span>
                </div>
                <p className="subtle">
                  Identificación técnica del equipo y arquitectura del cilindro (CONTEXTO 1.md, punto 5).
                </p>

                <div className="form-grid" style={{ marginBottom: '16px' }}>
                  {/* Selector de Tipo de Cilindro */}
                  <label className="field" id="field-tipoCilindro" style={{ gridColumn: 'span 2' }}>
                    <span style={{ fontWeight: 700, color: '#0369a1' }}>Tipo de cilindro (Arquitectura)*:</span>
                    <select
                      value={current.tipoCilindro || 'Cilindro hidráulico simple'}
                      onChange={e => handleFieldChange('tipoCilindro', e.target.value as TipoCilindro)}
                      style={{ padding: '8px', borderRadius: '6px', border: '1px solid #38bdf8', fontWeight: 600 }}
                    >
                      {TIPOS_CILINDRO.map(t => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </select>
                  </label>

                  {/* Número de etapas si es telescópico */}
                  {current.tipoCilindro === 'Cilindro hidráulico telescópico / multietapa' && (
                    <label className="field">
                      <span style={{ fontWeight: 700, color: '#0369a1' }}>Número de etapas*:</span>
                      <input
                        type="number"
                        min="2"
                        max="8"
                        value={current.numeroEtapas || 2}
                        onChange={e => handleFieldChange('numeroEtapas', parseInt(e.target.value) || 2)}
                        style={{ padding: '8px', borderRadius: '6px', border: '1px solid #38bdf8', fontWeight: 600 }}
                      />
                    </label>
                  )}

                  {/* Botón para aplicar preset */}
                  <div style={{ display: 'flex', alignItems: 'flex-end', paddingBottom: '6px' }}>
                    <button
                      type="button"
                      className="outline"
                      onClick={handleApplyPreset}
                      style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px' }}
                    >
                      <Layers size={16} /> Reconfigurar componentes por preset
                    </button>
                  </div>
                </div>

                <div className="form-grid">
                  {renderTextField('Descripción del componente', 'descripcion', 'Ej: Cilindro telescópico de volteo')}
                  {renderTextField('Marca', 'marca', 'Ej: Komatsu / Caterpillar')}
                  {renderTextField('Modelo', 'modelo', 'Ej: HM-200')}
                  {renderTextField('N° de serie', 'serie', 'Número de serie grabado')}
                  {renderTextField('N° de parte', 'parte', 'Código de catálogo')}
                  {renderTextField('Horas estimadas de trabajo', 'horas', 'Horas de uso')}
                  {renderTextField('Aplicación del componente', 'aplicacion', 'Ej: Tolva de volteo / Levante')}
                </div>
              </div>

              <div className="section form-section">
                <h2>3. Datos de la máquina / equipo</h2>
                <div className="form-grid">
                  {renderTextField('Descripción de la máquina', 'maquinaDescripcion', 'Ej: Camión tolva')}
                  {renderTextField('Marca de la máquina', 'maquinaMarca', 'Ej: Caterpillar')}
                  {renderTextField('Modelo de la máquina', 'maquinaModelo', 'Ej: 777D')}
                  {renderTextField('N° de serie de la máquina', 'maquinaSerie', 'Serie del chasis')}
                  {renderTextField('Horómetro del equipo', 'horometro', 'Lectura de horómetro')}
                </div>
              </div>
            </>
          )}

          {/* Pestaña 2: Recepción + Componentes Evaluados Dinámicos */}
          {tab === 'componentes' && (
            <>
              {/* Bandeja de Fotografías de la Orden (Carga Masiva WhatsApp + Clasificación IA) */}
              <PhotoHubManager
                galeriaFotos={current.galeriaFotos || []}
                componentes={comps}
                recepcionFoto={current.recepcionFoto}
                contextoCilindro={{
                  descripcion: current.descripcion,
                  tipoCilindro: current.tipoCilindro,
                  numeroEtapas: current.numeroEtapas,
                  aplicacion: current.aplicacion,
                  marca: current.marca,
                  modelo: current.modelo,
                  serie: current.serie,
                  parte: current.parte,
                  horas: current.horas,
                  maquinaDescripcion: current.maquinaDescripcion,
                  maquinaMarca: current.maquinaMarca,
                  maquinaModelo: current.maquinaModelo,
                  maquinaSerie: current.maquinaSerie,
                  horometro: current.horometro
                }}
                onUpdateGaleria={fotos => onUpdate({ galeriaFotos: fotos })}
                onUpdateComponenteFotos={(compId, fotos) => updateComponenteEvaluado(compId, { fotos })}
                onSetRecepcionFoto={foto => onUpdate({ recepcionFoto: foto })}
              />

              {/* Sección 4: Recepción */}
              <div className="section form-section" id="section-recepcion-foto">
                <div className="section-head">
                  <h2>4. Recepción del cilindro</h2>
                  <span className={`counter ${current.recepcionFoto ? 'status-approved' : ''}`}>
                    {current.recepcionFoto ? 'Fotografía cargada' : 'Obligatorio'}
                  </span>
                </div>
                <p className="subtle">
                  Registro del ingreso del equipo a planta. <strong>Requisito obligatorio</strong> para enviar a revisión.
                </p>

                <div className="reception-container">
                  {current.recepcionFoto ? (
                    <div className="reception-preview-box">
                      <img
                        src={current.recepcionFoto.dataUrl}
                        alt={current.recepcionFoto.nombre}
                        className="reception-img"
                        onClick={() => setZoomPhoto(current.recepcionFoto)}
                        style={{ cursor: 'zoom-in' }}
                        title="Clic para ampliar fotografía de recepción (Zoom)"
                      />
                      <span className="photo-caption">{current.recepcionFoto.nombre}</span>
                      <div className="reception-actions">
                        <label className="upload-button">
                          <Upload size={15} /> Cambiar fotografía
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleUploadReceptionPhoto}
                            disabled={processingPhoto}
                          />
                        </label>
                        <button
                          className="outline"
                          onClick={() => onUpdate({ recepcionFoto: null })}
                          title="Eliminar foto de recepción"
                        >
                          <Trash2 size={15} /> Quitar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="photo-add-label" style={{ minHeight: '160px' }}>
                      <ImageIcon size={32} />
                      <span>Subir fotografía obligatoria de Recepción</span>
                      <small style={{ color: '#829da6' }}>Haz clic aquí para seleccionar una imagen (JPG / PNG)</small>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadReceptionPhoto}
                        disabled={processingPhoto}
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Barra de cabecera de Componentes Dinámicos */}
              <div id="section-catalogo-componentes" style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '16px',
                padding: '12px 16px',
                background: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #e2e8f0'
              }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', color: '#0f172a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Boxes size={20} color="#0284c7" />
                    5. Componentes Evaluados ({comps.length})
                  </h2>
                  <small style={{ color: '#64748b' }}>
                    Arquitectura: {current.tipoCilindro || 'Simple'} · Lista dinámica de piezas inspeccionadas
                  </small>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    className="outline"
                    style={{ fontSize: '12px', padding: '6px 10px' }}
                    onClick={expandAll}
                    title="Desplegar todos"
                  >
                    <Maximize2 size={14} /> Expandir todos
                  </button>
                  <button
                    type="button"
                    className="outline"
                    style={{ fontSize: '12px', padding: '6px 10px' }}
                    onClick={collapseAll}
                    title="Plegar todos"
                  >
                    <Minimize2 size={14} /> Plegar todos
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    style={{
                      background: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      padding: '8px 14px',
                      borderRadius: '6px',
                      fontWeight: 600,
                      fontSize: '13px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px'
                    }}
                  >
                    <Plus size={16} /> Agregar componente del catálogo
                  </button>
                </div>
              </div>

              {/* Modal de selección de componente del catálogo */}
              {showAddModal && (
                <div style={{
                  background: '#ffffff',
                  border: '2px solid #0284c7',
                  borderRadius: '8px',
                  padding: '20px',
                  marginBottom: '20px',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.1)'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                    <h3 style={{ margin: 0, color: '#0369a1', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Plus size={18} /> Seleccionar Componente del Catálogo Maestro
                    </h3>
                    <button
                      type="button"
                      className="outline"
                      onClick={() => setShowAddModal(false)}
                      style={{ padding: '4px 8px' }}
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <p style={{ margin: '0 0 12px 0', fontSize: '13px', color: '#64748b' }}>
                    Seleccione el tipo de pieza a evaluar según el catálogo oficial (CONTEXTO 1.md, punto 8):
                  </p>

                  {/* Filtro por categoría */}
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
                    {['Todos', 'Principales', 'Intermedios', 'Mecánicos', 'Conexiones', 'Sellado'].map(cat => (
                      <button
                        key={cat}
                        type="button"
                        className={selectedCatFilter === cat ? 'tab-active' : 'outline'}
                        onClick={() => setSelectedCatFilter(cat)}
                        style={{ fontSize: '12px', padding: '4px 10px', borderRadius: '16px' }}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {/* Posición / Etapa opcional previa */}
                  <div style={{ marginBottom: '16px', display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <span style={{ fontSize: '12px', fontWeight: 600, color: '#334155' }}>
                      Posición / Etapa opcional:
                    </span>
                    <input
                      type="text"
                      placeholder="Ej: Etapa 2, Posterior, Horquilla delantera..."
                      value={customPosicion}
                      onChange={e => setCustomPosicion(e.target.value)}
                      style={{ fontSize: '12px', padding: '6px 10px', width: '260px' }}
                    />
                  </div>

                  {/* Grid de opciones del catálogo */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '10px', maxHeight: '280px', overflowY: 'auto' }}>
                    {CATALOGO_COMPONENTES_DISPONIBLES
                      .filter(c => selectedCatFilter === 'Todos' || c.categoria === selectedCatFilter)
                      .map(catItem => (
                        <div
                          key={catItem.tipo}
                          onClick={() => handleAddComponente(catItem.tipo, catItem.categoria)}
                          style={{
                            padding: '10px 12px',
                            border: '1px solid #cbd5e1',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            background: '#f8fafc',
                            transition: 'all 0.2s'
                          }}
                          onMouseEnter={e => (e.currentTarget.style.borderColor = '#0284c7')}
                          onMouseLeave={e => (e.currentTarget.style.borderColor = '#cbd5e1')}
                        >
                          <div style={{ fontWeight: 600, fontSize: '13px', color: '#0f172a' }}>
                            {catItem.tipo}
                          </div>
                          <div style={{ fontSize: '11px', color: '#0369a1', marginTop: '2px', fontWeight: 600 }}>
                            {catItem.categoria}
                          </div>
                          <div style={{ fontSize: '11px', color: '#64748b', marginTop: '4px' }}>
                            {catItem.descripcion}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Lista Dinámica con Acordeón */}
              {comps.map((c, i) => {
                const isExpanded = !!expandedCompIds[c.id];
                const hasValidPhotos = c.fotos.length >= 2 && c.fotos.length <= 6;

                return (
                  <div className="section form-section" key={c.id} id={`comp-box-${c.id}`} style={{ border: '1px solid #cbd5e1', borderRadius: '8px', marginBottom: '16px' }}>
                    {/* Header del acordeón */}
                    <div
                      onClick={() => toggleExpand(c.id)}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: 'pointer',
                        userSelect: 'none',
                        paddingBottom: isExpanded ? '12px' : '0',
                        borderBottom: isExpanded ? '1px solid #e2e8f0' : 'none'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                        {isExpanded ? <ChevronDown size={20} color="#0284c7" /> : <ChevronRight size={20} color="#64748b" />}
                        <div>
                          <h3 style={{ margin: 0, fontSize: '16px', color: '#0f172a' }}>
                            5.{i + 1} {c.tipo} {c.posicion ? `· ${c.posicion}` : ''}
                          </h3>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                            <span style={{ fontSize: '11px', background: '#f1f5f9', color: '#475569', padding: '2px 6px', borderRadius: '4px' }}>
                              {c.categoria}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }} onClick={e => e.stopPropagation()}>
                        <span className={`counter ${hasValidPhotos ? 'status-approved' : ''}`}>
                          {c.fotos.length} de 6 fotos {hasValidPhotos ? '✓' : '(Mín. 2)'}
                        </span>
                        <button
                          type="button"
                          className="outline"
                          style={{ padding: '4px 8px', fontSize: '12px' }}
                          onClick={() => handleDuplicateComponente(c)}
                          title="Duplicar componente"
                        >
                          <Copy size={13} />
                        </button>
                        <button
                          type="button"
                          className="outline"
                          style={{ padding: '4px 8px', fontSize: '12px', color: '#dc2626' }}
                          onClick={() => handleRemoveComponente(c.id, `${c.tipo} ${c.posicion || ''}`)}
                          title="Eliminar componente"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {/* Cuerpo expandido del componente */}
                    {isExpanded && (
                      <div style={{ marginTop: '16px' }}>
                        {/* Cuadrícula de Fotografías */}
                        <div style={{ marginBottom: '16px' }}>
                          <span style={{ fontSize: '13px', fontWeight: 600, color: '#334155' }}>
                            Evidencia fotográfica (2 a 6 fotografías en filas de 2 columnas para el informe):
                          </span>
                          <div className="photo-grid" style={{ marginTop: '8px' }}>
                            {c.fotos.map((f: PhotoItem, index: number) => (
                              <div className="photo-cell" key={f.id || index}>
                                <img
                                  src={f.dataUrl}
                                  alt={f.nombre}
                                  className="photo-thumb"
                                  onClick={() => setZoomPhoto(f)}
                                  title="Clic para ampliar imagen (Zoom)"
                                />
                                <span className="photo-caption" title={f.nombre}>{f.nombre}</span>
                                <button
                                  className="delete-btn"
                                  title="Eliminar fotografía"
                                  onClick={() =>
                                    updateComponenteEvaluado(c.id, {
                                      fotos: c.fotos.filter((_, j) => j !== index)
                                    })
                                  }
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            ))}

                            {c.fotos.length < 6 && (
                              <>
                                <label className="photo-add-label">
                                  <Plus size={24} />
                                  <span>Añadir fotografía ({c.fotos.length + 1}/6)</span>
                                  <small style={{ color: '#88a3ac' }}>Subir imagen local</small>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={e => handleUploadComponentPhoto(c, e)}
                                    disabled={processingPhoto}
                                  />
                                </label>

                                {current.galeriaFotos && current.galeriaFotos.length > 0 && (
                                  <div
                                    className="photo-add-label"
                                    onClick={() => setActiveGalleryModalCompId(c.id)}
                                    style={{ cursor: 'pointer', background: '#f0f9ff', borderColor: '#7dd3fc' }}
                                    title="Seleccionar entre las fotos cargadas de la orden"
                                  >
                                    <ImageIcon size={24} color="#0284c7" />
                                    <span style={{ color: '#0369a1', fontWeight: 600 }}>Elegir de Bandeja</span>
                                    <small style={{ color: '#0284c7' }}>Fotos WhatsApp ({current.galeriaFotos.length})</small>
                                  </div>
                                )}
                              </>
                            )}
                          </div>

                          {/* Fotos Recomendadas por IA en la Bandeja de WhatsApp para este componente */}
                          {(() => {
                            const galeria = current.galeriaFotos || [];
                            const tipoComp = c.tipo.toLowerCase();
                            const sugeridas = galeria.filter(f => {
                              if (c.fotos.some(cf => cf.id === f.id)) return false;
                              const compSug = (f.componenteSugerido || '').toLowerCase();
                              if (tipoComp.includes('camisa') || tipoComp.includes('cilindro')) return compSug.includes('camisa') || compSug.includes('cilindro');
                              if (tipoComp.includes('vástago') || tipoComp.includes('vastago')) return compSug.includes('vástago') || compSug.includes('vastago');
                              if (tipoComp.includes('tapa')) return compSug.includes('tapa');
                              if (tipoComp.includes('pistón') || tipoComp.includes('piston')) return compSug.includes('pistón') || compSug.includes('piston');
                              if (tipoComp.includes('bocina')) return compSug.includes('bocina');
                              if (tipoComp.includes('rótula') || tipoComp.includes('rotula')) return compSug.includes('rótula') || compSug.includes('rotula');
                              if (tipoComp.includes('cuerpo intermedio')) return compSug.includes('intermedio');
                              return false;
                            });

                            if (sugeridas.length === 0) return null;

                            return (
                              <div style={{ marginTop: '10px', background: '#f8fafc', border: '1px dashed #7dd3fc', borderRadius: '6px', padding: '10px 12px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                  <span style={{ fontSize: '12px', fontWeight: 700, color: '#0369a1', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <Sparkles size={14} /> Fotos recomendadas por IA en la bandeja de la orden ({sugeridas.length}):
                                  </span>
                                  <button
                                    type="button"
                                    className="outline"
                                    style={{ fontSize: '11px', padding: '2px 8px' }}
                                    onClick={() => setActiveGalleryModalCompId(c.id)}
                                  >
                                    Ver todas las fotos ({galeria.length})
                                  </button>
                                </div>

                                <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '6px' }}>
                                  {sugeridas.map(f => (
                                    <div
                                      key={f.id}
                                      style={{
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        background: '#ffffff',
                                        border: f.esEvidenciaDeHallazgo ? '2px solid #0284c7' : '1px solid #cbd5e1',
                                        borderRadius: '6px',
                                        padding: '4px',
                                        width: '110px',
                                        flexShrink: 0
                                      }}
                                    >
                                      <img src={f.dataUrl} alt={f.nombre} style={{ width: '102px', height: '70px', objectFit: 'cover', borderRadius: '4px' }} />
                                      {f.esEvidenciaDeHallazgo && (
                                        <span style={{ fontSize: '9px', background: '#0284c7', color: '#ffffff', padding: '1px 4px', borderRadius: '3px', marginTop: '3px', fontWeight: 700 }}>
                                          🎯 Evidencia
                                        </span>
                                      )}
                                      <span style={{ fontSize: '10px', color: '#475569', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', width: '100px', textAlign: 'center', marginTop: '2px' }} title={f.zonaDetectada || f.nombre}>
                                        {f.zonaDetectada || f.nombre}
                                      </span>
                                      <button
                                        type="button"
                                        disabled={c.fotos.length >= 6}
                                        onClick={() => handleAddFotoFromGaleria(c.id, f)}
                                        style={{
                                          marginTop: '4px',
                                          fontSize: '10px',
                                          padding: '2px 6px',
                                          width: '100%',
                                          background: c.fotos.length >= 6 ? '#cbd5e1' : '#0284c7',
                                          color: '#ffffff',
                                          border: 'none',
                                          borderRadius: '4px',
                                          cursor: c.fotos.length >= 6 ? 'not-allowed' : 'pointer',
                                          fontWeight: 600
                                        }}
                                      >
                                        + Usar foto
                                      </button>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })()}
                        </div>

                        {/* Asistente de Matriz Maestra adaptado al tipo de componente con Contexto Operativo */}
                        <ComponentAutomationAssistant
                          componentName={c.tipo}
                          posicion={c.posicion}
                          currentComentario={c.comentario}
                          currentRecomendacion={c.recomendacion}
                          contextoCilindro={{
                            descripcion: current.descripcion,
                            tipoCilindro: current.tipoCilindro,
                            numeroEtapas: current.numeroEtapas,
                            aplicacion: current.aplicacion,
                            marca: current.marca,
                            modelo: current.modelo,
                            serie: current.serie,
                            parte: current.parte,
                            horas: current.horas,
                            maquinaDescripcion: current.maquinaDescripcion,
                            maquinaMarca: current.maquinaMarca,
                            maquinaModelo: current.maquinaModelo,
                            maquinaSerie: current.maquinaSerie,
                            horometro: current.horometro
                          }}
                          onApply={(nuevoComentario, nuevaRecomendacion, _idRecs) => {
                            updateComponenteEvaluado(c.id, {
                              comentario: nuevoComentario,
                              recomendacion: nuevaRecomendacion
                            });
                          }}
                        />

                        {/* Textos editables por el técnico */}
                        <label className="field" id={`comp-comentario-${c.id}`} style={{ marginTop: '12px' }}>
                          <span>Comentarios / Observaciones técnicas (Editable)</span>
                          <textarea
                            value={c.comentario}
                            onChange={e => updateComponenteEvaluado(c.id, { comentario: e.target.value })}
                            placeholder="Describa el estado visual, rayas, melladuras, picaduras o desgaste detectado..."
                            rows={3}
                          />
                        </label>

                        <label className="field" id={`comp-recomendacion-${c.id}`}>
                          <span>Recomendaciones técnicas (Editable)</span>
                          <textarea
                            value={c.recomendacion}
                            onChange={e => updateComponenteEvaluado(c.id, { recomendacion: e.target.value })}
                            placeholder="Acciones requeridas (cambio, pulido, rectificado, bruñido, etc.)..."
                            rows={3}
                          />
                        </label>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}

          {/* Pestaña 3: Control Dimensional */}
          {tab === 'dimensiones' && (
            <div className="section form-section">
              <h2>6. Control dimensional (Casillas independientes)</h2>
              <p className="subtle">
                Regla confirmada: Cada casilla es independiente (A1 de camisa ≠ A1 de vástago). No existen
                tolerancias calculadas ni veredicto automático de conformidad en el sistema.
              </p>

              {['Camisa', 'Vástago', 'Tapa principal', 'Pistón'].map(k => (
                <div key={k} className="dimension-block">
                  <h3>{k}</h3>
                  <div className="dimension-grid">
                    {(k === 'Camisa' || k === 'Vástago'
                      ? ['A1', 'A2', 'A3', 'A4', 'C', 'D', 'E', 'F', 'G', 'H', 'I']
                      : ['A', 'B', 'C', 'D']
                    ).map(d => (
                      <label className="field" key={d}>
                        <span>{d} (mm)</span>
                        <input
                          placeholder="0.00"
                          value={current.dimensiones?.[k]?.[d] || ''}
                          onChange={e => {
                            const val = e.target.value;
                            const prev = current.dimensiones || {};
                            const compDims = prev[k] || {};
                            onUpdate({
                              dimensiones: {
                                ...prev,
                                [k]: { ...compDims, [d]: val }
                              }
                            });
                          }}
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pestaña 4: Repuestos y Cierre (Decisión D-HPI-029) */}
          {tab === 'repuestos' && (
            <>
              {/* Card de automatización Matriz Maestra */}
              <div className="section form-section" style={{
                background: 'linear-gradient(135deg, rgba(2, 132, 199, 0.08) 0%, rgba(14, 165, 233, 0.12) 100%)',
                border: '1px solid #38bdf8',
                padding: '16px 20px',
                borderRadius: '8px',
                marginBottom: '20px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h3 style={{ margin: 0, color: '#0369a1', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Sparkles size={18} /> Automatización de Maquinados y Conclusiones
                    </h3>
                    <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#475569' }}>
                      Genera automáticamente los trabajos mecánicos en taller (Sección 8) y las conclusiones técnicas (Sección 9) según las recomendaciones aprobadas en los {comps.length} componentes evaluados. (El listado de repuestos de la Sección 7 se ingresa manualmente).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleConsolidarTodo}
                    style={{
                      background: '#0284c7',
                      color: '#ffffff',
                      border: 'none',
                      padding: '10px 16px',
                      borderRadius: '6px',
                      fontWeight: 700,
                      fontSize: '13px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.1)'
                    }}
                  >
                    <Sparkles size={16} /> Auto-completar Maquinados y Conclusiones
                  </button>
                </div>
                {consolidadoMsg && (
                  <div style={{ marginTop: '12px', padding: '8px 12px', background: '#dcfce7', color: '#15803d', borderRadius: '6px', fontSize: '13px', fontWeight: 600 }}>
                    {consolidadoMsg}
                  </div>
                )}
              </div>

              <div className="section form-section" id="section-repuestos-requeridos">
                <h2>7. Listado de repuestos requeridos</h2>
                <p className="subtle">
                  Campos requeridos: <strong>ITEM · DESCRIPCIÓN · N/P · CANT.</strong>
                </p>
                <div className="spare-head">
                  <span>ÍTEM</span>
                  <span>DESCRIPCIÓN</span>
                  <span>N/P</span>
                  <span>CANT.</span>
                </div>

                {current.repuestos.map((s, i) => (
                  <div className="spare-row" key={i}>
                    <b>{i + 1}</b>
                    <input
                      placeholder="Descripción del repuesto"
                      value={s.descripcion}
                      onChange={e => {
                        const val = e.target.value;
                        onUpdate({
                          repuestos: current.repuestos.map((row, j) =>
                            j === i ? { ...row, descripcion: val } : row
                          )
                        });
                      }}
                    />
                    <input
                      placeholder="N° de parte"
                      value={s.np}
                      onChange={e => {
                        const val = e.target.value;
                        onUpdate({
                          repuestos: current.repuestos.map((row, j) =>
                            j === i ? { ...row, np: val } : row
                          )
                        });
                      }}
                    />
                    <input
                      placeholder="Cantidad"
                      value={s.cantidad}
                      onChange={e => {
                        const val = e.target.value;
                        onUpdate({
                          repuestos: current.repuestos.map((row, j) =>
                            j === i ? { ...row, cantidad: val } : row
                          )
                        });
                      }}
                    />
                  </div>
                ))}

                <button
                  className="add-line"
                  onClick={() =>
                    onUpdate({
                      repuestos: [
                        ...current.repuestos,
                        {
                          item: current.repuestos.length + 1,
                          descripcion: '',
                          np: '',
                          cantidad: '1'
                        }
                      ]
                    })
                  }
                >
                  <Plus size={15} /> Agregar repuesto
                </button>
              </div>

              <div className="section form-section" id="section-trabajos-taller">
                <h2>8. Maquinados y recuperaciones</h2>
                <p className="subtle">Detalle de trabajos mecánicos en taller.</p>
                {current.trabajos.map((w, i) => (
                  <textarea
                    className="fulltext"
                    key={i}
                    value={w}
                    placeholder="Descripción del trabajo..."
                    onChange={e => {
                      const val = e.target.value;
                      onUpdate({
                        trabajos: current.trabajos.map((v, j) => (i === j ? val : v))
                      });
                    }}
                    rows={2}
                  />
                ))}
                <button
                  className="add-line"
                  onClick={() => onUpdate({ trabajos: [...current.trabajos, ''] })}
                >
                  <Plus size={15} /> Agregar trabajo
                </button>
              </div>

              <div className="section form-section" id="section-conclusiones-tecnicas">
                <h2>9. Conclusiones técnicas</h2>
                {current.conclusiones.map((v, i) => (
                  <textarea
                    className="fulltext"
                    key={i}
                    value={v}
                    placeholder="Conclusión diagnóstica..."
                    onChange={e => {
                      const val = e.target.value;
                      onUpdate({
                        conclusiones: current.conclusiones.map((w, j) => (i === j ? val : w))
                      });
                    }}
                    rows={2}
                  />
                ))}
                <button
                  className="add-line"
                  onClick={() => onUpdate({ conclusiones: [...current.conclusiones, ''] })}
                >
                  <Plus size={15} /> Agregar conclusión
                </button>
              </div>
            </>
          )}

          {/* Pestaña 5: Validación */}
          {tab === 'validacion' && (
            <div className="section form-section">
              <div className="section-head">
                <div>
                  <button
                    type="button"
                    className="outline"
                    onClick={() => setTab('generales')}
                    style={{ fontSize: '12px', padding: '3px 10px', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '5px' }}
                  >
                    ← Volver a edición
                  </button>
                  <h2>Comprobación de requisitos para enviar a revisión</h2>
                </div>
                <span className="counter">
                  {detailedMissing.length === 0 ? 'Completo' : `${detailedMissing.length} pendientes`}
                </span>
              </div>
              <p className="subtle">
                Los borradores se guardan sin campos obligatorios. Para pasar a <strong>En revisión</strong> se
                exigen: identificación básica, clasificación del cilindro, foto obligatoria de Recepción, mínimo 2 fotos en cada componente evaluado y al menos 1 repuesto, 1 trabajo y 1 conclusión.
              </p>

              {detailedMissing.length === 0 ? (
                <div className="success-line">
                  <Check size={18} /> Todos los requisitos mínimos están cumplidos. Listo para enviar a revisión.
                </div>
              ) : (
                <div className="checklist-interactive">
                  <div className="checklist-interactive-header">
                    <span className="checklist-badge-pending">
                      {detailedMissing.length} requisito{detailedMissing.length > 1 ? 's' : ''} pendiente{detailedMissing.length > 1 ? 's' : ''}
                    </span>
                    <small>Haz clic en cualquier ítem para desplazarte y enfocar directamente el campo faltante:</small>
                  </div>
                  <div className="checklist-cards-grid">
                    {detailedMissing.map((req) => (
                      <div
                        key={req.id}
                        className="check-interactive-card"
                        onClick={() => handleGoToRequirement(req)}
                        role="button"
                        tabIndex={0}
                        title={`Ir a ${req.sectionTitle}`}
                      >
                        <div className="check-card-left">
                          <div className="check-card-icon">
                            <AlertTriangle size={16} />
                          </div>
                          <div>
                            <div className="check-card-title">{req.label}</div>
                            <div className="check-card-meta">
                              <span className="check-card-tag">{req.sectionTitle}</span>
                              <span className="check-card-tab">
                                {req.tab === 'generales' && 'PASO 1 · Datos Generales'}
                                {req.tab === 'componentes' && 'PASO 2.1 · Componentes'}
                                {req.tab === 'dimensiones' && 'PASO 2.2 · Metrología'}
                                {req.tab === 'repuestos' && 'PASO 3 · Repuestos y Cierre'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="check-card-action">
                          <span>Corregir</span>
                          <ChevronRight size={15} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button className="primary" onClick={onSubmitToReview}>
                Enviar a revisión <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>

        {/* Panel lateral derecho */}
        <aside className="right-panel">
          <h3>Estado actual</h3>
          <span className={`status ${getStatusClass(current.estado)}`}>
            {current.estado}
          </span>

          <div className="panel-box">
            <h4>Requisitos de validación</h4>
            <div className="panel-stat">
              <b>{detailedMissing.length}</b>
              <span>Campos pendientes para pasar a revisión</span>
            </div>
            {detailedMissing.length > 0 ? (
              <button
                type="button"
                className="btn-checklist-trigger"
                onClick={() => setTab('validacion')}
                title="Abrir comprobación interactiva de requisitos"
              >
                <AlertTriangle size={14} /> Corregir pendientes ({detailedMissing.length}) ➔
              </button>
            ) : (
              <div className="validation-all-good">
                <Check size={14} /> Todo listo para revisión
              </div>
            )}
          </div>

          <div className="panel-box">
            <h4>Arquitectura del equipo</h4>
            <div style={{ fontSize: '12px', color: '#334155', display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div><strong>Tipo:</strong> {current.tipoCilindro || 'Simple'}</div>
              {current.tipoCilindro === 'Cilindro hidráulico telescópico / multietapa' && (
                <div><strong>Etapas:</strong> {current.numeroEtapas || 2} etapas</div>
              )}
              <div><strong>Componentes evaluados:</strong> {comps.length}</div>
            </div>
          </div>

          <div className="panel-box">
            <h4>Acciones del informe</h4>
            <button
              className="primary"
              style={{ width: '100%', marginBottom: '8px' }}
              onClick={onSubmitToReview}
            >
              Enviar a revisión
            </button>
            <button
              className="outline"
              style={{ width: '100%', marginBottom: onClone ? '8px' : '0' }}
              onClick={() => onNavigate('documentos')}
            >
              Ir a documentos
            </button>
            {onClone && (
              <button
                type="button"
                className="outline"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '12px', marginBottom: onOpenHistoryModal ? '8px' : '0' }}
                onClick={() => onClone(current)}
                title="Duplicar evaluación (plantilla para cilindro gemelo)"
              >
                <Copy size={14} /> Duplicar evaluación
              </button>
            )}
            {onOpenHistoryModal && (
              <button
                type="button"
                className="outline"
                style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '12px' }}
                onClick={onOpenHistoryModal}
                title="Consultar la trazabilidad, motivos de reapertura y actas de emisión"
              >
                <History size={14} /> Ver historial de la orden
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* Modal para seleccionar fotos de la orden para un componente */}
      {activeGalleryModalCompId && (() => {
        const targetComp = comps.find(c => c.id === activeGalleryModalCompId);
        if (!targetComp) return null;
        const galeria = current.galeriaFotos || [];

        return (
          <div
            onClick={() => setActiveGalleryModalCompId(null)}
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(15, 23, 42, 0.75)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '20px'
            }}
          >
            <div
              onClick={e => e.stopPropagation()}
              style={{
                background: '#ffffff',
                borderRadius: '8px',
                maxWidth: '920px',
                width: '100%',
                maxHeight: '85vh',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.5)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 20px', borderBottom: '1px solid #e2e8f0', background: '#f8fafc' }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: '16px', color: '#0369a1' }}>
                    Fotos de la Orden para: {targetComp.tipo} {targetComp.posicion ? `(${targetComp.posicion})` : ''}
                  </h3>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    {targetComp.fotos.length} de 6 fotos seleccionadas (haz clic en una foto para añadir o quitar)
                  </span>
                </div>
                <button
                  type="button"
                  className="outline"
                  onClick={() => setActiveGalleryModalCompId(null)}
                  style={{ padding: '4px 10px', fontSize: '12px' }}
                >
                  <X size={16} /> Cerrar
                </button>
              </div>

              <div style={{ padding: '16px', overflowY: 'auto', flex: 1 }}>
                {galeria.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 20px', color: '#64748b' }}>
                    <Camera size={36} color="#94a3b8" style={{ marginBottom: '10px' }} />
                    <p style={{ margin: 0, fontWeight: 600 }}>No hay fotos cargadas en la bandeja de la orden.</p>
                    <small>Sube las fotos descargadas de WhatsApp desde la cabecera de la sección de componentes.</small>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '12px' }}>
                    {galeria.map(foto => {
                      const isSelected = targetComp.fotos.some(f => f.id === foto.id);
                      return (
                        <div
                          key={foto.id}
                          onClick={() => {
                            if (isSelected) {
                              updateComponenteEvaluado(targetComp.id, {
                                fotos: targetComp.fotos.filter(f => f.id !== foto.id)
                              });
                            } else {
                              if (targetComp.fotos.length >= 6) {
                                alert('Máximo 6 fotos permitidas por componente.');
                                return;
                              }
                              handleAddFotoFromGaleria(targetComp.id, foto);
                            }
                          }}
                          style={{
                            border: isSelected ? '2px solid #0284c7' : foto.esEvidenciaDeHallazgo ? '2px solid #38bdf8' : '1px solid #cbd5e1',
                            borderRadius: '6px',
                            overflow: 'hidden',
                            cursor: 'pointer',
                            background: isSelected ? '#f0f9ff' : '#ffffff',
                            position: 'relative',
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <div style={{ height: '110px', background: '#f8fafc', overflow: 'hidden' }}>
                            <img src={foto.dataUrl} alt={foto.nombre} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                          <div style={{ padding: '8px', fontSize: '11px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                            <div style={{ fontWeight: 700, color: '#0369a1', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                              {foto.componenteSugerido || 'Componente'}
                            </div>
                            <div style={{ fontSize: '10px', color: '#64748b', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                              {foto.zonaDetectada || foto.nombre}
                            </div>
                            {foto.esEvidenciaDeHallazgo && (
                              <span style={{ fontSize: '9px', background: '#0284c7', color: '#ffffff', padding: '1px 4px', borderRadius: '3px', alignSelf: 'flex-start', fontWeight: 600 }}>
                                🎯 Evidencia de daño
                              </span>
                            )}
                            <div style={{ marginTop: '4px', textAlign: 'center' }}>
                              <span style={{
                                display: 'block',
                                fontSize: '10px',
                                fontWeight: 700,
                                padding: '3px 6px',
                                borderRadius: '4px',
                                background: isSelected ? '#0284c7' : '#f1f5f9',
                                color: isSelected ? '#ffffff' : '#475569'
                              }}>
                                {isSelected ? '✓ Seleccionada' : '+ Añadir a este comp.'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div style={{ padding: '12px 20px', borderTop: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '12px', color: '#475569' }}>
                  Total en componente: <strong>{targetComp.fotos.length} de 6 fotos</strong>
                </span>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setActiveGalleryModalCompId(null)}
                >
                  Aceptar y Volver
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal Visor de Zoom / Lightbox para fotografías */}
      {zoomPhoto && (
        <div
          className="modal-overlay"
          onClick={() => setZoomPhoto(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.88)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px'
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: '92vw',
              maxHeight: '92vh',
              background: '#0f172a',
              borderRadius: '8px',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)',
              border: '1px solid #334155'
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '12px 18px',
                background: '#1e293b',
                color: '#ffffff',
                borderBottom: '1px solid #334155'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '13px', fontWeight: 600 }}>{zoomPhoto.nombre}</span>
              </div>
              <button
                type="button"
                onClick={() => setZoomPhoto(null)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  padding: '4px',
                  borderRadius: '4px'
                }}
                onMouseEnter={e => (e.currentTarget.style.color = '#ffffff')}
                onMouseLeave={e => (e.currentTarget.style.color = '#94a3b8')}
                title="Cerrar (Esc)"
              >
                <X size={20} />
              </button>
            </div>

            <div
              style={{
                background: '#020617',
                padding: '16px',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                maxHeight: 'calc(90vh - 70px)',
                overflow: 'auto'
              }}
            >
              <img
                src={zoomPhoto.dataUrl}
                alt={zoomPhoto.nombre}
                style={{
                  maxWidth: '100%',
                  maxHeight: 'calc(85vh - 80px)',
                  objectFit: 'contain',
                  borderRadius: '4px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.5)'
                }}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
};

