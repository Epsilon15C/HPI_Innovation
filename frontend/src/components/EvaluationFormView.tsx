import React, { useEffect, useState } from "react";
import { ClassificationReview } from "./ClassificationReview";
import { ClassificationActions } from "./ClassificationActions";
import { clearCopiedAssessment } from "../services/classificationState";
import type { SuggestionUndo } from "../services/suggestionUndo";
import {
  Save,
  Plus,
  X,
  Image as ImageIcon,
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
} from "lucide-react";
import {
  Evaluation,
  FormTab,
  ComponenteEvaluado,
  TipoCilindro,
  CategoriaComponente,
  PageId,
  PhotoItem,
  EvaluatedPhotoItem,
} from "../types/hpi";
import {
  formStepProgress,
  formStepSummary,
  patchEvaluationComponent,
  CATALOGO_COMPONENTES_DISPONIBLES,
  crearComponenteEvaluado,
  generarPresetComponentes,
  syncLegacyComponentsMap,
  normalizeOt,
} from "../utils/hpiRules";
import { processImageFile } from "../utils/imageUtils";
import { getStatusClass } from "./EvaluationsTable";
import { ReportPagesPreview } from "./ReportPagesPreview";
import { DimensionalControl } from "./DimensionalControl";
import { GeneralHeaderFields } from "./GeneralHeaderFields";
import { ComponentDescriptionField } from "./ComponentDescriptionField";
import { DialogFrame } from "./DialogFrame";
import { AdaptiveTextarea } from "./AdaptiveTextarea";
import { CylinderViewerButton } from "./CylinderViewerButton";
import { cylinderFamily } from "../../../shared/cylinder-viewer";
import {
  intermediateControls,
  multistageCylinder,
} from "../../../shared/dimension-reference";
import { CatalogField } from "./CatalogField";
import { useReferenceCatalog } from "./useReferenceCatalog";
import { PhotoPresentation } from "./PhotoPresentation";
import { orientPhoto } from "../utils/photoOrientation";
import { QuickTextPicker, useFrequentTexts } from "./QuickTextPicker";
import { catalogBindings } from "../../../shared/reference-catalog";
import { ReportConsolidation } from "./ReportConsolidation";
import { Ste100RecommendationAssistant } from "./Ste100RecommendationAssistant";

interface EvaluationFormViewProps {
  identity?: string;
  current: Evaluation;
  showPreview: boolean;
  onTogglePreview: () => void;
  onUpdate: (
    changes:
      | Partial<Evaluation>
      | ((latest: Evaluation) => Partial<Evaluation>),
  ) => void;
  onRestoreSuggestion?: (token: SuggestionUndo) => void;
  onSave: () => void;
  onViewReport: () => void;
  onNavigate: (page: PageId) => void;
  onLoadOriginal: (report: Evaluation) => void;
}

const TIPOS_CILINDRO: { value: TipoCilindro; label: string }[] = [
  {
    value: "Cilindro hidráulico simple",
    label: "Cilindro hidráulico simple (Estándar 1 etapa)",
  },
  {
    value: "Cilindro hidráulico telescópico / multietapa",
    label: "Cilindro hidráulico telescópico / multietapa (Cuerpos intermedios)",
  },
  { value: "Cilindro neumático", label: "Cilindro neumático" },
  { value: "Cilindro especial", label: "Cilindro especial / a medida" },
];

