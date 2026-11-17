import React, { useState, useEffect, useRef, useCallback } from "react";
import { Info } from "lucide-react";
import { Evaluation, PageId } from "./types/hpi";
import {
  createEmptyEvaluation,
  getMissingRequirements,
} from "./utils/hpiRules";
import {
  loadEvaluations,
  readLegacyDrafts,
  deleteEvaluationDraft,
} from "./utils/storage";
import { useDraftStorage } from "./components/useDraftStorage";
import { DraftStorageStatus } from "./components/DraftStorageStatus";
import { reopenEvaluationApi } from "./services/api";
import { Sidebar } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { DashboardView } from "./components/DashboardView";
import { EvaluationsListView } from "./components/EvaluationsListView";
import { SavedReportsView } from "./components/SavedReportsView";
import {
  saveReport,
  readSavedReport,
  changeSavedReportState,
  fetchNextDocumentCode,
  deleteSavedReport,
  SavedReportApiError,
} from "./services/savedReports";
import {
  DeleteEvaluationModal,
  type DeleteEvaluationTarget,
} from "./components/DeleteEvaluationModal";
import { reportIdentity } from "./services/reportIdentity";
import {
  SavedReportStateDialog,
  type SavedStateItem,
} from "./components/SavedReportStateDialog";
import { prepareReportPhotos } from "./utils/photoOrientation";
import { ReviewApprovalView } from "./components/ReviewApprovalView";
import { HistoryView } from "./components/HistoryView";
import { peruDateTime } from "../../shared/calendar-date";
import { ReopenModal } from "./components/ReopenModal";
import { MasterDataView } from "./components/MasterDataView";
import { NewEvaluationModal } from "./components/NewEvaluationModal";
import { CloneEvaluationModal } from "./components/CloneEvaluationModal";
import { cloneEvaluationAsTwin } from "./utils/hpiRules";
import { UnsavedChangesModal } from "./components/UnsavedChangesModal";
import { SavedHistoryModal } from "./components/SavedHistoryModal";
import "./styles.css";
import {
  materializeClassification,
  reconcileAssessmentEdit,
  copyWithoutClassification,
} from "./services/classificationState";
import {
  canUndoSuggestion,
  restoreSuggestion,
  type SuggestionUndo,
} from "./services/suggestionUndo";
import { ReportWorkspace } from "./services/reportWorkspace";
import { useReportIdentities } from "./components/useReportIdentities";
import "./components/report-identity.css";
import {
  deferredComponent,
  DeferredNotice,
} from "./components/DeferredFeature";
const EvaluationFormView = deferredComponent<
  React.ComponentProps<
    typeof import("./components/EvaluationFormView").EvaluationFormView
  >
>(
  () =>
    import("./components/EvaluationFormView").then((m) => ({
      default: m.EvaluationFormView,
    })),
  (_props, failed, retry) => (
    <DeferredNotice name="el formulario" failed={failed} retry={retry} />
  ),
);
const FullReportViewer = deferredComponent<
  React.ComponentProps<
    typeof import("./components/FullReportViewer").FullReportViewer
  >
>(
  () =>
    import("./components/FullReportViewer").then((m) => ({
      default: m.FullReportViewer,
    })),
  (props, failed, retry) => (
    <DeferredNotice
      name="el reporte"
      failed={failed}
      retry={retry}
      onClose={props.onClose}
      closeLabel="Cerrar reporte"
    />
  ),
);

