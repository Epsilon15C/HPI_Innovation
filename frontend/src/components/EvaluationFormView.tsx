import React, { useEffect, useState } from "react";
import { MachineDescriptionField } from "./MachineDescriptionField";
import { clearCopiedAssessment } from "../services/classificationState";
import type { SuggestionUndo } from "../services/suggestionUndo";
import { peruDateTime } from "../../../shared/calendar-date";
import {
  Save,
  Plus,
  X,
  Image as ImageIcon,
  ChevronRight,
  Upload,
  Trash2,
  Sparkles,
  Layers,
  Copy,
  FileText,
  FileCheck2,
  CheckCircle2,
  Download,
  ExternalLink,
  Clock,
  Loader2,
} from "lucide-react";
import {
  Evaluation,
  FormTab,
  ComponenteEvaluado,
  TipoCilindro,
  CategoriaComponente,
  PageId,
  PhotoItem,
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
  formatComponentLabel,
} from "../utils/hpiRules";
import { processImageFile } from "../utils/imageUtils";
import { getStatusClass } from "./EvaluationsTable";
import {
  prepareReportDownload,
  triggerReportDownload,
  listReportFiles,
  reportFileUrl,
} from "../services/reportFiles";
import { DimensionalControl, getDimensionalPieces } from "./DimensionalControl";
import { GeneralHeaderFields } from "./GeneralHeaderFields";
import { ComponentDescriptionField } from "./ComponentDescriptionField";
import { CadSectionView } from "./CadSectionView";
import { DialogFrame } from "./DialogFrame";
import { AdaptiveTextarea } from "./AdaptiveTextarea";
import { CylinderViewerButton } from "./CylinderViewerButton";
import {
  cylinderFamily,
  workAssessmentLabels,
  workAssessmentColors,
  type WorkAssessment,
} from "../../../shared/cylinder-viewer";
import {
  intermediateControls,
  multistageCylinder,
} from "../../../shared/dimension-reference";
import { PhotoPresentation } from "./PhotoPresentation";
import { orientPhoto } from "../utils/photoOrientation";
import { BatchPhotoUploadModal } from "./BatchPhotoUploadModal";
import { AiConclusionsModal } from "./AiConclusionsModal";
import { WorkshopEvaluationChecklist } from "./WorkshopEvaluationChecklist";