export const EvaluationFormView: React.FC<EvaluationFormViewProps> = ({
  identity,
  current,
  showPreview,
  onTogglePreview,
  onUpdate,
  onRestoreSuggestion: _onRestoreSuggestion,
  onSave,
  onViewReport,
  onNavigate,
  onLoadOriginal,
}) => {
  const [tab, setTab] = useState<FormTab>("generales");
  const catalog = useReferenceCatalog();
  const frequentTexts = useFrequentTexts();
  const [arrangingId, setArrangingId] = useState(""),
    [arrangement, setArrangement] = useState<{
      id: string;
      text: string;
    } | null>(null);
  const [previewComponentId, setPreviewComponentId] = useState("");
  const sectionProgress = formStepProgress(current, tab);
  const advanceSection = () => {
    if (!sectionProgress.complete || !sectionProgress.next) return;
    const next = sectionProgress.next as FormTab;
    setPreviewComponentId("");
    setTab(next);
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLButtonElement>('[data-step="' + next + '"]')
        ?.focus(),
    );
  };
  useEffect(() => {
    setConsolidationOpen(false);
    setTab("generales");
    setPreviewComponentId("");
    setExpandedCompIds(
      Object.fromEntries(
        current.componentesEvaluados.map((c, i) => [c.id, i === 0]),
      ),
    );
  }, [current.id]);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState(""),
    [photoProgress, setPhotoProgress] = useState("");
  const [consolidationOpen, setConsolidationOpen] = useState(false);

  // Estado para acordeón de componentes: conjunto de IDs abiertos
  const [expandedCompIds, setExpandedCompIds] = useState<
    Record<string, boolean>
  >(() => {
    const init: Record<string, boolean> = {};
    (current.componentesEvaluados || []).forEach((c, idx) => {
      init[c.id] = idx === 0; // Primer componente abierto por defecto
    });
    return init;
  });

  // Modal / selector para añadir nuevo componente del catálogo
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>("Todos");
  const [customPosicion, setCustomPosicion] = useState<string>("");
  const [customPiece, setCustomPiece] = useState(""),
    [creatingArchitecture, setCreatingArchitecture] = useState(false);

  // Modal para seleccionar fotos de la orden para un componente
  const [activeGalleryModalCompId, setActiveGalleryModalCompId] = useState<
    string | null
  >(null);
  const [pendingRemove, setPendingRemove] = useState<{
    id: string;
    name: string;
  } | null>(null);
  useEffect(() => {
    if (!pendingRemove) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPendingRemove(null);
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [pendingRemove]);

  const comps = current.componentesEvaluados || [];

  const handleFieldChange = (key: keyof Evaluation, value: any) => {
    onUpdate({ [key]: value } as Partial<Evaluation>);
  };

  // Manejo de componentes dinámicos
  const updateComponenteEvaluado = (
    id: string,
    patch:
      | Partial<ComponenteEvaluado>
      | ((latest: ComponenteEvaluado) => Partial<ComponenteEvaluado>),
  ) => {
    setPreviewComponentId(id);
    onUpdate((latest) => patchEvaluationComponent(latest, id, patch));
  };

  // Añadir una foto proveniente de la galería masiva a un componente
  const updatePhoto = (
    componentId: string,
    photoId: string,
    patch: Partial<PhotoItem>,
  ) =>
    updateComponenteEvaluado(componentId, (latest) => ({
      fotos: latest.fotos.map((photo) =>
        photo.id === photoId ? { ...photo, ...patch } : photo,
      ),
    }));
  const arrangePhotos = async (component: ComponenteEvaluado) => {
    setArrangingId(component.id);
    setArrangement(null);
    const results = await Promise.allSettled(
      component.fotos.map((photo) => orientPhoto(photo, true)),
    );
    const adjusted = new Map(
      results.flatMap((result) =>
        result.status === "fulfilled"
          ? [[result.value.id, result.value] as const]
          : [],
      ),
    );
    updateComponenteEvaluado(component.id, (latest) => ({
      fotos: latest.fotos.map((photo) => {
        const next = adjusted.get(photo.id),
          before = component.fotos.find((p) => p.id === photo.id);
        return next && (photo.rotation || 0) === (before?.rotation || 0)
          ? {
              ...photo,
              rotation: next.rotation,
              orientationMode: next.orientationMode,
              naturalWidth: next.naturalWidth,
              naturalHeight: next.naturalHeight,
            }
          : photo;
      }),
    }));
    setArrangement({
      id: component.id,
      text: results.some((result) => result.status === "rejected")
        ? "Acomodo listo. Algunas fotos conservaron su orientación porque no se pudieron leer."
        : "Fotos acomodadas.",
    });
    setArrangingId("");
  };

  const handleAddFotoFromGaleria = (
    componenteId: string,
    foto: EvaluatedPhotoItem,
  ) => {
    const comp = comps.find((c) => c.id === componenteId);
    if (!comp) return;
    if (comp.fotos.some((f) => f.id === foto.id)) return;

    const nuevasFotos = [
      ...comp.fotos,
      {
        id: foto.id,
        nombre: foto.nombre,
        dataUrl: foto.dataUrl,
        rotation: foto.rotation,
        orientationMode: foto.orientationMode,
        naturalWidth: foto.naturalWidth,
        naturalHeight: foto.naturalHeight,
      },
    ];
    updateComponenteEvaluado(componenteId, { fotos: nuevasFotos });

    // Marcar como asignada en la galería
    if (current.galeriaFotos) {
      const nuevaGaleria = current.galeriaFotos.map((f) =>
        f.id === foto.id ? { ...f, asignadoAComponenteId: componenteId } : f,
      );
      onUpdate({ galeriaFotos: nuevaGaleria });
    }
  };

  const handleAddComponente = (
    tipo: string,
    categoria: CategoriaComponente,
    posicion: string = "",
  ) => {
    const nuevo = crearComponenteEvaluado(
      tipo,
      categoria,
      posicion || customPosicion,
    );
    const updated = [...comps, nuevo];
    onUpdate({
      componentesEvaluados: updated,
      componentes: syncLegacyComponentsMap(updated),
    });
    setExpandedCompIds((prev) => ({ ...prev, [nuevo.id]: true }));
    setShowAddModal(false);
    setCustomPosicion("");
  };

  const handleDuplicateComponente = (c: ComponenteEvaluado) => {
    const copia: ComponenteEvaluado = {
      ...clearCopiedAssessment(c, current.workClassificationRunId),
      appliedAiSuggestions: c.appliedAiSuggestions?.filter(
        (item) => !item.citation?.proposalId,
      ),
      id:
        "comp-" + Date.now() + "-" + Math.random().toString(36).substring(2, 6),
      posicion: c.posicion ? `${c.posicion} (Copia)` : "Duplicado",
      fotos: [], // Las fotos se toman nuevas para el duplicado
    };
    const updated = [...comps, copia];
    onUpdate({
      componentesEvaluados: updated,
      componentes: syncLegacyComponentsMap(updated),
    });
    setExpandedCompIds((prev) => ({ ...prev, [copia.id]: true }));
  };

  const handleRemoveComponente = (id: string, nombre: string) => {
    if (comps.length <= 1) {
      alert("Debe existir al menos un componente evaluado en el informe.");
      return;
    }
    setPendingRemove({ id, name: nombre });
  };

  const toggleExpand = (id: string) => {
    setPreviewComponentId(id);
    setExpandedCompIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const all: Record<string, boolean> = {};
    comps.forEach((c) => {
      all[c.id] = true;
    });
    setExpandedCompIds(all);
  };

  const collapseAll = () => {
    const all: Record<string, boolean> = {};
    comps.forEach((c) => {
      all[c.id] = false;
    });
    setExpandedCompIds(all);
  };

  // Manejo de presets según Tipo de Cilindro y Número de Etapas
  const handleApplyPreset = () => {
    const tipo = current.tipoCilindro || "Cilindro hidráulico simple";
    const etapas = current.numeroEtapas || 1;
    if (
      confirm(
        `¿Desea reconfigurar los componentes evaluados según la arquitectura de "${tipo}" (${etapas} etapas)? Los componentes actuales serán reemplazados por el preset oficial.`,
      )
    ) {
      const preset = generarPresetComponentes(tipo, etapas);
      onUpdate({
        componentesEvaluados: preset,
        componentes: syncLegacyComponentsMap(preset),
      });
      const exp: Record<string, boolean> = {};
      preset.forEach((c, idx) => {
        exp[c.id] = idx === 0;
      });
      setExpandedCompIds(exp);
      alert(
        `Preset de componentes aplicado: ${preset.length} componentes listos para evaluación.`,
      );
    }
  };

  // Manejo de carga de foto en Recepción
  const handleUploadReceptionPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setProcessingPhoto(true);
      setPhotoError("");
      setPhotoProgress("Cargando fotografía…");
      const photoItem = await processImageFile(file);
      setPreviewComponentId("recepcion");
      onUpdate({ recepcionFoto: photoItem });
    } catch (err) {
      console.error("Error procesando imagen de recepción:", err);
      setPhotoError(
        (err as Error).message || "No se pudo procesar la imagen seleccionada.",
      );
    } finally {
      setProcessingPhoto(false);
      setPhotoProgress("");
      e.target.value = "";
    }
  };

  // Manejo de carga de fotos en Componentes Evaluados (mínimo 2 por componente)
  const handleUploadComponentPhoto = async (
    comp: ComponenteEvaluado,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      setProcessingPhoto(true);
      setPhotoError("");
      const photos: PhotoItem[] = [];
      for (const [index, file] of files.entries()) {
        setPhotoProgress(`Cargando foto ${index + 1} de ${files.length}…`);
        photos.push(await processImageFile(file));
      }
      updateComponenteEvaluado(comp.id, (latest) => ({
        fotos: [...latest.fotos, ...photos],
      }));
    } catch (err) {
      console.error(`Error procesando foto de ${comp.tipo}:`, err);
      setPhotoError(
        (err as Error).message || "No se pudo procesar la imagen seleccionada.",
      );
    } finally {
      setProcessingPhoto(false);
      setPhotoProgress("");
      e.target.value = "";
    }
  };

  const requiredFields = new Set<keyof Evaluation>([
    "cliente",
    "ot",
    "fecha",
    "descripcion",
    "modelo",
    "marca",
    "aplicacion",
    "maquinaDescripcion",
    "maquinaModelo",
    "maquinaMarca",
  ]);
  const renderTextField = (
    label: string,
    key: keyof Evaluation,
    placeholder = "",
  ) => {
    const filled = String(current[key] ?? "").trim().length > 0;
    const state = filled ? "green" : requiredFields.has(key) ? "red" : "yellow";
    const wide = [
      "cliente",
      "descripcion",
      "aplicacion",
      "maquinaDescripcion",
    ].includes(key);
    const binding = catalogBindings[key];
    if (binding)
      return (
        <CatalogField
          key={String(key)}
          label={label}
          kind={binding.kind}
          brand={
            binding.brandField ? String(current[binding.brandField] || "") : ""
          }
          value={String(current[key] ?? "")}
          placeholder={placeholder}
          required={requiredFields.has(key)}
          wide={wide}
          onChange={(value) => handleFieldChange(key, value)}
          catalog={catalog}
        />
      );
    return (
      <label
        className={"field field-" + state + (wide ? " field-wide" : "")}
        key={String(key)}
      >
        <span>
          {label}
          <small className="field-state">
            {filled
              ? "✓"
              : requiredFields.has(key)
                ? "Obligatorio"
                : "Opcional"}
          </small>
        </span>
        <input
          value={String(current[key] || "")}
          placeholder={placeholder}
          aria-required={requiredFields.has(key)}
          onChange={(e) => handleFieldChange(key, e.target.value)}
        />
      </label>
    );
  };

  return (
    <>
      <div className="page-head form-head">
        <div>
          <button className="back" onClick={() => onNavigate("evaluaciones")}>
            ← Volver a evaluaciones
          </button>
          <h1>
            {current.documentCode || identity || "Borrador"}
            {!current.documentCode && !identity?.startsWith("INF-") && (
              <span
                className="counter status-draft"
                style={{
                  marginLeft: "12px",
                  fontSize: "11px",
                  fontWeight: 600,
                  verticalAlign: "middle",
                }}
              >
                Borrador local no persistido
              </span>
            )}
          </h1>
          <p>
            {current.ot ? `OT ${normalizeOt(current.ot)}` : "Sin OT asignada"} ·
            Revisión R{String(current.revision).padStart(2, "0")} ·{" "}
            {current.tipoCilindro || "Clasificación pendiente"}
          </p>
        </div>
        <div className="form-head-right">
          <span className={`status ${getStatusClass(current.estado)}`}>
            {current.estado}
          </span>
          <button className="outline" onClick={onSave}>
            <Save size={16} /> Guardar avance
          </button>
          <button
            className="outline preview-toggle"
            type="button"
            aria-expanded={showPreview}
            aria-controls="report-preview-panel"
            onClick={onTogglePreview}
          >
            <ImageIcon size={16} />
            {showPreview ? "Ocultar vista previa" : "Mostrar vista previa"}
          </button>
        </div>
      </div>

      <div
        className={
          "form-layout" + (!showPreview ? " without-report-preview" : "")
        }
      >
        <div className="form-main">
          {/* Navegación por pestañas */}
          <div className="tabs">
            {[
              ["generales", "1. Información general"],
              ["componentes", `2. Componentes evaluados (${comps.length})`],
              ["dimensiones", "3. Control dimensional"],
              ["repuestos", "4. Repuestos y cierre"],
            ].map(([id, label]) => (
              <button
                key={id}
                className={tab === id ? "tab-active" : ""}
                data-step={id}
                onClick={() => {
                  setPreviewComponentId("");
                  setTab(id as FormTab);
                }}
              >
                {label}
              </button>
            ))}
          </div>

          {(() => {
            const sectionNext = sectionProgress.next && (
              <div className="section-next">
                <div>
                  <small>Resumen</small>
                  <p>{formStepSummary(current, tab).join(" · ")}</p>
                  {!sectionProgress.complete && (
                    <span>
                      {sectionProgress.missing.length} obligatorios pendientes
                    </span>
                  )}
                </div>
                <button
                  className="outline"
                  disabled={!sectionProgress.complete}
                  onClick={advanceSection}
                >
                  Siguiente <ChevronRight size={16} />
                </button>
              </div>
            );

            if (tab === "generales") {
              return (
                <>
                  {/* Pestaña 1: 1. Datos generales, 2. Datos del componente hidráulico y 3. Datos de la máquina / equipo */}
                  <div className="section form-section">
                    <h2>1. Datos generales</h2>
                    <GeneralHeaderFields
                      current={current}
                      onUpdate={onUpdate}
                    />
                  </div>

                  {/* Bloque 2: Datos del Componente Principal y Clasificación Multi-etapa */}
                  <div className="section form-section">
                    <h2>2. Datos del componente hidráulico</h2>
                    <p className="subtle">
                      Identifica el tipo de cilindro y sus componentes.
                    </p>

                    <div className="form-grid" style={{ marginBottom: "16px" }}>
                      {/* Selector de Tipo de Cilindro */}
                      <label className="field" style={{ gridColumn: "1 / -1" }}>
                        <span style={{ fontWeight: 700, color: "#0369a1" }}>
                          Tipo de cilindro:
                        </span>
                        <select
                          aria-label="Tipo de cilindro"
                          value={
                            creatingArchitecture
                              ? "__other__"
                              : current.tipoCilindro || ""
                          }
                          onChange={(e) => {
                            if (e.target.value === "__other__")
                              setCreatingArchitecture(true);
                            else {
                              setCreatingArchitecture(false);
                              const tipoCilindro = e.target
                                .value as TipoCilindro;
                              onUpdate({
                                tipoCilindro,
                                ...(tipoCilindro === multistageCylinder
                                  ? {
                                      numeroEtapas: intermediateControls({
                                        ...current,
                                        tipoCilindro,
                                      }).stages,
                                    }
                                  : {}),
                              });
                            }
                          }}
                          style={{
                            padding: "8px",
                            borderRadius: "6px",
                            border: "1px solid #38bdf8",
                            fontWeight: 600,
                          }}
                        >
                          <option value="">Sin especificar</option>
                          <option value="__other__">Otro</option>
                          {current.tipoCilindro &&
                            !TIPOS_CILINDRO.some(
                              (t) => t.value === current.tipoCilindro,
                            ) && (
                              <option value={current.tipoCilindro}>
                                {current.tipoCilindro}
                              </option>
                            )}
                          {TIPOS_CILINDRO.map((t) => (
                            <option key={t.value} value={t.value}>
                              {t.label}
                            </option>
                          ))}
                        </select>
                        {creatingArchitecture && (
                          <input
                            autoFocus
                            aria-label="Tipo de cilindro · Otro"
                            placeholder="Escribe el valor"
                            value={current.tipoCilindro || ""}
                            onChange={(e) =>
                              handleFieldChange(
                                "tipoCilindro",
                                e.target.value as TipoCilindro,
                              )
                            }
                            style={{ marginTop: 8 }}
                          />
                        )}
                      </label>

                      {/* Número de etapas si es telescópico */}
                      {current.tipoCilindro ===
                        "Cilindro hidráulico telescópico / multietapa" && (
                        <label className="field">
                          <span style={{ fontWeight: 700, color: "#0369a1" }}>
                            Número de etapas*:
                          </span>
                          <select
                            aria-label="Número de etapas"
                            value={intermediateControls(current).stages}
                            onChange={(e) =>
                              handleFieldChange(
                                "numeroEtapas",
                                Number(e.target.value),
                              )
                            }
                            style={{
                              padding: "8px",
                              borderRadius: "6px",
                              border: "1px solid #38bdf8",
                              fontWeight: 600,
                            }}
                          >
                            {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                              <option key={n} value={n}>
                                {n}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}

                      {/* Botón para aplicar preset */}
                      <div
                        style={{
                          display: "flex",
                          alignItems: "flex-end",
                          paddingBottom: "6px",
                        }}
                      >
                        <button
                          type="button"
                          className="outline"
                          onClick={handleApplyPreset}
                          disabled={
                            !TIPOS_CILINDRO.some(
                              (t) => t.value === current.tipoCilindro,
                            )
                          }
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                            fontSize: "12px",
                          }}
                        >
                          <Layers size={16} /> Restablecer componentes
                        </button>
                      </div>
                    </div>

                    <div className="form-grid">
                      <ComponentDescriptionField
                        current={current}
                        onUpdate={(patch) => onUpdate(patch)}
                      />
                      {renderTextField(
                        "Marca",
                        "marca",
                        "Ej: Komatsu / Caterpillar",
                      )}
                      {renderTextField("Modelo", "modelo", "Ej: HM-200")}
                      {renderTextField(
                        "N° de serie",
                        "serie",
                        "Número de serie grabado",
                      )}
                      {renderTextField(
                        "N° de parte",
                        "parte",
                        "Código de catálogo",
                      )}
                      {renderTextField(
                        "Horas estimadas de trabajo",
                        "horas",
                        "Horas de uso",
                      )}
                      {renderTextField(
                        "Aplicación del componente",
                        "aplicacion",
                        "Ej: Tolva de volteo / Levante",
                      )}
                    </div>
                  </div>

                  <div className="section form-section">
                    <h2>3. Datos de la máquina / equipo</h2>
                    <div className="form-grid">
                      {renderTextField(
                        "Descripción de la máquina",
                        "maquinaDescripcion",
                        "Ej: Camión tolva",
                      )}
                      {renderTextField(
                        "Marca de la máquina",
                        "maquinaMarca",
                        "Ej: Caterpillar",
                      )}
                      {renderTextField(
                        "Modelo de la máquina",
                        "maquinaModelo",
                        "Ej: 777D",
                      )}
                      {renderTextField(
                        "N° de serie de la máquina",
                        "maquinaSerie",
                        "Serie del chasis",
                      )}
                      {renderTextField(
                        "Horómetro del equipo",
                        "horometro",
                        "Lectura de horómetro",
                      )}
                    </div>
                  </div>

                  {photoProgress && <p role="status">{photoProgress}</p>}
                  {photoError && (
                    <p role="alert" className="saved-report-error">
                      {photoError}
                    </p>
                  )}
                  {sectionNext}
                </>
              );
            }

            return (
              <>
                {/* Pestaña 2: Componentes Evaluados Dinámicos */}
                {tab === "componentes" && (
                  <>
                    {photoProgress && <p role="status">{photoProgress}</p>}
                    {photoError && (
                      <p role="alert" className="saved-report-error">
                        {photoError}
                      </p>
                    )}
                    {/* Sección 4: Recepción (Decisión D-HPI-028) */}
                    <div className="section form-section">
                      <div className="section-head">
                        <h2>4. Recepción</h2>
                        <span
                          className={`counter ${current.recepcionFoto ? "status-approved" : ""}`}
                        >
                          {current.recepcionFoto
                            ? "Fotografía cargada"
                            : "Obligatorio"}
                        </span>
                      </div>
                      <p className="subtle">
                        Registra el ingreso del equipo y adjunta su fotografía
                        de llegada.
                      </p>
                      <label className="field">
                        <span>Comentario de llegada</span>
                        <input
                          value={current.recepcionComentario || ""}
                          onFocus={() => setPreviewComponentId("recepcion")}
                          onChange={(e) => {
                            setPreviewComponentId("recepcion");
                            onUpdate({ recepcionComentario: e.target.value });
                          }}
                          placeholder="Texto observado al recibir el componente"
                        />
                      </label>

                      <div className="reception-container">
                        {current.recepcionFoto ? (
                          <div className="reception-preview-box">
                            <PhotoPresentation
                              photo={current.recepcionFoto}
                              onChange={(patch) =>
                                onUpdate((latest) => ({
                                  recepcionFoto: latest.recepcionFoto
                                    ? { ...latest.recepcionFoto, ...patch }
                                    : null,
                                }))
                              }
                            />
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
                                onClick={() =>
                                  onUpdate({ recepcionFoto: null })
                                }
                                title="Eliminar foto de recepción"
                              >
                                <Trash2 size={15} /> Quitar
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label
                            className="photo-add-label"
                            style={{ minHeight: "160px" }}
                          >
                            <ImageIcon size={32} />
                            <span>Subir imagen de llegada</span>
                            <small style={{ color: "#829da6" }}>
                              Haz clic aquí para seleccionar una imagen (JPG /
                              PNG)
                            </small>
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
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "12px",
                        marginBottom: "16px",
                        padding: "12px 16px",
                        background: "#f8fafc",
                        borderRadius: "8px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div>
                        <h2
                          style={{
                            margin: 0,
                            fontSize: "17px",
                            color: "#0f172a",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <Boxes size={20} color="#0284c7" />
                          Componentes evaluados ({comps.length})
                        </h2>
                        <small style={{ color: "#64748b" }}>
                          Arquitectura:{" "}
                          {current.tipoCilindro || "Pendiente de clasificar"} ·
                          Lista dinámica de piezas inspeccionadas
                        </small>
                      </div>

                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                          flexWrap: "wrap",
                          minWidth: 0,
                        }}
                      >
                        <CylinderViewerButton
                          current={current}
                          onUpdate={onUpdate}
                        />
                        <ClassificationActions
                          report={current}
                          onUpdate={onUpdate}
                        />
                        <button
                          type="button"
                          className="outline"
                          style={{ fontSize: "12px", padding: "6px 10px" }}
                          onClick={expandAll}
                          title="Desplegar todos"
                        >
                          <Maximize2 size={14} /> Expandir todos
                        </button>
                        <button
                          type="button"
                          className="outline"
                          style={{ fontSize: "12px", padding: "6px 10px" }}
                          onClick={collapseAll}
                          title="Plegar todos"
                        >
                          <Minimize2 size={14} /> Plegar todos
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowAddModal(true)}
                          style={{
                            background: "#0284c7",
                            color: "#ffffff",
                            border: "none",
                            padding: "8px 14px",
                            borderRadius: "6px",
                            fontWeight: 600,
                            fontSize: "12px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "6px",
                          }}
                        >
                          <Plus size={16} /> Agregar componente del catálogo
                        </button>
                      </div>
                    </div>

                    {/* Modal de selección de componente del catálogo */}
                    {showAddModal && (
                      <DialogFrame
                        label="Agregar componente"
                        onClose={() => setShowAddModal(false)}
                      >
                        <div
                          className="modal-content"
                          style={{
                            maxWidth: 800,
                            background: "#ffffff",
                            border: "2px solid #0284c7",
                            borderRadius: "8px",
                            padding: "20px",
                            marginBottom: "20px",
                            boxShadow: "0 4px 16px rgba(0,0,0,0.1)",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: "12px",
                            }}
                          >
                            <h3
                              style={{
                                margin: 0,
                                color: "#0369a1",
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                              }}
                            >
                              <Plus size={18} /> Seleccionar Componente del
                              Catálogo Maestro
                            </h3>
                            <button
                              type="button"
                              className="outline"
                              onClick={() => setShowAddModal(false)}
                              aria-label="Cancelar selección de componente"
                              style={{ padding: "4px 8px" }}
                            >
                              <X size={16} />
                            </button>
                          </div>

                          <p
                            style={{
                              margin: "0 0 12px 0",
                              fontSize: "13px",
                              color: "#64748b",
                            }}
                          >
                            Selecciona la pieza que vas a evaluar:
                          </p>
                          <div className="reference-actions">
                            <label className="field">
                              <span>Agregar pieza nueva</span>
                              <input
                                aria-label="Nombre de la nueva pieza"
                                value={customPiece}
                                onChange={(e) => setCustomPiece(e.target.value)}
                                maxLength={250}
                              />
                            </label>
                            <button
                              type="button"
                              disabled={!customPiece.trim()}
                              onClick={() => {
                                handleAddComponente(
                                  customPiece.trim(),
                                  "Otros",
                                );
                                setCustomPiece("");
                              }}
                            >
                              Agregar y usar
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleAddComponente(
                                  "Otra pieza / Sin especificar",
                                  "Otros",
                                )
                              }
                            >
                              Otra pieza / Sin especificar
                            </button>
                          </div>

                          {/* Filtro por categoría */}
                          <div
                            style={{
                              display: "flex",
                              gap: "8px",
                              flexWrap: "wrap",
                              marginBottom: "16px",
                            }}
                          >
                            {[
                              "Todos",
                              "Principales",
                              "Intermedios",
                              "Mecánicos",
                              "Conexiones",
                              "Sellado",
                            ].map((cat) => (
                              <button
                                key={cat}
                                type="button"
                                className={
                                  selectedCatFilter === cat
                                    ? "tab-active"
                                    : "outline"
                                }
                                onClick={() => setSelectedCatFilter(cat)}
                                style={{
                                  fontSize: "12px",
                                  padding: "4px 10px",
                                  borderRadius: "16px",
                                }}
                              >
                                {cat}
                              </button>
                            ))}
                          </div>

                          {/* Posición / Etapa opcional previa */}
                          <div
                            style={{
                              marginBottom: "16px",
                              display: "flex",
                              flexWrap: "wrap",
                              gap: "10px",
                              alignItems: "center",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "12px",
                                fontWeight: 600,
                                color: "#334155",
                              }}
                            >
                              Posición / Etapa opcional:
                            </span>
                            <input
                              type="text"
                              placeholder="Ej: Etapa 2, Posterior, Horquilla delantera..."
                              value={customPosicion}
                              onChange={(e) =>
                                setCustomPosicion(e.target.value)
                              }
                              style={{
                                fontSize: "12px",
                                padding: "6px 10px",
                                width: "260px",
                                maxWidth: "100%",
                              }}
                            />
                          </div>

                          {/* Grid de opciones del catálogo */}
                          <div
                            style={{
                              display: "grid",
                              gridTemplateColumns:
                                "repeat(auto-fill, minmax(220px, 1fr))",
                              gap: "10px",
                              maxHeight: "280px",
                              overflowY: "auto",
                            }}
                          >
                            {CATALOGO_COMPONENTES_DISPONIBLES.filter(
                              (c) =>
                                selectedCatFilter === "Todos" ||
                                c.categoria === selectedCatFilter,
                            ).map((catItem) => (
                              <button
                                type="button"
                                key={catItem.tipo}
                                onClick={() =>
                                  handleAddComponente(
                                    catItem.tipo,
                                    catItem.categoria,
                                  )
                                }
                                style={{
                                  padding: "10px 12px",
                                  border: "1px solid #cbd5e1",
                                  borderRadius: "6px",
                                  cursor: "pointer",
                                  background: "#f8fafc",
                                  transition: "all 0.2s",
                                }}
                                onMouseEnter={(e) =>
                                  (e.currentTarget.style.borderColor =
                                    "#0284c7")
                                }
                                onMouseLeave={(e) =>
                                  (e.currentTarget.style.borderColor =
                                    "#cbd5e1")
                                }
                              >
                                <div
                                  style={{
                                    fontWeight: 600,
                                    fontSize: "13px",
                                    color: "#0f172a",
                                  }}
                                >
                                  {catItem.tipo}
                                </div>
                                <div
                                  style={{
                                    fontSize: "11px",
                                    color: "#0369a1",
                                    marginTop: "2px",
                                    fontWeight: 600,
                                  }}
                                >
                                  {catItem.categoria}
                                </div>
                                <div
                                  style={{
                                    fontSize: "11px",
                                    color: "#64748b",
                                    marginTop: "4px",
                                  }}
                                >
                                  {catItem.descripcion}
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      </DialogFrame>
                    )}

                    {/* R97: bandeja masiva oculta; la galería existente se conserva. */}

                    {/* Lista Dinámica con Acordeón */}
                    {comps.map((c, i) => {
                      const isExpanded = !!expandedCompIds[c.id];
                      const hasValidPhotos = c.fotos.length >= 2;

                      return (
                        <div
                          className="section form-section"
                          key={c.id}
                          style={{
                            border: "1px solid #cbd5e1",
                            borderRadius: "8px",
                            marginBottom: "16px",
                          }}
                        >
                          {/* Header del acordeón */}
                          <div
                            onClick={() => toggleExpand(c.id)}
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              cursor: "pointer",
                              userSelect: "none",
                              paddingBottom: isExpanded ? "12px" : "0",
                              borderBottom: isExpanded
                                ? "1px solid #e2e8f0"
                                : "none",
                            }}
                          >
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "10px",
                              }}
                            >
                              {isExpanded ? (
                                <ChevronDown size={20} color="#0284c7" />
                              ) : (
                                <ChevronRight size={20} color="#64748b" />
                              )}
                              <div>
                                <h3
                                  style={{
                                    margin: 0,
                                    fontSize: "15px",
                                    color: "#0f172a",
                                  }}
                                >
                                  3.{i + 1} {c.tipo}{" "}
                                  {c.posicion ? `· ${c.posicion}` : ""}
                                </h3>
                                <div
                                  style={{
                                    display: "flex",
                                    gap: "8px",
                                    alignItems: "center",
                                    marginTop: "4px",
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: "11px",
                                      background: "#f1f5f9",
                                      color: "#475569",
                                      padding: "2px 6px",
                                      borderRadius: "4px",
                                    }}
                                  >
                                    {c.categoria}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "12px",
                              }}
                              onClick={(e) => e.stopPropagation()}
                            >
                              <span
                                className={`counter ${hasValidPhotos ? "status-approved" : ""}`}
                              >
                                {c.fotos.length} fotos{" "}
                                {hasValidPhotos ? "✓" : "(Mín. 2)"}
                              </span>
                              <button
                                type="button"
                                className="outline"
                                style={{ padding: "4px 8px", fontSize: "12px" }}
                                onClick={() => handleDuplicateComponente(c)}
                                title="Duplicar componente"
                              >
                                <Copy size={13} />
                              </button>
                              <button
                                type="button"
                                className="outline"
                                style={{
                                  padding: "4px 8px",
                                  fontSize: "12px",
                                  color: "#dc2626",
                                }}
                                onClick={() =>
                                  handleRemoveComponente(
                                    c.id,
                                    `${c.tipo} ${c.posicion || ""}`,
                                  )
                                }
                                title="Eliminar componente"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>

                          {/* Cuerpo expandido del componente */}
                          {isExpanded && (
                            <div style={{ marginTop: "16px" }}>
                              {cylinderFamily(c.tipo) && (
                                <div style={{ marginBottom: 12 }}>
                                  <CylinderViewerButton
                                    current={current}
                                    initialPiece={cylinderFamily(c.tipo)!}
                                    initialComponentId={c.id}
                                    onUpdate={onUpdate}
                                  />
                                </div>
                              )}
                              {/* Cuadrícula de Fotografías */}
                              <div style={{ marginBottom: "16px" }}>
                                <span
                                  style={{
                                    fontSize: "13px",
                                    fontWeight: 600,
                                    color: "#334155",
                                  }}
                                >
                                  Evidencia fotográfica (Mínimo 2 fotografías;
                                  filas de 2 columnas y páginas automáticas):
                                </span>
                                <div className="photo-arrange">
                                  <button
                                    type="button"
                                    className="outline"
                                    disabled={!c.fotos.length || !!arrangingId}
                                    onClick={() => arrangePhotos(c)}
                                  >
                                    {arrangingId === c.id
                                      ? "Acomodando…"
                                      : "Acomodar fotos"}
                                  </button>
                                  <small>
                                    {arrangement?.id === c.id
                                      ? arrangement.text
                                      : "Máximo 8 por hoja · gira las fotos que ganan espacio"}
                                  </small>
                                </div>
                                <div
                                  className="photo-grid"
                                  style={{ marginTop: "8px" }}
                                >
                                  {c.fotos.map(
                                    (f: PhotoItem, index: number) => (
                                      <div
                                        className="photo-cell photo-card"
                                        key={f.id || index}
                                      >
                                        <PhotoPresentation
                                          photo={f}
                                          onChange={(patch) =>
                                            updatePhoto(c.id, f.id, patch)
                                          }
                                        />
                                        <button
                                          className="delete-btn"
                                          title="Eliminar fotografía"
                                          onClick={() =>
                                            updateComponenteEvaluado(c.id, {
                                              fotos: c.fotos.filter(
                                                (_, j) => j !== index,
                                              ),
                                            })
                                          }
                                        >
                                          <X size={14} />
                                        </button>
                                      </div>
                                    ),
                                  )}

                                  {
                                    <>
                                      <label className="photo-add-label">
                                        <Plus size={24} />
                                        <span>Añadir fotografías</span>
                                        <small style={{ color: "#88a3ac" }}>
                                          Subir imagen local
                                        </small>
                                        <input
                                          type="file"
                                          accept="image/*"
                                          multiple
                                          onChange={(e) =>
                                            handleUploadComponentPhoto(c, e)
                                          }
                                          disabled={processingPhoto}
                                        />
                                      </label>

                                      {current.galeriaFotos &&
                                        current.galeriaFotos.length > 0 && (
                                          <div
                                            className="photo-add-label"
                                            onClick={() =>
                                              setActiveGalleryModalCompId(c.id)
                                            }
                                            style={{
                                              cursor: "pointer",
                                              background: "#f0f9ff",
                                              borderColor: "#7dd3fc",
                                            }}
                                            title="Seleccionar entre las fotos cargadas de la orden"
                                          >
                                            <ImageIcon
                                              size={24}
                                              color="#0284c7"
                                            />
                                            <span
                                              style={{
                                                color: "#0369a1",
                                                fontWeight: 600,
                                              }}
                                            >
                                              Elegir de Bandeja
                                            </span>
                                            <small style={{ color: "#0284c7" }}>
                                              Fotos WhatsApp (
                                              {current.galeriaFotos.length})
                                            </small>
                                          </div>
                                        )}
                                    </>
                                  }
                                </div>

                                {/* Fotos sugeridas en la Bandeja de WhatsApp para este componente */}
                                {(() => {
                                  const galeria = current.galeriaFotos || [];
                                  const tipoComp = c.tipo.toLowerCase();
                                  const sugeridas = galeria.filter((f) => {
                                    if (c.fotos.some((cf) => cf.id === f.id))
                                      return false;
                                    const compSug = (
                                      f.componenteSugerido || ""
                                    ).toLowerCase();
                                    if (
                                      tipoComp.includes("camisa") ||
                                      tipoComp.includes("cilindro")
                                    )
                                      return (
                                        compSug.includes("camisa") ||
                                        compSug.includes("cilindro")
                                      );
                                    if (
                                      tipoComp.includes("vástago") ||
                                      tipoComp.includes("vastago")
                                    )
                                      return (
                                        compSug.includes("vástago") ||
                                        compSug.includes("vastago")
                                      );
                                    if (tipoComp.includes("tapa"))
                                      return compSug.includes("tapa");
                                    if (
                                      tipoComp.includes("pistón") ||
                                      tipoComp.includes("piston")
                                    )
                                      return (
                                        compSug.includes("pistón") ||
                                        compSug.includes("piston")
                                      );
                                    if (tipoComp.includes("bocina"))
                                      return compSug.includes("bocina");
                                    if (
                                      tipoComp.includes("rótula") ||
                                      tipoComp.includes("rotula")
                                    )
                                      return (
                                        compSug.includes("rótula") ||
                                        compSug.includes("rotula")
                                      );
                                    if (tipoComp.includes("cuerpo intermedio"))
                                      return compSug.includes("intermedio");
                                    return false;
                                  });

                                  if (sugeridas.length === 0) return null;

                                  return (
                                    <div
                                      style={{
                                        marginTop: "10px",
                                        background: "#f8fafc",
                                        border: "1px dashed #7dd3fc",
                                        borderRadius: "6px",
                                        padding: "10px 12px",
                                      }}
                                    >
                                      <div
                                        style={{
                                          display: "flex",
                                          justifyContent: "space-between",
                                          alignItems: "center",
                                          marginBottom: "8px",
                                        }}
                                      >
                                        <span
                                          style={{
                                            fontSize: "12px",
                                            fontWeight: 700,
                                            color: "#0369a1",
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "6px",
                                          }}
                                        >
                                          <Sparkles size={14} /> Fotos sugeridas
                                          en la bandeja de la orden (
                                          {sugeridas.length}):
                                        </span>
                                        <button
                                          type="button"
                                          className="outline"
                                          style={{
                                            fontSize: "11px",
                                            padding: "2px 8px",
                                          }}
                                          onClick={() =>
                                            setActiveGalleryModalCompId(c.id)
                                          }
                                        >
                                          Ver todas las fotos ({galeria.length})
                                        </button>
                                      </div>

                                      <div
                                        style={{
                                          display: "flex",
                                          gap: "8px",
                                          overflowX: "auto",
                                          paddingBottom: "6px",
                                        }}
                                      >
                                        {sugeridas.map((f) => (
                                          <div
                                            key={f.id}
                                            style={{
                                              display: "flex",
                                              flexDirection: "column",
                                              alignItems: "center",
                                              background: "#ffffff",
                                              border: f.esEvidenciaDeHallazgo
                                                ? "2px solid #0284c7"
                                                : "1px solid #cbd5e1",
                                              borderRadius: "6px",
                                              padding: "4px",
                                              width: "110px",
                                              flexShrink: 0,
                                            }}
                                          >
                                            <img
                                              src={f.dataUrl}
                                              alt={f.nombre}
                                              style={{
                                                width: "102px",
                                                height: "70px",
                                                objectFit: "cover",
                                                borderRadius: "4px",
                                              }}
                                            />
                                            {f.esEvidenciaDeHallazgo && (
                                              <span
                                                style={{
                                                  fontSize: "9px",
                                                  background: "#0284c7",
                                                  color: "#ffffff",
                                                  padding: "1px 4px",
                                                  borderRadius: "3px",
                                                  marginTop: "3px",
                                                  fontWeight: 700,
                                                }}
                                              >
                                                🎯 Evidencia
                                              </span>
                                            )}
                                            <span
                                              style={{
                                                fontSize: "10px",
                                                color: "#475569",
                                                textOverflow: "ellipsis",
                                                overflow: "hidden",
                                                whiteSpace: "nowrap",
                                                width: "100px",
                                                textAlign: "center",
                                                marginTop: "2px",
                                              }}
                                              title={
                                                f.zonaDetectada || f.nombre
                                              }
                                            >
                                              {f.zonaDetectada || f.nombre}
                                            </span>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleAddFotoFromGaleria(
                                                  c.id,
                                                  f,
                                                )
                                              }
                                              style={{
                                                marginTop: "4px",
                                                fontSize: "10px",
                                                padding: "2px 6px",
                                                width: "100%",
                                                background: "#0284c7",
                                                color: "#ffffff",
                                                border: "none",
                                                borderRadius: "4px",
                                                cursor: "pointer",
                                                fontWeight: 600,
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

                              {/* Textos editables por el técnico */}
                              <div className="text-with-suggestions">
                                <label className="field">
                                  <span>
                                    Comentarios / Observaciones técnicas
                                  </span>
                                  <AdaptiveTextarea
                                    value={c.comentario}
                                    onChange={(e) =>
                                      updateComponenteEvaluado(c.id, {
                                        comentario: e.target.value,
                                      })
                                    }
                                    placeholder="Describa el estado visual, rayas, melladuras, picaduras o desgaste detectado..."
                                    rows={3}
                                  />
                                </label>

                                <QuickTextPicker
                                  beside
                                  kind="comentario"
                                  label="comentarios"
                                  value={c.comentario}
                                  library={frequentTexts}
                                  onChange={(value) =>
                                    updateComponenteEvaluado(c.id, {
                                      comentario: value,
                                    })
                                  }
                                />
                              </div>
                              <Ste100RecommendationAssistant
                                componentType={c.tipo}
                                value={c.recomendacion}
                                onChange={(newVal) =>
                                  updateComponenteEvaluado(c.id, {
                                    recomendacion: newVal,
                                  })
                                }
                              />
                              <div className="text-with-suggestions">
                                <label className="field">
                                  <span>Recomendaciones técnicas</span>
                                  <AdaptiveTextarea
                                    value={c.recomendacion}
                                    onChange={(e) =>
                                      updateComponenteEvaluado(c.id, {
                                        recomendacion: e.target.value,
                                      })
                                    }
                                    placeholder="Acciones requeridas (cambio, pulido, rectificado, bruñido, etc.)..."
                                    rows={3}
                                  />
                                </label>
                                <div>
                                  <QuickTextPicker
                                    beside
                                    kind="recomendacion"
                                    label="recomendaciones"
                                    value={c.recomendacion}
                                    library={frequentTexts}
                                    onChange={(value) =>
                                      updateComponenteEvaluado(c.id, {
                                        recomendacion: value,
                                      })
                                    }
                                  />
                                </div>
                              </div>
                              <ClassificationReview
                                report={current}
                                kind="component"
                                id={c.id}
                                onUpdate={onUpdate}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}

                    <div className="consolidation-shortcut">
                      <button
                        className="outline"
                        onClick={() => {
                          setTab("repuestos");
                          setConsolidationOpen(true);
                        }}
                      >
                        Preparar trabajos y conclusiones
                      </button>
                    </div>
                  </>
                )}

                {/* Pestaña 3: Control dimensional dinámico */}
                {tab === "dimensiones" && (
                  <DimensionalControl
                    current={current}
                    onUpdate={onUpdate}
                    onPieceChange={setPreviewComponentId}
                  />
                )}

                <div hidden={tab !== "repuestos"}>
                  <ReportConsolidation
                    current={current}
                    open={consolidationOpen}
                    onOpen={() => setConsolidationOpen(true)}
                    onClose={() => setConsolidationOpen(false)}
                    onUpdate={onUpdate}
                  />
                </div>
                {/* Pestaña 4: Repuestos y Cierre (Decisión D-HPI-029) */}
                {tab === "repuestos" && (
                  <>
                    <div className="section form-section">
                      <h2>7. Listado de repuestos requeridos</h2>
                      <p className="subtle">
                        Registra la descripción, el número de parte y la
                        cantidad de cada repuesto.
                      </p>
                      <div className="spare-head">
                        <span>ÍTEM</span>
                        <span>DESCRIPCIÓN</span>
                        <span>N/P</span>
                        <span>CANT.</span>
                      </div>

                      {current.repuestos.map((s, i) => (
                        <div
                          className="spare-row"
                          key={i}
                          onFocusCapture={() =>
                            setPreviewComponentId("repuestos")
                          }
                        >
                          <b>{i + 1}</b>
                          <input
                            placeholder="Descripción del repuesto"
                            value={s.descripcion}
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdate({
                                repuestos: current.repuestos.map((row, j) =>
                                  j === i ? { ...row, descripcion: val } : row,
                                ),
                              });
                            }}
                          />
                          <input
                            placeholder="N° de parte"
                            value={s.np}
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdate({
                                repuestos: current.repuestos.map((row, j) =>
                                  j === i ? { ...row, np: val } : row,
                                ),
                              });
                            }}
                          />
                          <input
                            placeholder="Cantidad"
                            value={s.cantidad}
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdate({
                                repuestos: current.repuestos.map((row, j) =>
                                  j === i ? { ...row, cantidad: val } : row,
                                ),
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
                                descripcion: "",
                                np: "",
                                cantidad: "1",
                              },
                            ],
                          })
                        }
                      >
                        <Plus size={15} /> Agregar repuesto
                      </button>
                    </div>

                    <div className="section form-section">
                      <h2>8. Maquinados y recuperaciones</h2>
                      <p className="subtle">
                        Detalle de trabajos mecánicos en taller.
                      </p>
                      <div className="compact-text-items">
                        {current.trabajos.map((w, i) => (
                          <AdaptiveTextarea
                            className="fulltext"
                            key={i}
                            value={w}
                            onFocus={() => setPreviewComponentId("trabajos")}
                            placeholder="Descripción del trabajo..."
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdate({
                                trabajos: current.trabajos.map((v, j) =>
                                  i === j ? val : v,
                                ),
                              });
                            }}
                            rows={2}
                          />
                        ))}
                      </div>
                      <QuickTextPicker
                        kind="trabajo"
                        label="trabajos"
                        value={current.trabajos}
                        library={frequentTexts}
                        onChange={(value) => {
                          setPreviewComponentId("trabajos");
                          onUpdate({ trabajos: value });
                        }}
                      />
                      <button
                        className="add-line"
                        onClick={() =>
                          onUpdate({ trabajos: [...current.trabajos, ""] })
                        }
                      >
                        <Plus size={15} /> Agregar trabajo
                      </button>
                    </div>

                    <div className="section form-section">
                      <h2>9. Conclusiones técnicas</h2>
                      <div className="compact-text-items">
                        {current.conclusiones.map((v, i) => (
                          <AdaptiveTextarea
                            className="fulltext"
                            key={i}
                            value={v}
                            onFocus={() =>
                              setPreviewComponentId("conclusiones")
                            }
                            placeholder="Conclusión diagnóstica..."
                            onChange={(e) => {
                              const val = e.target.value;
                              onUpdate({
                                conclusiones: current.conclusiones.map(
                                  (w, j) => (i === j ? val : w),
                                ),
                              });
                            }}
                            rows={2}
                          />
                        ))}
                      </div>
                      <QuickTextPicker
                        kind="conclusion"
                        label="conclusiones"
                        value={current.conclusiones}
                        library={frequentTexts}
                        onChange={(value) => {
                          setPreviewComponentId("conclusiones");
                          onUpdate({ conclusiones: value });
                        }}
                      />
                      <button
                        className="add-line"
                        onClick={() =>
                          onUpdate({
                            conclusiones: [...current.conclusiones, ""],
                          })
                        }
                      >
                        <Plus size={15} /> Agregar conclusión
                      </button>
                    </div>
                  </>
                )}

                {tab === "repuestos" && (
                  <div className="report-finish-action">
                    <p>{formStepSummary(current, tab).join(" · ")}</p>
                    <button className="primary" onClick={onViewReport}>
                      <ImageIcon size={17} />
                      Ver reporte completo
                    </button>
                  </div>
                )}
                {sectionNext}
              </>
            );
          })()}
        </div>

        {showPreview && (
          <ReportPagesPreview
            current={current}
            onUpdate={onUpdate}
            onLoadOriginal={onLoadOriginal}
            onHide={onTogglePreview}
            onViewReport={onViewReport}
            activeSection={tab}
            activeComponentId={previewComponentId}
          />
        )}
      </div>

      {pendingRemove && (
        <div className="pages-modal-backdrop">
          <div
            className="component-confirm"
            role="dialog"
            aria-modal="true"
            aria-label="Quitar componente"
          >
            <h2>Quitar componente</h2>
            <p>{pendingRemove.name}</p>
            <p>Se quitará esta pieza y sus datos de este borrador.</p>
            <div>
              <button
                autoFocus
                className="outline"
                onClick={() => setPendingRemove(null)}
              >
                Cancelar
              </button>
              <button
                className="primary"
                onClick={() => {
                  const updated = comps.filter(
                    (c) => c.id !== pendingRemove.id,
                  );
                  onUpdate({
                    componentesEvaluados: updated,
                    componentes: syncLegacyComponentsMap(updated),
                  });
                  setPendingRemove(null);
                }}
              >
                Aceptar
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal para seleccionar fotos de la orden para un componente */}
      {activeGalleryModalCompId &&
        (() => {
          const targetComp = comps.find(
            (c) => c.id === activeGalleryModalCompId,
          );
          if (!targetComp) return null;
          const galeria = current.galeriaFotos || [];

          return (
            <div
              onClick={() => setActiveGalleryModalCompId(null)}
              style={{
                position: "fixed",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                background: "rgba(15, 23, 42, 0.75)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 9999,
                padding: "20px",
              }}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                style={{
                  background: "#ffffff",
                  borderRadius: "8px",
                  maxWidth: "920px",
                  width: "100%",
                  maxHeight: "85vh",
                  display: "flex",
                  flexDirection: "column",
                  boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.5)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "14px 20px",
                    borderBottom: "1px solid #e2e8f0",
                    background: "#f8fafc",
                  }}
                >
                  <div>
                    <h3
                      style={{ margin: 0, fontSize: "15px", color: "#0369a1" }}
                    >
                      Fotos de la Orden para: {targetComp.tipo}{" "}
                      {targetComp.posicion ? `(${targetComp.posicion})` : ""}
                    </h3>
                    <span style={{ fontSize: "11px", color: "#64748b" }}>
                      {targetComp.fotos.length} fotos seleccionadas (haz clic en
                      una foto para añadir o quitar)
                    </span>
                  </div>
                  <button
                    type="button"
                    className="outline"
                    onClick={() => setActiveGalleryModalCompId(null)}
                    style={{ padding: "4px 10px", fontSize: "12px" }}
                  >
                    <X size={16} /> Cerrar
                  </button>
                </div>

                <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>
                  {galeria.length === 0 ? (
                    <div
                      style={{
                        textAlign: "center",
                        padding: "40px 20px",
                        color: "#64748b",
                      }}
                    >
                      <Camera
                        size={36}
                        color="#94a3b8"
                        style={{ marginBottom: "10px" }}
                      />
                      <p style={{ margin: 0, fontWeight: 600 }}>
                        No hay fotos cargadas en la bandeja de la orden.
                      </p>
                      <small>
                        Sube las fotos descargadas de WhatsApp desde la cabecera
                        de la sección de componentes.
                      </small>
                    </div>
                  ) : (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fill, minmax(170px, 1fr))",
                        gap: "12px",
                      }}
                    >
                      {galeria.map((foto) => {
                        const isSelected = targetComp.fotos.some(
                          (f) => f.id === foto.id,
                        );
                        return (
                          <div
                            key={foto.id}
                            onClick={() => {
                              if (isSelected) {
                                updateComponenteEvaluado(targetComp.id, {
                                  fotos: targetComp.fotos.filter(
                                    (f) => f.id !== foto.id,
                                  ),
                                });
                              } else {
                                handleAddFotoFromGaleria(targetComp.id, foto);
                              }
                            }}
                            style={{
                              border: isSelected
                                ? "2px solid #0284c7"
                                : foto.esEvidenciaDeHallazgo
                                  ? "2px solid #38bdf8"
                                  : "1px solid #cbd5e1",
                              borderRadius: "6px",
                              overflow: "hidden",
                              cursor: "pointer",
                              background: isSelected ? "#f0f9ff" : "#ffffff",
                              position: "relative",
                              transition: "all 0.15s ease",
                            }}
                          >
                            <div
                              style={{
                                height: "110px",
                                background: "#f8fafc",
                                overflow: "hidden",
                              }}
                            >
                              <img
                                src={foto.dataUrl}
                                alt={foto.nombre}
                                style={{
                                  width: "100%",
                                  height: "100%",
                                  objectFit: "cover",
                                }}
                              />
                            </div>
                            <div
                              style={{
                                padding: "8px",
                                fontSize: "11px",
                                display: "flex",
                                flexDirection: "column",
                                gap: "2px",
                              }}
                            >
                              <div
                                style={{
                                  fontWeight: 700,
                                  color: "#0369a1",
                                  textOverflow: "ellipsis",
                                  overflow: "hidden",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {foto.componenteSugerido || "Componente"}
                              </div>
                              <div
                                style={{
                                  fontSize: "10px",
                                  color: "#64748b",
                                  textOverflow: "ellipsis",
                                  overflow: "hidden",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {foto.zonaDetectada || foto.nombre}
                              </div>
                              {foto.esEvidenciaDeHallazgo && (
                                <span
                                  style={{
                                    fontSize: "9px",
                                    background: "#0284c7",
                                    color: "#ffffff",
                                    padding: "1px 4px",
                                    borderRadius: "3px",
                                    alignSelf: "flex-start",
                                    fontWeight: 600,
                                  }}
                                >
                                  🎯 Evidencia de daño
                                </span>
                              )}
                              <div
                                style={{
                                  marginTop: "4px",
                                  textAlign: "center",
                                }}
                              >
                                <span
                                  style={{
                                    display: "block",
                                    fontSize: "10px",
                                    fontWeight: 700,
                                    padding: "3px 6px",
                                    borderRadius: "4px",
                                    background: isSelected
                                      ? "#0284c7"
                                      : "#f1f5f9",
                                    color: isSelected ? "#ffffff" : "#475569",
                                  }}
                                >
                                  {isSelected
                                    ? "✓ Seleccionada"
                                    : "+ Añadir a este comp."}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div
                  style={{
                    padding: "12px 20px",
                    borderTop: "1px solid #e2e8f0",
                    background: "#f8fafc",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontSize: "12px", color: "#475569" }}>
                    Total en componente:{" "}
                    <strong>{targetComp.fotos.length} fotos</strong>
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
    </>
  );
};