export const App: React.FC = () => {
  const [initial, setInitial] = useState<{
    records: Evaluation[];
    error: string;
  } | null>(null);
  useEffect(() => {
    let active = true;
    loadEvaluations()
      .then((records) => {
        if (active) setInitial({ records, error: "" });
      })
      .catch((e) => {
        let records: Evaluation[] = [];
        try {
          records = readLegacyDrafts(globalThis.localStorage);
        } catch {
          /* Keep unreadable legacy data untouched and allow access to PostgreSQL. */
        }
        if (active) setInitial({ records, error: (e as Error).message });
      });
    return () => {
      active = false;
    };
  }, []);
  return initial ? (
    <WorkspaceApp
      initialRecords={initial.records}
      initialError={initial.error}
    />
  ) : (
    <p className="draft-loading" role="status">
      Abriendo borradores…
    </p>
  );
};
const WorkspaceApp: React.FC<{
  initialRecords: Evaluation[];
  initialError: string;
}> = ({ initialRecords, initialError }) => {
  const workspace = useRef<ReportWorkspace | null>(null);
  if (!workspace.current)
    workspace.current = new ReportWorkspace(initialRecords);
  const [records, setRecordState] = useState<Evaluation[]>(
    () => workspace.current!.records,
  );
  const setRecords = useCallback(
    (change: React.SetStateAction<Evaluation[]>) =>
      setRecordState(workspace.current!.update(change)),
    [],
  );
  const [activePage, setActivePage] = useState<PageId>("inicio");
  const savingNavigation = useRef(false);
  const [navigationBusy, setNavigationBusy] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<
      (() => void) | null
    >(null),
    [historyOpen, setHistoryOpen] = useState(false),
    [navigationError, setNavigationError] = useState("");
  const [newEvaluationOpen, setNewEvaluationOpen] = useState(false),
    [createEvaluationBusy, setCreateEvaluationBusy] = useState(false),
    [createEvaluationError, setCreateEvaluationError] = useState(""),
    [nextDocumentCode, setNextDocumentCode] = useState(""),
    [loadingNextCode, setLoadingNextCode] = useState(false),
    [cloneSource, setCloneSource] = useState<Evaluation | null>(null),
    [deleteTarget, setDeleteTarget] = useState<Evaluation | null>(null);
  const [selectedId, setSelectedId] = useState<string>(
    () => records[0]?.id || "",
  );
  const [notice, setNotice] = useState<string>("");
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 780);
  const [viewerReport, setViewerReport] = useState<Evaluation | null>(null);
  const [isReopenModalOpen, setIsReopenModalOpen] = useState<boolean>(false);
  const [savedRefresh, setSavedRefresh] = useState(0),
    [savedTransition, setSavedTransition] = useState<{
      item: SavedStateItem;
      target: "borrador" | "finalizado";
      draft?: Evaluation;
    } | null>(null);


  const localDraft = useDraftStorage(records, initialError, setRecords),
    localDraftRef = useRef(localDraft);
  localDraftRef.current = localDraft;
  const identities = useReportIdentities(records, savedRefresh);
  useEffect(() => {
    const mobile = window.matchMedia("(max-width:780px)");
    const closeSidebar = (event: MediaQueryListEvent) => {
      if (event.matches) {
        const focused = document
          .getElementById("workspace-sidebar")
          ?.contains(document.activeElement);
        setSidebarOpen(false);
        if (focused) document.getElementById("show-workspace-sidebar")?.focus();
      }
    };
    mobile.addEventListener("change", closeSidebar);
    return () => {
      mobile.removeEventListener("change", closeSidebar);
    };
  }, []);

  const current = records.find((r) => r.id === selectedId) || records[0];
  const currentTitle = current
    ? identities.values.get(current.id)?.primary || current.documentCode || "Informe"
    : "";
  // Auto-guardado periódico en la base de datos (cada 8 minutos)
  const autoSaveBusy = useRef(false);
  useEffect(() => {
    if (activePage !== "formulario" || !current || current.savedEditingStatus === "finalizado") {
      return;
    }
    const interval = setInterval(() => {
      if (
        workspace.current &&
        workspace.current.isDirty(current) &&
        !autoSaveBusy.current
      ) {
        autoSaveBusy.current = true;
        persistReport(current)
          .then(() => {
            showToast("Avance guardado automáticamente en el servidor.");
          })
          .catch((err) => {
            console.warn("Auto-guardado en servidor postergado:", err);
          })
          .finally(() => {
            autoSaveBusy.current = false;
          });
      }
    }, 8 * 60 * 1000); // 8 minutos

    return () => clearInterval(interval);
  }, [activePage, current]);

  const showToast = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4500);
  };

  const handleUpdate = (
    changes:
      | Partial<Evaluation>
      | ((latest: Evaluation) => Partial<Evaluation>),
  ) => {
    if (current?.savedEditingStatus === "finalizado") return;
    setRecords((prev) =>
      prev.map((r) => {
        if (r.id !== selectedId || r.savedEditingStatus === "finalizado")
          return r;
        const base = materializeClassification(r),
          patch = typeof changes === "function" ? changes(base) : changes;
        if (!Object.keys(patch).length) return r;
        return reconcileAssessmentEdit(r, { ...base, ...patch });
      }),
    );
  };

  const handleRestoreSuggestion = (token: SuggestionUndo) => {
    if (!current || !canUndoSuggestion(current, token))
      return;
    setRecords((previous) =>
      previous.map((report) => {
        if (report.id !== selectedId) return report;
        const restored = restoreSuggestion(report, token);
        return restored || report;
      }),
    );
  };

  const handleNavigate = (page: PageId) => {
    setActivePage(page);
    if (window.matchMedia("(max-width:780px)").matches) setSidebarOpen(false);
  };
  const attemptNavigate = (page: PageId) => {
    if (
      activePage === "formulario" &&
      current &&
      workspace.current!.isDirtyId(current.id) &&
      page !== activePage
    ) {
      setNavigationError("");
      setPendingNavigation(() => () => handleNavigate(page));
      return;
    }
    handleNavigate(page);
  };
  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (
        activePage === "formulario" &&
        current &&
        workspace.current &&
        workspace.current.isDirtyId(current.id)
      ) {
        event.preventDefault();
        event.returnValue = "Hay cambios pendientes de guardar en esta evaluación.";
        return "Hay cambios pendientes de guardar en esta evaluación.";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [activePage, current]);

  const handleOpenEvaluation = async (id: string) => {
    const original = records.find((row) => row.id === id);
    if (original) {
      let record = original;
      if (record.savedRevision || identities.values.get(id)?.persisted) {
        try {
          const saved = await readSavedReport(id);
          openSavedForEdit(saved);
          return;
        } catch (e) {
          showToast(
            "No se pudo comprobar el estado del informe. " +
              (e as Error).message,
          );
          return;
        }
      }
      const prepared = await prepareReportPhotos(record);
      setRecords((previous) =>
        previous.map((row) =>
          row.id === id && row === original ? prepared : row,
        ),
      );
    }
    setSelectedId(id);
    handleNavigate("formulario");
  };

  const handleCreateNew = () => {
    setCreateEvaluationError("");
    setNextDocumentCode("");
    setLoadingNextCode(true);
    setNewEvaluationOpen(true);
    fetchNextDocumentCode()
      .then((code) => {
        setNextDocumentCode(code);
      })
      .catch((err) => {
        setNextDocumentCode("");
        setCreateEvaluationError(
          "No se pudo consultar el correlativo: " + (err as Error).message,
        );
      })
      .finally(() => {
        setLoadingNextCode(false);
      });
  };
  const confirmCreateNew = async () => {
    if (createEvaluationBusy) return;
    setCreateEvaluationBusy(true);
    setCreateEvaluationError("");
    try {
      const newEval = createEmptyEvaluation(records);
      const receipt = await persistReport(newEval);
      setNewEvaluationOpen(false);
      setSelectedId(receipt.id);
      setSavedRefresh((n) => n + 1);
      handleNavigate("formulario");
      showToast(`Nuevo borrador creado (${receipt.documentCode}).`);
    } catch (error) {
      setCreateEvaluationError(
        "No se pudo crear el borrador en la base de datos: " +
          (error as Error).message,
      );
    } finally {
      setCreateEvaluationBusy(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!current) return;
    try {
      await persistReport(current);
      showToast("Informe guardado en la base local.");
    } catch (error) {
      showToast("No se guardó en la base: " + (error as Error).message);
    }
  };
  const persistReport = async (report: Evaluation) => {
    const receipt = await saveReport(report),
      accepted = workspace.current!.acceptSaved(report, receipt);
    setRecordState(accepted.records);
    if (accepted.saved)
      setViewerReport((previous) =>
        previous?.id === report.id ? accepted.saved : previous,
      );
    setSavedRefresh((n) => n + 1);
    return receipt;
  };
  const openSavedForEdit = (report: Evaluation) => {
    workspace.current!.acknowledge(report);
    if (report.savedEditingStatus === "finalizado") {
      setViewerReport(report);
      return;
    }
    const existing = workspace.current!.records.find(
      (row) => row.id === report.id,
    );
    if (existing) {
      setViewerReport(null);
      setSelectedId(report.id);
      handleNavigate("formulario");
      return;
    }
    setRecords((previous) =>
      previous.some((row) => row.id === report.id)
        ? previous.map((row) => (row.id === report.id ? report : row))
        : [report, ...previous],
    );
    setViewerReport(null);
    setSelectedId(report.id);
    handleNavigate("formulario");
  };
  const copyReport = (report: Evaluation) => {
    const next = createEmptyEvaluation(records),
      copy: Evaluation = {
        ...copyWithoutClassification(JSON.parse(JSON.stringify(report))),
        id: next.id,
        descripcion: (report.descripcion || "Informe") + " · Copia",
        documentCode: undefined,
        savedRevision: undefined,
        savedAt: undefined,
        savedEditingStatus: undefined,
        numeroCotizacion: "",
        estado: "Borrador",
        emitidos: [],
        docx: "",
        pdf: "",
      };
    setRecords((previous) => [copy, ...previous]);
    setViewerReport(null);
    setSelectedId(copy.id);
    handleNavigate("formulario");
    showToast("Copia creada; el informe guardado se conserva.");
  };

  const requestSavedState = (
    item: SavedStateItem,
    target: "borrador" | "finalizado",
  ) => {
    const local = workspace.current!.records.find((row) => row.id === item.id);
    setSavedTransition({
      item,
      target,
      draft:
        target === "finalizado" && local && workspace.current!.isDirty(local)
          ? local
          : undefined,
    });
  };
  const confirmSavedState = async () => {
    if (!savedTransition) return;
    let item = savedTransition.item;
    if (savedTransition.draft) {
      const receipt = await persistReport(savedTransition.draft);
      item = { ...item, revision: receipt.revision };
    }
    await changeSavedReportState(item, savedTransition.target);
    const report = await readSavedReport(item.id);
    workspace.current!.acknowledge(report);
    setRecords((previous) =>
      previous.some((row) => row.id === report.id)
        ? previous.map((row) => (row.id === report.id ? report : row))
        : [report, ...previous],
    );
    setSavedRefresh((n) => n + 1);
    setSavedTransition(null);
    if (report.savedEditingStatus === "borrador") {
      setViewerReport(null);
      setSelectedId(report.id);
      handleNavigate("formulario");
      showToast("Edición habilitada. La versión anterior se conserva.");
    } else {
      setViewerReport((previous) =>
        previous?.id === report.id ? report : previous,
      );
      showToast("Informe finalizado. Edición bloqueada.");
    }
  };

  const deleteModalTarget: DeleteEvaluationTarget | null = deleteTarget
    ? (() => {
        const evaluation =
          records.find((row) => row.id === deleteTarget.id) || deleteTarget;
        const identity =
          identities.values.get(evaluation.id) || reportIdentity(evaluation);
        const revision = Math.max(
          evaluation.savedRevision || 0,
          identities.revisions.get(evaluation.id) || 0,
        );
        return { evaluation, identity, revision };
      })()
    : null;

  const confirmDeleteEvaluation = async (target: DeleteEvaluationTarget) => {
    const row = target.evaluation;
    const persisted = !!(
      target.identity.persisted ||
      row.documentCode ||
      (row.savedRevision || 0) > 0
    );
    let alreadyMissingOnServer = false;

    if (!persisted && identities.error) {
      throw new Error(
        "No se pudo verificar si este informe existe en la base de datos. Reintenta conexión antes de eliminar.",
      );
    }

    if (persisted) {
      if (target.revision < 1) {
        identities.reload();
        throw new Error(
          "No se pudo determinar la versión actual del informe. Actualiza e intenta de nuevo.",
        );
      }
      try {
        await deleteSavedReport({ id: row.id, revision: target.revision });
      } catch (error) {
        if (error instanceof SavedReportApiError && error.status === 404) {
          alreadyMissingOnServer = true;
        } else {
          if (error instanceof SavedReportApiError && error.status === 409) {
            identities.reload();
            setSavedRefresh((n) => n + 1);
          }
          throw error;
        }
      }
    }

    await localDraft.remove(row.id, () => deleteEvaluationDraft(row.id));
    workspace.current!.forget(row.id);

    setSelectedId((prev) =>
      prev === row.id
        ? workspace.current!.records.find((r) => r.id !== row.id)?.id || ""
        : prev,
    );
    setViewerReport((prev) => (prev?.id === row.id ? null : prev));
    setCloneSource((prev) => (prev?.id === row.id ? null : prev));
    setSavedTransition((prev) => (prev?.item.id === row.id ? null : prev));
    setDeleteTarget(null);
    setSavedRefresh((n) => n + 1);

    const label = target.identity.persisted
      ? target.identity.primary
      : row.documentCode || "Borrador";
    showToast(
      alreadyMissingOnServer
        ? `El informe (${label}) ya no figuraba en el servidor; se retiró de este navegador.`
        : `Informe eliminado (${label}).`,
    );
  };

  const handleSubmitToReview = () => {
    if (!current) return;
    const missing = getMissingRequirements(current);
    if (missing.length > 0) {
      showToast(
        `Faltan ${missing.length} requisitos obligatorios para enviar a revisión.`,
      );
      handleNavigate("formulario");
      return;
    }

    handleUpdate({ estado: "En revisión" });
    showToast("Evaluación enviada a revisión técnica satisfactoriamente.");
  };

  const handleApprove = () => {
    if (!current) return;
    if (current.estado !== "En revisión") {
      showToast(
        'La evaluación debe estar en estado "En revisión" para ser aprobada.',
      );
      return;
    }

    const missing = getMissingRequirements(current);
    if (missing.length > 0) {
      showToast("No se puede aprobar: Existen requisitos técnicos pendientes.");
      return;
    }

    if (!current.docx || !current.pdf) {
      showToast(
        "No se puede aprobar: Se requiere la pareja completa de archivos DOCX y PDF.",
      );
      return;
    }

    handleUpdate({ estado: "Aprobada" });
    showToast("Aprobación técnica registrada con éxito.");
  };

  const handleIssue = () => {
    if (!current) return;
    if (current.estado !== "Aprobada") {
      showToast("Solo pueden emitirse evaluaciones con aprobación vigente.");
      return;
    }

    const newIssueEntry = `Emisión Oficial R${String(current.revision).padStart(2, "0")} · ${peruDateTime()}`;
    handleUpdate({
      estado: "Emitida",
      emitidos: [...current.emitidos, newIssueEntry],
    });
    showToast("Informe emitido oficialmente. Historial inmutable actualizado.");
  };

  const handleConfirmReopen = async (reason: string) => {
    if (!current) return;
    const nextRevision = current.revision + 1;

    await reopenEvaluationApi(current.id, reason);

    handleUpdate({
      estado: "Borrador",
      revision: nextRevision,
      motivo: reason,
      docx: "",
      pdf: "",
    });
    setIsReopenModalOpen(false);
    showToast(
      `Reapertura exitosa. Iniciada nueva revisión R${String(nextRevision).padStart(2, "0")}.`,
    );
  };

  return (
    <div className={"app" + (!sidebarOpen ? " sidebar-hidden" : "")}>
      <Sidebar
        active={activePage}
        onNavigate={attemptNavigate}
        open={sidebarOpen}
      />

      <div className="main">
        <Topbar
          active={activePage}
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((open) => !open)}
        />

        <main className="content">
          <DraftStorageStatus
            status={localDraft.status}
            error={localDraft.error}
            records={records}
            onRetry={() => void localDraft.flush().catch(() => {})}
            showSuccess={activePage === "formulario"}
          />

          {identities.error && activePage !== "documentos" && (
            <p className="identity-index-error" role="status">
              No se pudieron consultar los códigos de informes guardados.{" "}
              <button
                type="button"
                className="text-link"
                onClick={identities.reload}
              >
                Reintentar
              </button>
            </p>
          )}
          {activePage === "maestros" && <MasterDataView />}
          {activePage === "inicio" && (
            <DashboardView
              onCreate={handleCreateNew}
              onView={setViewerReport}
              onEdit={openSavedForEdit}
              onViewAll={() => handleNavigate("evaluaciones")}
              onViewLocal={() => handleNavigate("evaluaciones")}
              refreshKey={savedRefresh}
            />
          )}

          {activePage === "evaluaciones" && (
            <EvaluationsListView
              records={records}
              identities={identities.values}
              onCreate={handleCreateNew}
              onOpen={handleOpenEvaluation}
              onClone={setCloneSource}
              onDelete={setDeleteTarget}
              onView={setViewerReport}
              onStateChange={requestSavedState}
            />
          )}

          {activePage === "formulario" &&
            current?.savedEditingStatus === "finalizado" && (
              <div className="section">
                <h1>{currentTitle} · Finalizado</h1>
                <p>Este informe tiene la edición bloqueada.</p>
                <div className="button-row">
                  <button
                    className="primary"
                    onClick={() => handleOpenEvaluation(current.id)}
                  >
                    Ver reporte completo
                  </button>
                  <button
                    className="outline"
                    onClick={() =>
                      requestSavedState(
                        {
                          id: current.id,
                          documentCode: current.documentCode,
                          ot: current.ot,
                          revision: current.savedRevision || 1,
                        },
                        "borrador",
                      )
                    }
                  >
                    Volver a editar
                  </button>
                </div>
              </div>
            )}
          {activePage === "formulario" &&
            current &&
            current.savedEditingStatus !== "finalizado" && (
              <EvaluationFormView
                identity={identities.values.get(current.id)?.primary}
                current={current}
                onUpdate={handleUpdate}
                onRestoreSuggestion={handleRestoreSuggestion}
                onSave={handleSaveDraft}
                onViewReport={() => setViewerReport(current)}
                onNavigate={attemptNavigate}
                onLoadOriginal={(source) => {
                  // Additive import: keep an existing edited draft and every other evaluation.
                  setRecords((previous) =>
                    previous.some((r) => r.id === source.id)
                      ? previous
                      : [source, ...previous],
                  );
                  setSelectedId(source.id);
                  showToast(
                    "OT 2321 cargada como borrador local. La fuente original permanece intacta.",
                  );
                }}
              />
            )}

          {activePage === "documentos" && (
            <SavedReportsView
              onView={setViewerReport}
              onEdit={openSavedForEdit}
              onCopy={copyReport}
              onStateChange={requestSavedState}
              refreshKey={savedRefresh}
            />
          )}

          {activePage === "revision" && current && (
            <ReviewApprovalView
              records={records}
              selectedId={selectedId}
              onSelectEvaluation={setSelectedId}
              onSubmitToReview={handleSubmitToReview}
              onApprove={handleApprove}
              onIssue={handleIssue}
            />
          )}

          {activePage === "historial" && current && (
            <>
              <div className="button-row">
                <button
                  className="primary"
                  onClick={() => setHistoryOpen(true)}
                >
                  Ver versiones guardadas
                </button>

              </div>
              <HistoryView
                records={records}
                selectedId={selectedId}
                onSelectEvaluation={setSelectedId}
                onOpenReopenModal={() => setIsReopenModalOpen(true)}
              />
            </>
          )}
        </main>
      </div>

      {notice && (
        <div className="toast">
          <Info size={17} />
          {notice}
        </div>
      )}

      {historyOpen && current && (
        <SavedHistoryModal
          evaluation={current}
          onClose={() => setHistoryOpen(false)}
        />
      )}
      {pendingNavigation && current && (
        <UnsavedChangesModal
          isOpen
          busy={navigationBusy}
          error={navigationError}
          evaluationEv={currentTitle}
          evaluationOt={current.ot}
          onCancel={() => {
            if (!savingNavigation.current) setPendingNavigation(null);
          }}
          onSaveAndContinue={async () => {
            if (savingNavigation.current) return;
            savingNavigation.current = true;
            setNavigationBusy(true);
            setNavigationError("");
            const snapshot = current;
            const action = pendingNavigation;
            try {
              // 1. Asegurar persistencia local inmediata en el navegador
              await localDraft.flush();

              // 2. Intentar guardar en la base de datos
              try {
                await persistReport(snapshot);
                showToast("Avance guardado en el servidor.");
              } catch (serverErr) {
                console.warn(
                  "No se pudo guardar en el servidor, guardado local seguro:",
                  serverErr,
                );
                showToast(
                  "Sin conexión con el servidor. Tu avance quedó protegido en este navegador.",
                );
              }

              setPendingNavigation(null);
              action();
            } catch (e) {
              setNavigationError(
                "No se pudo asegurar el borrador: " + (e as Error).message,
              );
            } finally {
              savingNavigation.current = false;
              setNavigationBusy(false);
            }
          }}
        />
      )}
      {viewerReport && (
        <FullReportViewer
          report={viewerReport}
          identity={identities.values.get(viewerReport.id)?.primary}
          onClose={() => setViewerReport(null)}
          onSave={persistReport}
          onEdit={() =>
            viewerReport.savedEditingStatus === "finalizado"
              ? requestSavedState(
                  {
                    id: viewerReport.id,
                    documentCode: viewerReport.documentCode,
                    ot: viewerReport.ot,
                    revision: viewerReport.savedRevision || 1,
                  },
                  "borrador",
                )
              : openSavedForEdit(viewerReport)
          }
          onSavedReports={() => {
            setViewerReport(null);
            handleNavigate("documentos");
          }}
        />
      )}
      {savedTransition && (
        <SavedReportStateDialog
          item={{
            ...savedTransition.item,
            ev:
              identities.values.get(savedTransition.item.id)?.primary ||
              savedTransition.item.documentCode ||
              savedTransition.item.documentCode || "Informe",
          }}
          target={savedTransition.target}
          saveDraft={!!savedTransition.draft}
          onClose={() => setSavedTransition(null)}
          onConfirm={confirmSavedState}
        />
      )}

      <NewEvaluationModal
        isOpen={newEvaluationOpen}
        nextCode={nextDocumentCode}
        isLoadingCode={loadingNextCode}
        busy={createEvaluationBusy}
        error={createEvaluationError}
        onClose={() => {
          if (!createEvaluationBusy) {
            setNewEvaluationOpen(false);
            setCreateEvaluationError("");
          }
        }}
        onConfirm={confirmCreateNew}
      />
      <CloneEvaluationModal
        isOpen={!!cloneSource}
        sourceEvaluation={cloneSource}
        sourceTitle={
          cloneSource
            ? identities.values.get(cloneSource.id)?.primary
            : undefined
        }
        onClose={() => setCloneSource(null)}
        onConfirm={(source, ot) => {
          const twin = cloneEvaluationAsTwin(source, records, ot || undefined);
          setRecords((previous) => [twin, ...previous]);
          setSelectedId(twin.id);
          setCloneSource(null);
          handleNavigate("formulario");
          showToast(
            "Nueva evaluación creada sin fotografías ni observaciones anteriores.",
          );
        }}
      />
      <DeleteEvaluationModal
        isOpen={!!deleteModalTarget}
        target={deleteModalTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteEvaluation}
      />
      <ReopenModal
        isOpen={isReopenModalOpen}
        onClose={() => setIsReopenModalOpen(false)}
        onConfirm={handleConfirmReopen}
      />
    </div>
  );
};