interface EvaluationFormViewProps {
  identity?: string;
  current: Evaluation;
  showPreview?: boolean;
  onTogglePreview?: () => void;
  onUpdate: (
    changes:
      | Partial<Evaluation>
      | ((latest: Evaluation) => Partial<Evaluation>),
  ) => void;
  onRestoreSuggestion?: (token: SuggestionUndo) => void;
  onSave: () => void;
  onNavigate: (page: PageId) => void;
  onLoadOriginal: (report: Evaluation) => void;
  onStateChange?: (target: 'borrador' | 'finalizado') => void;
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
  onUpdate,
  onRestoreSuggestion: _onRestoreSuggestion,
  onSave,
  onNavigate,
  onLoadOriginal: _onLoadOriginal,
  onStateChange,
}) => {
  const [tab, setTab] = useState<FormTab>("generales");
  const [downloadingWord, setDownloadingWord] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState("");
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDownloadWord = async () => {
    setDownloadingWord(true);
    setDownloadError("");
    setUploadError("");
    try {
      const { generateHpiDocxClient } = await import("../utils/reportWord");
      const blob = await generateHpiDocxClient(current);
      const file = await prepareReportDownload(current, blob, "docx");
      triggerReportDownload(file.url, file.name);
      const timestamp = new Date().toLocaleString("es-PE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      onUpdate({
        docxBaseGenerado: file.name,
        docxBaseFecha: timestamp,
      });
      setUploadSuccess(`¡Word base "${file.name}" descargado! Ajusta el formato si lo requieres y luego sube tu PDF final.`);
    } catch (err) {
      setDownloadError(
        (err as Error).message || "No se pudo generar el documento Word.",
      );
    } finally {
      setDownloadingWord(false);
    }
  };

  const handleUploadPdf = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setUploadError("El archivo seleccionado debe ser un documento PDF (.pdf)");
      return;
    }
    setUploadingPdf(true);
    setUploadError("");
    setUploadSuccess("");
    try {
      const buffer = await file.slice(0, 5).arrayBuffer();
      const header = new TextDecoder().decode(buffer);
      if (header !== "%PDF-") {
        throw new Error("El archivo no parece ser un PDF válido (no inicia con %PDF-).");
      }
      const result = await prepareReportDownload(current, file, "pdf");
      setPdfPreviewUrl(result.url);
      onUpdate({ pdf: file.name });
      setUploadSuccess(`Archivo PDF oficial "${file.name}" registrado correctamente.`);
    } catch (err: any) {
      setUploadError(err.message || "Error al procesar el archivo PDF");
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleViewPdf = async () => {
    if (pdfPreviewUrl) {
      window.open(pdfPreviewUrl, "_blank");
      return;
    }
    if (current.id && current.savedAt) {
      try {
        const files = await listReportFiles(current.id);
        const pdfFile = files.find((f) => f.format === "pdf");
        if (pdfFile) {
          window.open(reportFileUrl(pdfFile.id), "_blank");
          return;
        }
      } catch {}
    }
    setUploadError("No se encontró el archivo PDF para previsualizar. Puedes volver a cargarlo.");
  };

  const handleRemovePdf = () => {
    onUpdate({ pdf: "" });
    setPdfPreviewUrl(null);
    setUploadSuccess("");
    setUploadError("");
  };

  const handleUploadDocx = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".docx")) {
      setUploadError("El archivo seleccionado debe ser un documento Word (.docx)");
      return;
    }
    setUploadError("");
    setUploadSuccess("");
    try {
      await prepareReportDownload(current, file, "docx");
      onUpdate({ docx: file.name });
      setUploadSuccess(`Archivo Word ajustado "${file.name}" registrado correctamente.`);
    } catch (err: any) {
      setUploadError(err.message || "Error al procesar el archivo Word");
    }
  };

  const [arrangingId, setArrangingId] = useState(""),
    [arrangement, setArrangement] = useState<{
      id: string;
      text: string;
    } | null>(null);
  const setPreviewComponentId = (_id: string) => {};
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
    setTab("generales");
    setPreviewComponentId("");
    setSelectedCompId(current.componentesEvaluados?.[0]?.id || "");
  }, [current.id]);
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState(""),
    [photoProgress, setPhotoProgress] = useState("");

  // Modo de visualización: "tabs" (Opción A, pieza por pieza) o "all" (todas desplegadas)
  const [viewMode, setViewMode] = useState<"tabs" | "all">("tabs");
  const [selectedCompId, setSelectedCompId] = useState<string>(() => {
    return current.componentesEvaluados?.[0]?.id || "";
  });

  // Modal / selector para añadir nuevo componente del catálogo
  const [showAddModal, setShowAddModal] = useState(false);
  const [showBatchPhotoModal, setShowBatchPhotoModal] = useState(false);
  const [showAiConclusionsModal, setShowAiConclusionsModal] = useState(false);
  const [batchPhotoModalInitialFilter, setBatchPhotoModalInitialFilter] =
    useState<string>("todas");
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>("Todos");
  const [customPosicion, setCustomPosicion] = useState<string>("");
  const [customPiece, setCustomPiece] = useState(""),
    [creatingArchitecture, setCreatingArchitecture] = useState(false);
  const [pendingRemove, setPendingRemove] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [pendingRemoveSpare, setPendingRemoveSpare] = useState<{
    index: number;
    descripcion: string;
    np?: string;
  } | null>(null);
  useEffect(() => {
    if (!pendingRemove && !pendingRemoveSpare) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setPendingRemove(null);
        setPendingRemoveSpare(null);
      }
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [pendingRemove, pendingRemoveSpare]);

  const comps = current.componentesEvaluados || [];
  const activeComp = comps.find((c) => c.id === selectedCompId) || comps[0];
  const activeCompId = activeComp?.id || "";
  const activeCompIndex = comps.findIndex((c) => c.id === activeCompId);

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
    setSelectedCompId(nuevo.id);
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
    setSelectedCompId(copia.id);
  };

  const handleRemoveComponente = (id: string, nombre: string) => {
    if (comps.length <= 1) {
      alert("Debe existir al menos un componente evaluado en el informe.");
      return;
    }
    setPendingRemove({ id, name: nombre });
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
      setSelectedCompId(preset[0]?.id || "");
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

  // Manejo de carga de fotos en Componentes Evaluados (mínimo 2, máximo 6 por componente)
  const handleUploadComponentPhoto = async (
    comp: ComponenteEvaluado,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const currentComp = comps.find((c) => c.id === comp.id) || comp;
    if (currentComp.fotos.length >= 6) {
      alert(
        "Se ha alcanzado el límite máximo de 6 fotografías para esta pieza.",
      );
      e.target.value = "";
      return;
    }
    const remainingSlots = 6 - currentComp.fotos.length;
    const filesToUpload = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      alert(
        `Sólo se pueden cargar ${remainingSlots} fotografía(s) más para no superar el límite de 6.`,
      );
    }
    try {
      setProcessingPhoto(true);
      setPhotoError("");
      const photos: PhotoItem[] = [];
      for (const [index, file] of filesToUpload.entries()) {
        setPhotoProgress(
          `Cargando foto ${index + 1} de ${filesToUpload.length}…`,
        );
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
    const wide = ["cliente"].includes(key);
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

  const renderComponentEditor = (
    c: ComponenteEvaluado,
    i: number,
    isTabMode: boolean,
  ) => {
    const hasValidPhotos = c.fotos.length >= 2;

    return (
      <div
        className={isTabMode ? "active-component-card" : "section form-section"}
        key={c.id}
        style={
          isTabMode
            ? undefined
            : {
                border: "1px solid #cbd5e1",
                borderRadius: "8px",
                marginBottom: "16px",
              }
        }
      >
        {/* Cabecera del componente */}
        <div className="active-comp-header">
          <div className="active-comp-title-group">
            <h3 className="active-comp-name">
              5.{i + 1} {formatComponentLabel(c.tipo, c.posicion)}
            </h3>
            <span className="comp-category-tag">{c.categoria}</span>
            {cylinderFamily(c.tipo) && (
              <CylinderViewerButton
                current={current}
                initialPiece={cylinderFamily(c.tipo)!}
                initialComponentId={c.id}
                onUpdate={onUpdate}
              />
            )}
          </div>

          <div className="active-comp-actions">
            <button
              type="button"
              className="outline"
              style={{ padding: "4px 8px", fontSize: "12px" }}
              onClick={() => handleDuplicateComponente(c)}
              title="Duplicar componente"
            >
              <Copy size={13} /> Duplicar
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
                  formatComponentLabel(c.tipo, c.posicion),
                )
              }
              title="Eliminar componente"
            >
              <Trash2 size={13} /> Eliminar
            </button>
          </div>
        </div>

        {/* Layout ergonómico de 2 columnas */}
        <div className="component-editor-layout">
          {/* Columna Izquierda: Fotografías */}
          <div className="component-evidence-col">
            <div className="evidence-col-header">
              <div className="evidence-title">
                <strong>Evidencia fotográfica</strong>
                <span
                  className={`counter ${hasValidPhotos ? "status-approved" : ""}`}
                >
                  {c.fotos.length} / 6 fotos {hasValidPhotos ? "✓" : "(Mín. 2)"}
                </span>
              </div>
              <div className="photo-arrange">
                <button
                  type="button"
                  className="outline"
                  style={{ fontSize: "11px", padding: "3px 8px" }}
                  disabled={!c.fotos.length || !!arrangingId}
                  onClick={() => arrangePhotos(c)}
                >
                  {arrangingId === c.id ? "Acomodando…" : "Acomodar fotos"}
                </button>
                <small style={{ fontSize: "10px", color: "#64748b" }}>
                  {arrangement?.id === c.id
                    ? arrangement.text
                    : "Máx. 6 por pieza"}
                </small>
              </div>
            </div>

            {/* Grilla compacta de 2 columnas de fotografías (máximo 6) */}
            <div className="compact-photo-grid">
              {c.fotos.map((f: PhotoItem, index: number) => (
                <div className="photo-cell photo-card" key={f.id || index}>
                  <PhotoPresentation
                    photo={f}
                    onChange={(patch) => updatePhoto(c.id, f.id, patch)}
                  />
                  <button
                    type="button"
                    className="delete-btn"
                    title="Eliminar fotografía"
                    onClick={() =>
                      updateComponenteEvaluado(c.id, {
                        fotos: c.fotos.filter((_, j) => j !== index),
                      })
                    }
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}

              {c.fotos.length < 6 ? (
                <>
                  {/* Botón para añadir fotos locales */}
                  <label className="photo-add-label">
                    <Plus size={20} color="#0284c7" />
                    <span>Añadir foto</span>
                    <small>Subir local (máx. 6)</small>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => handleUploadComponentPhoto(c, e)}
                      disabled={processingPhoto}
                    />
                  </label>

                  {/* Botón para elegir de la galería de fotos */}
                  <div
                    className="photo-add-label"
                    onClick={() => {
                      setBatchPhotoModalInitialFilter(c.id);
                      setShowBatchPhotoModal(true);
                    }}
                    style={{
                      cursor: "pointer",
                      background: "#f0f9ff",
                      borderColor: "#7dd3fc",
                    }}
                    title={`Abrir galería de fotos para ${formatComponentLabel(c.tipo, c.posicion)}`}
                  >
                    <ImageIcon size={20} color="#0284c7" />
                    <span style={{ color: "#0369a1" }}>Galería</span>
                    <small style={{ color: "#0284c7" }}>
                      {c.fotos.length > 0
                        ? `${c.fotos.length} foto${c.fotos.length === 1 ? "" : "s"}`
                        : "Ver / asignar"}
                    </small>
                  </div>
                </>
              ) : (
                <div
                  style={{
                    gridColumn: "1 / -1",
                    textAlign: "center",
                    padding: "8px 12px",
                    background: "#f1f5f9",
                    borderRadius: "6px",
                    fontSize: "11px",
                    color: "#64748b",
                    fontWeight: 500,
                  }}
                >
                  Límite de 6 fotos alcanzado para esta pieza
                </div>
              )}
            </div>
          </div>

          {/* Columna Derecha: Dictamen Técnico y Recomendaciones */}
          <div className="component-technical-col">
            {/* Ficha de evaluación rápida de taller para Cilindro / Camisa */}
            <WorkshopEvaluationChecklist
              componentType={c.tipo}
              value={c.checklistTaller}
              onChange={(newState) =>
                updateComponenteEvaluado(c.id, {
                  checklistTaller: newState,
                })
              }
              currentComentario={c.comentario}
              currentRecomendacion={c.recomendacion}
              onApplyTexts={(comentario, recomendacion) =>
                updateComponenteEvaluado(c.id, {
                  comentario,
                  recomendacion,
                })
              }
            />

            <label className="field">
              <span>Comentarios / Observaciones técnicas</span>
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

            {/* Semáforo de daño / Estado técnico del componente */}
            <div className="component-assessment-block" style={{ marginTop: "0.85rem", marginBottom: "0.5rem" }}>
              <span
                style={{
                  display: "block",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                  color: "var(--text-muted, #4b5563)",
                  marginBottom: "0.4rem",
                }}
              >
                Estado técnico (Semáforo de daño)
              </span>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  flexWrap: "wrap",
                }}
              >
                {(["good", "minor", "work"] as const).map((level) => {
                  const isSelected = c.workAssessment === level;
                  const color = workAssessmentColors[level];
                  return (
                    <button
                      key={level}
                      type="button"
                      className={`assessment-chip ${level}${isSelected ? " active" : ""}`}
                      onClick={() =>
                        updateComponenteEvaluado(c.id, {
                          workAssessment: isSelected ? undefined : (level as WorkAssessment),
                        })
                      }
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "0.45rem",
                        padding: "0.4rem 0.8rem",
                        borderRadius: "6px",
                        border: isSelected ? `2px solid ${color}` : "1px solid #d1d5db",
                        background: isSelected ? `${color}18` : "#ffffff",
                        color: isSelected ? color : "#374151",
                        fontWeight: isSelected ? 700 : 500,
                        fontSize: "0.85rem",
                        cursor: "pointer",
                        transition: "all 0.15s ease",
                      }}
                      title={`Marcar como ${workAssessmentLabels[level]}`}
                    >
                      <span
                        style={{
                          width: "10px",
                          height: "10px",
                          borderRadius: "50%",
                          background: color,
                          display: "inline-block",
                          boxShadow: isSelected
                            ? `0 0 0 2px #fff, 0 0 0 3px ${color}`
                            : "none",
                        }}
                      />
                      {workAssessmentLabels[level]}
                    </button>
                  );
                })}
                {c.workAssessment && (
                  <button
                    type="button"
                    onClick={() =>
                      updateComponenteEvaluado(c.id, {
                        workAssessment: undefined,
                      })
                    }
                    style={{
                      padding: "0.35rem 0.6rem",
                      fontSize: "0.8rem",
                      color: "#6b7280",
                      border: "none",
                      background: "transparent",
                      cursor: "pointer",
                      textDecoration: "underline",
                    }}
                    title="Quitar clasificación"
                  >
                    ✕ Limpiar
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Paginador rápido entre piezas al pie del componente (sólo en modo pestaña) */}
        {isTabMode && (
          <div className="component-nav-footer">
            {i > 0 ? (
              <button
                type="button"
                className="outline"
                onClick={() => {
                  const prev = comps[i - 1];
                  if (prev) {
                    setSelectedCompId(prev.id);
                    setPreviewComponentId(prev.id);
                  }
                }}
              >
                ← Anterior: 5.{i} {comps[i - 1]?.tipo}
              </button>
            ) : (
              <span />
            )}

            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button
                type="button"
                className="outline"
                onClick={() => setShowAddModal(true)}
              >
                <Plus size={14} /> Nueva pieza
              </button>

              {i < comps.length - 1 ? (
                <button
                  type="button"
                  className="primary"
                  onClick={() => {
                    const next = comps[i + 1];
                    if (next) {
                      setSelectedCompId(next.id);
                      setPreviewComponentId(next.id);
                    }
                  }}
                >
                  Siguiente: 5.{i + 2} {comps[i + 1]?.tipo} →
                </button>
              ) : (
                <button
                  type="button"
                  className="primary"
                  onClick={() => setTab("dimensiones")}
                >
                  Ir a Control dimensional →
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <div className="form-layout without-report-preview">
        <div className="form-main">
          <div className="page-head form-head">
            <div>
              <button
                className="back"
                onClick={() => onNavigate("evaluaciones")}
              >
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
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  flexWrap: "wrap",
                  marginTop: "6px",
                  fontSize: "13px",
                  color: "#526e79",
                }}
              >
                <span>
                  {current.ot
                    ? `OT ${normalizeOt(current.ot)}`
                    : "Sin OT asignada"}
                </span>
                <span>·</span>
                <span>{current.tipoCilindro || "Clasificación pendiente"}</span>
                <span>·</span>
                <span
                  className={`counter ${
                    current.savedEditingStatus === "finalizado"
                      ? "status-approved"
                      : ""
                  }`}
                  style={{
                    padding: "2px 8px",
                    fontSize: "11px",
                    fontWeight: 600,
                  }}
                >
                  {current.savedEditingStatus === "finalizado"
                    ? "Finalizado"
                    : "Borrador"}
                </span>
                {current.savedAt && (
                  <>
                    <span>·</span>
                    <span
                      style={{ color: "#64748b" }}
                      title="Fecha y hora del último guardado"
                    >
                      Guardado: {peruDateTime(new Date(current.savedAt))}
                    </span>
                  </>
                )}
              </div>
            </div>
            <div className="form-head-right">
              <span className={`status ${getStatusClass(current.estado)}`}>
                {current.estado}
              </span>
              <button
                className="outline"
                onClick={onSave}
                title="Guardar avance en la base de datos"
              >
                <Save size={16} /> Guardar avance
              </button>
              <button
                className="primary"
                type="button"
                onClick={handleDownloadWord}
                disabled={downloadingWord}
                title="Descargar informe oficial en formato Word (.docx)"
              >
                <FileText size={16} />
                {downloadingWord ? "Generando Word..." : "Descargar Word"}
              </button>
            </div>
          </div>

          {downloadError && (
            <div
              className="banner error-banner"
              style={{
                margin: "0 0 16px 0",
                padding: "10px 14px",
                background: "#fef2f2",
                border: "1px solid #f87171",
                borderRadius: "6px",
                color: "#991b1b",
                fontSize: "13px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>{downloadError}</span>
              <button
                type="button"
                onClick={() => setDownloadError("")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#991b1b",
                  cursor: "pointer",
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>
          )}

          {/* Navegación por pestañas */}
          <div className="tabs">
            {[
              ["generales", "1. Información general"],
              ["componentes", `2. Componentes evaluados (${comps.length})`],
              ["dimensiones", "3. Control dimensional"],
              ["repuestos", "4. Repuestos y cierre"],
              ["documentos", "5. Gestión documental"],
              ["cad", "6. Modelo 3D (CAD)"],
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

          {uploadError && (
            <div
              className="banner error-banner"
              style={{
                margin: "12px 0",
                padding: "10px 14px",
                background: "#fef2f2",
                border: "1px solid #f87171",
                borderRadius: "6px",
                color: "#991b1b",
                fontSize: "13px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>{uploadError}</span>
              <button
                type="button"
                onClick={() => setUploadError("")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#991b1b",
                  cursor: "pointer",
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
                margin: "12px 0",
                padding: "10px 14px",
                background: "#f0fdf4",
                border: "1px solid #86efac",
                borderRadius: "6px",
                color: "#166534",
                fontSize: "13px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>{uploadSuccess}</span>
              <button
                type="button"
                onClick={() => setUploadSuccess("")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#166534",
                  cursor: "pointer",
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>
          )}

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
                    <h2>2. Datos del componente</h2>
                    <p className="subtle">
                      Identifica el tipo de cilindro y sus componentes.
                    </p>

                    <div className="cylinder-type-row">
                      {/* Selector de Tipo de Cilindro */}
                      <label className="field cylinder-type-field">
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
                            height: "38px",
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
                        <label className="field cylinder-stages-field">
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
                              height: "38px",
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
                      <div className="cylinder-preset-action">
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

                    <div
                      className="grid-2 general-header-grid"
                      style={{ gap: "20px 14px" }}
                    >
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
                    <div
                      className="grid-2 general-header-grid"
                      style={{ gap: "20px 14px" }}
                    >
                      <MachineDescriptionField
                        current={current}
                        onUpdate={onUpdate}
                      />
                      {renderTextField(
                        "Marca",
                        "maquinaMarca",
                        "Ej: Caterpillar",
                      )}
                      {renderTextField("Modelo", "maquinaModelo", "Ej: 777D")}
                      {renderTextField(
                        "N° de serie",
                        "maquinaSerie",
                        "Serie del chasis",
                      )}
                      {renderTextField(
                        "Referencia del cliente",
                        "maquinaReferencia",
                        "Referencia o código interno del equipo",
                      )}
                      {renderTextField(
                        "Horómetro",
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
                      <div className="form-section-title-row">
                        <h2>4. Recepción</h2>
                        <span
                          className={`counter ${current.recepcionFoto ? "status-approved" : ""}`}
                        >
                          {current.recepcionFoto
                            ? "Fotografía cargada"
                            : "Obligatorio"}
                        </span>
                      </div>
                      <p
                        style={{
                          color: "#64748b",
                          fontSize: "13px",
                          margin: "4px 0 16px",
                        }}
                      >
                        Suba la fotografía del componente al momento de su
                        recepción o llegada a instalaciones de HPI.
                      </p>

                      <div
                        className="reception-simple-container"
                        style={{
                          maxWidth: "620px",
                          margin: "0 auto",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                        }}
                      >
                        {current.recepcionFoto ? (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: "12px",
                              width: "100%",
                            }}
                          >
                            <div
                              className="reception-preview-box"
                              style={{ maxWidth: "100%", width: "100%" }}
                            >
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
                            </div>
                            <div
                              className="reception-actions"
                              style={{ justifyContent: "center" }}
                            >
                              <label
                                className="upload-button"
                                style={{ cursor: "pointer" }}
                              >
                                <Upload size={14} /> Cambiar fotografía
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handleUploadReceptionPhoto}
                                  disabled={processingPhoto}
                                />
                              </label>
                              <button
                                type="button"
                                className="outline"
                                onClick={() =>
                                  onUpdate({ recepcionFoto: null })
                                }
                                title="Eliminar foto de recepción"
                                style={{ color: "#dc2626", fontSize: "12px" }}
                              >
                                <Trash2 size={14} /> Quitar foto
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div
                            style={{
                              display: "flex",
                              flexDirection: "column",
                              width: "100%",
                            }}
                          >
                            <label
                              className="photo-add-label"
                              style={{
                                minHeight: "150px",
                                border: "2px dashed #93c5fd",
                                borderRadius: "8px",
                                background: "#f0f9ff",
                                display: "flex",
                                flexDirection: "column",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: "6px",
                                cursor: "pointer",
                                padding: "24px",
                              }}
                            >
                              <ImageIcon size={32} color="#0284c7" />
                              <span
                                style={{
                                  fontWeight: 600,
                                  color: "#0369a1",
                                  fontSize: "14px",
                                }}
                              >
                                Subir fotografía de llegada
                              </span>
                              <small
                                style={{ color: "#64748b", fontSize: "12px" }}
                              >
                                Haz clic para seleccionar imagen (JPG / PNG)
                              </small>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={handleUploadReceptionPhoto}
                                disabled={processingPhoto}
                                style={{ display: "none" }}
                              />
                            </label>
                          </div>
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
                          }}
                        >
                          5. Componentes evaluados ({comps.length})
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
                        <div
                          style={{
                            display: "inline-flex",
                            borderRadius: "6px",
                            overflow: "hidden",
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                          }}
                        >
                          <button
                            type="button"
                            style={{
                              fontSize: "12px",
                              padding: "6px 12px",
                              border: "none",
                              cursor: "pointer",
                              background:
                                viewMode === "tabs" ? "#0284c7" : "#ffffff",
                              color:
                                viewMode === "tabs" ? "#ffffff" : "#475569",
                              fontWeight: viewMode === "tabs" ? 600 : 400,
                            }}
                            onClick={() => setViewMode("tabs")}
                            title="Ver pieza por pieza en pestañas ergonómicas"
                          >
                            Pestañas
                          </button>
                          <button
                            type="button"
                            style={{
                              fontSize: "12px",
                              padding: "6px 12px",
                              border: "none",
                              cursor: "pointer",
                              background:
                                viewMode === "all" ? "#0284c7" : "#ffffff",
                              color: viewMode === "all" ? "#ffffff" : "#475569",
                              fontWeight: viewMode === "all" ? 600 : 400,
                              borderLeft: "1px solid #cbd5e1",
                            }}
                            onClick={() => setViewMode("all")}
                            title="Ver todas las piezas corridas"
                          >
                            Ver todas
                          </button>
                        </div>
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

                        <button
                          type="button"
                          className="primary"
                          onClick={() => {
                            setBatchPhotoModalInitialFilter("todas");
                            setShowBatchPhotoModal(true);
                          }}
                          style={{
                            background:
                              "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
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
                            boxShadow: "0 1px 3px rgba(2, 132, 199, 0.3)",
                          }}
                        >
                          <ImageIcon size={16} /> Galería de fotos
                          {current.galeriaFotos &&
                            current.galeriaFotos.length > 0 && (
                              <span
                                style={{
                                  background: "rgba(255, 255, 255, 0.25)",
                                  padding: "1px 6px",
                                  borderRadius: "10px",
                                  fontSize: "11px",
                                  fontWeight: 700,
                                  marginLeft: "2px",
                                }}
                              >
                                {current.galeriaFotos.length}
                              </span>
                            )}
                        </button>
                      </div>
                    </div>

                    {showBatchPhotoModal && (
                      <BatchPhotoUploadModal
                        current={current}
                        initialFilter={batchPhotoModalInitialFilter}
                        onClose={() => setShowBatchPhotoModal(false)}
                        onApply={(patch) => onUpdate(patch)}
                      />
                    )}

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

                    {/* Barra de pestañas por componente (Opción A) */}
                    {viewMode === "tabs" && (
                      <div
                        className="component-piece-tabs"
                        role="tablist"
                        aria-label="Componentes inspeccionados"
                      >
                        {comps.map((c, idx) => {
                          const isSelected = c.id === activeCompId;
                          const hasValidPhotos = c.fotos.length >= 2;
                          return (
                            <button
                              key={c.id}
                              type="button"
                              role="tab"
                              aria-selected={isSelected}
                              onClick={() => {
                                setSelectedCompId(c.id);
                                setPreviewComponentId(c.id);
                              }}
                            >
                              <span>
                                {c.workAssessment && (
                                  <span
                                    style={{
                                      display: "inline-block",
                                      width: "7px",
                                      height: "7px",
                                      borderRadius: "50%",
                                      background: workAssessmentColors[c.workAssessment],
                                      marginRight: "5px",
                                      verticalAlign: "middle",
                                    }}
                                    title={workAssessmentLabels[c.workAssessment]}
                                  />
                                )}
                                5.{idx + 1}{" "}
                                {formatComponentLabel(c.tipo, c.posicion)}
                              </span>
                              <span
                                className={`tab-badge ${hasValidPhotos ? "badge-ok" : ""}`}
                              >
                                {c.fotos.length}{" "}
                                {c.fotos.length === 1 ? "foto" : "fotos"}{" "}
                                {hasValidPhotos ? "✓" : ""}
                              </span>
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          className="tab-add-btn"
                          onClick={() => setShowAddModal(true)}
                          title="Agregar nueva pieza del catálogo"
                        >
                          <Plus size={14} /> Agregar componente
                        </button>
                      </div>
                    )}

                    {/* Contenido de componentes: Vista por pestaña activa o vista corrida */}
                    {viewMode === "tabs" ? (
                      activeComp ? (
                        renderComponentEditor(activeComp, activeCompIndex, true)
                      ) : (
                        <div
                          style={{
                            textAlign: "center",
                            padding: "30px",
                            color: "#64748b",
                            background: "#f8fafc",
                            borderRadius: "8px",
                            border: "1px dashed #cbd5e1",
                          }}
                        >
                          <p style={{ margin: "0 0 12px 0", fontSize: "14px" }}>
                            No hay componentes evaluados registrados.
                          </p>
                          <button
                            type="button"
                            className="primary"
                            onClick={() => setShowAddModal(true)}
                          >
                            <Plus size={16} /> Agregar componente del catálogo
                          </button>
                        </div>
                      )
                    ) : (
                      comps.map((c, i) => renderComponentEditor(c, i, false))
                    )}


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
                        <span aria-hidden="true"></span>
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
                          <button
                            type="button"
                            className="spare-delete-btn"
                            title="Eliminar repuesto"
                            aria-label={`Eliminar repuesto ${i + 1}`}
                            onClick={() => {
                              setPendingRemoveSpare({
                                index: i,
                                descripcion:
                                  s.descripcion.trim() || `Ítem ${i + 1}`,
                                np: s.np?.trim(),
                              });
                            }}
                          >
                            <Trash2 size={16} />
                          </button>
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

                    {/* Asistente IA para Maquinados y Conclusiones ASD-STE100 */}
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "12px",
                        background:
                          "linear-gradient(135deg, #f0fdf4 0%, #e0f2fe 100%)",
                        border: "1px solid #bae6fd",
                        borderRadius: "10px",
                        padding: "14px 18px",
                        marginBottom: "20px",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "12px",
                        }}
                      >
                        <div
                          style={{
                            background:
                              "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                            color: "#ffffff",
                            padding: "8px",
                            borderRadius: "8px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            boxShadow: "0 2px 4px rgba(2, 132, 199, 0.2)",
                          }}
                        >
                          <Sparkles size={20} />
                        </div>
                        <div>
                          <div
                            style={{
                              fontWeight: 600,
                              fontSize: "14px",
                              color: "#0f172a",
                            }}
                          >
                            Asistente de Maquinados y Conclusiones
                          </div>
                          <div
                            style={{
                              fontSize: "12px",
                              color: "#475569",
                              marginTop: "2px",
                            }}
                          >
                            Filtra automáticamente los maquinados de taller para
                            la Sección 8 y redacta conclusiones técnicas
                            diagnósticas para la Sección 9.
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAiConclusionsModal(true)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "8px",
                          background:
                            "linear-gradient(135deg, #0284c7 0%, #0369a1 100%)",
                          color: "#ffffff",
                          border: "none",
                          padding: "9px 18px",
                          borderRadius: "8px",
                          fontWeight: 600,
                          fontSize: "13px",
                          cursor: "pointer",
                          boxShadow: "0 2px 4px rgba(2, 132, 199, 0.25)",
                        }}
                      >
                        <Sparkles size={16} /> Redactar con IA
                      </button>
                    </div>

                    <div className="section form-section">
                      <h2>8. Maquinados y recuperaciones</h2>
                      <p className="subtle">
                        Detalle de trabajos mecánicos en taller.
                      </p>
                      <AdaptiveTextarea
                        className="fulltext"
                        value={current.trabajos.join("\n")}
                        onFocus={() => setPreviewComponentId("trabajos")}
                        placeholder="Descripción de los trabajos mecánicos en taller..."
                        onChange={(e) => {
                          const val = e.target.value;
                          onUpdate({
                            trabajos: val ? val.split("\n") : [],
                          });
                        }}
                        rows={4}
                      />
                    </div>

                    <div className="section form-section">
                      <h2>9. Conclusiones técnicas</h2>
                      <p className="subtle">
                        Conclusiones diagnósticas del componente evaluado.
                      </p>
                      <AdaptiveTextarea
                        className="fulltext"
                        value={current.conclusiones.join("\n")}
                        onFocus={() => setPreviewComponentId("conclusiones")}
                        placeholder="Conclusiones diagnósticas..."
                        onChange={(e) => {
                          const val = e.target.value;
                          onUpdate({
                            conclusiones: val ? val.split("\n") : [],
                          });
                        }}
                        rows={4}
                      />
                    </div>
                  </>
                )}

                {/* Pestaña 5: Gestión documental y PDF */}
                {tab === "documentos" && (
                  <>
                    <div className="section form-section">
                      <h2>5. Gestión documental y entrega del informe</h2>
                      <p className="subtle">
                        Descarga el informe oficial en formato Word, realiza ajustes de formato o saltos de página en Microsoft Word y carga el PDF final oficial para la entrega al cliente.
                      </p>

                      <div className="documents-grid" style={{ marginTop: "20px" }}>
                        {/* Tarjeta DOCX */}
                        <div className="upload-card" style={{ background: "#ffffff", border: "1px solid #cbd5e1" }}>
                          <FileText size={36} style={{ color: "#007e91" }} />
                          <b style={{ fontSize: "15px" }}>Documento Word editable (.docx)</b>
                          <small>Plantilla oficial con datos técnicos, tablas y evidencia fotográfica.</small>

                          {current.docxBaseGenerado ? (
                            <div className="doc-status-badge doc-status-pending" style={{ fontSize: "12px" }}>
                              <Clock size={16} style={{ flexShrink: 0 }} />
                              <div>
                                <span>Base generado: <strong>{current.docxBaseGenerado}</strong></span>
                                <div style={{ fontSize: "11px", color: "#166534" }}>Descargado el {current.docxBaseFecha}</div>
                              </div>
                            </div>
                          ) : (
                            <small style={{ color: "#64748b" }}>Aún no se ha descargado el Word base para esta revisión.</small>
                          )}

                          <button
                            type="button"
                            className="primary"
                            onClick={handleDownloadWord}
                            disabled={downloadingWord}
                            style={{
                              fontSize: "13px",
                              padding: "10px 22px",
                              justifyContent: "center",
                              gap: "8px",
                              marginTop: "6px",
                            }}
                          >
                            {downloadingWord ? (
                              <>
                                <Loader2 size={16} className="animate-spin" /> Generando Word...
                              </>
                            ) : (
                              <>
                                <Download size={16} /> Descargar Word editable (.docx)
                              </>
                            )}
                          </button>

                          <div style={{ marginTop: "12px", width: "100%", borderTop: "1px dashed #e2e8f0", paddingTop: "12px", display: "flex", flexDirection: "column", alignItems: "center" }}>
                            <label
                              className="upload-button outline"
                              style={{
                                fontSize: "13px",
                                padding: "10px 20px",
                                justifyContent: "center",
                                cursor: "pointer",
                                background: "#ffffff",
                                gap: "8px",
                              }}
                            >
                              <Upload size={16} /> {current.docx ? "Reemplazar Word ajustado (.docx)" : "Subir copia de Word ajustado (.docx)"}
                              <input
                                type="file"
                                accept=".docx"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (f) handleUploadDocx(f);
                                }}
                              />
                            </label>
                            {current.docx && (
                              <small style={{ display: "block", marginTop: "6px", color: "#007e91", fontWeight: 600, fontSize: "12px" }}>
                                Word registrado: {current.docx}
                              </small>
                            )}
                          </div>
                        </div>

                        {/* Tarjeta PDF */}
                        <div className="upload-card" style={{ background: current.pdf ? "#f0fdf4" : "#ffffff", border: current.pdf ? "1px solid #86efac" : "1px solid #cbd5e1" }}>
                          <FileCheck2 size={36} style={{ color: current.pdf ? "#16a34a" : "#007e91" }} />
                          <b style={{ fontSize: "15px" }}>Informe final en PDF (.pdf)</b>
                          <small>Documento oficial exportado desde Word para visualización y entrega al cliente.</small>

                          {current.pdf ? (
                            <>
                              <div className="doc-status-badge doc-status-success" style={{ fontSize: "12px", justifyContent: "space-between" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px", minWidth: 0 }}>
                                  <CheckCircle2 size={18} style={{ color: "#16a34a", flexShrink: 0 }} />
                                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                    PDF cargado: <strong>{current.pdf}</strong>
                                  </span>
                                </div>
                              </div>

                              <div style={{ display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap", marginTop: "10px" }}>
                                <button
                                  type="button"
                                  className="outline"
                                  onClick={handleViewPdf}
                                  title="Abrir el PDF oficial cargado"
                                  style={{ fontSize: "13px", padding: "9px 16px", justifyContent: "center" }}
                                >
                                  <ExternalLink size={15} /> Ver PDF
                                </button>
                                <label
                                  className="upload-button outline"
                                  style={{ fontSize: "13px", padding: "9px 16px", justifyContent: "center", margin: 0, cursor: "pointer" }}
                                >
                                  <Upload size={15} /> Reemplazar
                                  <input
                                    type="file"
                                    accept=".pdf"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) handleUploadPdf(f);
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  className="outline"
                                  onClick={handleRemovePdf}
                                  title="Quitar este PDF"
                                  style={{ color: "#dc2626", borderColor: "#fca5a5", fontSize: "13px", padding: "9px 12px" }}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </div>
                            </>
                          ) : (
                            <div
                              className={`doc-dropzone ${isDragOver ? "is-dragover" : ""}`}
                              onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragOver(true);
                              }}
                              onDragLeave={() => setIsDragOver(false)}
                              onDrop={(e) => {
                                e.preventDefault();
                                setIsDragOver(false);
                                const f = e.dataTransfer.files?.[0];
                                if (f) handleUploadPdf(f);
                              }}
                              style={{ width: "100%", margin: "8px 0" }}
                            >
                              {uploadingPdf ? (
                                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#007e91" }}>
                                  <Loader2 size={24} className="animate-spin" /> Procesando PDF...
                                </div>
                              ) : (
                                <>
                                  <Upload size={28} style={{ color: "#007e91" }} />
                                  <span style={{ fontSize: "13px", fontWeight: 600, color: "#1e293b" }}>
                                    Arrastra tu PDF aquí o examina
                                  </span>
                                  <small style={{ color: "#64748b", fontSize: "11px" }}>
                                    Solo archivos PDF (.pdf) hasta 30 MiB
                                  </small>
                                  <label
                                    className="upload-button primary"
                                    style={{
                                      fontSize: "13px",
                                      padding: "10px 22px",
                                      marginTop: "6px",
                                      justifyContent: "center",
                                      cursor: "pointer",
                                      background: "#176f81",
                                      color: "#ffffff",
                                      borderColor: "#146e7d",
                                    }}
                                  >
                                    <Upload size={16} /> Seleccionar archivo PDF
                                    <input
                                      type="file"
                                      accept=".pdf"
                                      onChange={(e) => {
                                        const f = e.target.files?.[0];
                                        if (f) handleUploadPdf(f);
                                      }}
                                    />
                                  </label>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Cierre y Trazabilidad del Informe */}
                    <div
                      className="report-finish-action"
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "14px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: "10px",
                        padding: "16px 20px",
                        marginTop: "16px",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          flexWrap: "wrap",
                          gap: "12px",
                        }}
                      >
                        <div>
                          <strong style={{ fontSize: "14px", color: "#1e293b" }}>
                            Cierre y Trazabilidad del Informe
                          </strong>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "8px",
                              flexWrap: "wrap",
                              marginTop: "4px",
                              fontSize: "12px",
                              color: "#64748b",
                            }}
                          >
                            <span>Estado:</span>
                            <span
                              className={`counter ${
                                current.savedEditingStatus === "finalizado"
                                  ? "status-approved"
                                  : ""
                              }`}
                              style={{
                                padding: "2px 8px",
                                fontSize: "11px",
                                fontWeight: 600,
                              }}
                            >
                              {current.savedEditingStatus === "finalizado"
                                ? "Finalizado"
                                : "Borrador"}
                            </span>
                            {current.savedAt && (
                              <span>
                                · Último guardado:{" "}
                                <strong>
                                  {peruDateTime(new Date(current.savedAt))}
                                </strong>
                              </span>
                            )}
                            {current.pdf && (
                              <span style={{ color: "#16a34a", fontWeight: 600 }}>
                                · PDF oficial listo para compartir
                              </span>
                            )}
                          </div>
                        </div>
                        <div
                          style={{
                            display: "flex",
                            gap: "10px",
                            alignItems: "center",
                            flexWrap: "wrap",
                          }}
                        >
                          <button
                            className="outline"
                            onClick={onSave}
                            title="Guardar avance en la base de datos"
                          >
                            <Save size={16} /> Guardar avance
                          </button>
                          {onStateChange && (
                            <button
                              className={current.savedEditingStatus === "finalizado" ? "outline" : "primary"}
                              onClick={() =>
                                onStateChange(
                                  current.savedEditingStatus === "finalizado"
                                    ? "borrador"
                                    : "finalizado",
                                )
                              }
                              title={
                                current.savedEditingStatus === "finalizado"
                                  ? "Volver a modo borrador para editar"
                                  : "Marcar informe como finalizado para revisión y entrega"
                              }
                            >
                              {current.savedEditingStatus === "finalizado"
                                ? "Volver a editar"
                                : "Finalizar informe"}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}
                {tab === "cad" && (
                  <CadSectionView
                    current={current}
                    onUpdate={onUpdate}
                    onNotify={(msg) => setUploadSuccess(msg)}
                  />
                )}
                {sectionNext}
              </>
            );
          })()}
        </div>
      </div>

      {pendingRemove && (
        <DialogFrame
          label="Quitar componente"
          onClose={() => setPendingRemove(null)}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "460px",
              padding: "24px",
              borderRadius: "12px",
              background: "#ffffff",
              boxShadow:
                "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "14px",
                marginBottom: "16px",
              }}
            >
              <div
                style={{
                  background: "#fee2e2",
                  color: "#dc2626",
                  padding: "10px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Trash2 size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <h3
                  style={{
                    margin: "0 0 6px 0",
                    fontSize: "17px",
                    fontWeight: 600,
                    color: "#0f172a",
                  }}
                >
                  ¿Eliminar componente?
                </h3>
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 600,
                    color: "#1e293b",
                    marginBottom: "8px",
                  }}
                >
                  {pendingRemove.name}
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: "13px",
                    color: "#64748b",
                    lineHeight: 1.5,
                  }}
                >
                  Se quitará esta pieza y toda su información (fotografías,
                  comentarios y recomendaciones) de este borrador.
                </p>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "20px",
              }}
            >
              <button
                type="button"
                autoFocus
                className="outline"
                onClick={() => setPendingRemove(null)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  fontSize: "13px",
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  const updated = comps.filter(
                    (c) => c.id !== pendingRemove.id,
                  );
                  if (selectedCompId === pendingRemove.id) {
                    setSelectedCompId(updated[0]?.id || "");
                  }
                  const activePieces = new Set(
                    getDimensionalPieces({
                      ...current,
                      componentesEvaluados: updated,
                    }),
                  );
                  const nextDims = { ...(current.dimensiones || {}) };
                  const nextUnits = { ...(current.dimensionUnits || {}) };
                  for (const key of Object.keys(nextDims)) {
                    if (!activePieces.has(key)) {
                      delete nextDims[key];
                    }
                  }
                  for (const key of Object.keys(nextUnits)) {
                    if (!activePieces.has(key)) {
                      delete nextUnits[key];
                    }
                  }
                  onUpdate({
                    componentesEvaluados: updated,
                    componentes: syncLegacyComponentsMap(updated),
                    dimensiones: nextDims,
                    dimensionUnits: nextUnits,
                  });
                  setPendingRemove(null);
                }}
                style={{
                  padding: "8px 18px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#dc2626",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Eliminar componente
              </button>
            </div>
          </div>
        </DialogFrame>
      )}

      {pendingRemoveSpare && (
        <DialogFrame
          label="Eliminar repuesto"
          onClose={() => setPendingRemoveSpare(null)}
        >
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              maxWidth: "460px",
              padding: "24px",
              borderRadius: "12px",
              background: "#ffffff",
              boxShadow:
                "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "14px",
                marginBottom: "16px",
              }}
            >
              <div
                style={{
                  background: "#fee2e2",
                  color: "#dc2626",
                  padding: "10px",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <Trash2 size={24} />
              </div>
              <div style={{ flex: 1 }}>
                <h3
                  style={{
                    margin: "0 0 6px 0",
                    fontSize: "17px",
                    fontWeight: 600,
                    color: "#0f172a",
                  }}
                >
                  ¿Eliminar repuesto?
                </h3>
                <div
                  style={{
                    fontSize: "14px",
                    fontWeight: 600,
                    color: "#1e293b",
                    marginBottom: "8px",
                  }}
                >
                  {pendingRemoveSpare.descripcion}
                  {pendingRemoveSpare.np
                    ? ` (N/P: ${pendingRemoveSpare.np})`
                    : ""}
                </div>
                <p
                  style={{
                    margin: 0,
                    fontSize: "13px",
                    color: "#64748b",
                    lineHeight: 1.5,
                  }}
                >
                  Se quitará este repuesto del listado y se reenumerarán los
                  elementos restantes.
                </p>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: "10px",
                marginTop: "20px",
              }}
            >
              <button
                type="button"
                autoFocus
                className="outline"
                onClick={() => setPendingRemoveSpare(null)}
                style={{
                  padding: "8px 16px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                  background: "#ffffff",
                  color: "#475569",
                  fontSize: "13px",
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="primary"
                onClick={() => {
                  const updated = current.repuestos
                    .filter((_, j) => j !== pendingRemoveSpare.index)
                    .map((row, idx) => ({ ...row, item: idx + 1 }));
                  onUpdate({ repuestos: updated });
                  setPendingRemoveSpare(null);
                }}
                style={{
                  padding: "8px 18px",
                  borderRadius: "8px",
                  border: "none",
                  background: "#dc2626",
                  color: "#ffffff",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                Eliminar repuesto
              </button>
            </div>
          </div>
        </DialogFrame>
      )}

      {showAiConclusionsModal && (
        <AiConclusionsModal
          current={current}
          onClose={() => setShowAiConclusionsModal(false)}
          onApply={(patch) => onUpdate(patch)}
        />
      )}
    </>
  );
};
