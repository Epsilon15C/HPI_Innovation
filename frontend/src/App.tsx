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
  listDraftRecoveries,
  recoverSavedDraft,
  recoverDraftCopy,
} from "./utils/storage";
import { useDraftStorage } from "./components/useDraftStorage";
import {
  DraftStorageStatus,
  downloadDraftRecovery,
} from "./components/DraftStorageStatus";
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
} from "./services/savedReports";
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
import {
  ChooseSavedVersionDialog,
  DraftRecoveryHistory,
} from "./components/DraftRecoveryDialogs";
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
const RagAdminView = deferredComponent<Record<string, never>>(
  () =>
    import("./components/RagAdminView").then((m) => ({
      default: m.RagAdminView,
    })),
  (_props, failed, retry) => (
    <DeferredNotice name="la administración" failed={failed} retry={retry} />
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
    [cloneSource, setCloneSource] = useState<Evaluation | null>(null);
  const [selectedId, setSelectedId] = useState<string>(
    () => records[0]?.id || "",
  );
  const [notice, setNotice] = useState<string>("");
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth > 780);
  const [showPreview, setShowPreview] = useState(() => window.innerWidth > 900);
  const [viewerReport, setViewerReport] = useState<Evaluation | null>(null);
  const [isReopenModalOpen, setIsReopenModalOpen] = useState<boolean>(false);
  const [savedRefresh, setSavedRefresh] = useState(0),
    [savedTransition, setSavedTransition] = useState<{
      item: SavedStateItem;
      target: "borrador" | "finalizado";
      draft?: Evaluation;
    } | null>(null);
  const [savedChoice, setSavedChoice] = useState<Evaluation | null>(null),
    [recoveryOpen, setRecoveryOpen] = useState(false),
    [recoveryBusy, setRecoveryBusy] = useState(false),
    [recoveryError, setRecoveryError] = useState(""),
    [recoveryCount, setRecoveryCount] = useState(0),
    [recoveryRefresh, setRecoveryRefresh] = useState(0);
  const recovering = useRef(false);

  const localDraft = useDraftStorage(records, initialError, setRecords),
    localDraftRef = useRef(localDraft);
  localDraftRef.current = localDraft;
  const identities = useReportIdentities(records, savedRefresh);
  useEffect(() => {
    const compact = window.matchMedia("(max-width:900px)"),
      mobile = window.matchMedia("(max-width:780px)");
    const closePreview = (event: MediaQueryListEvent) => {
      if (event.matches) {
        const focused = document
          .getElementById("report-preview-panel")
          ?.contains(document.activeElement);
        setShowPreview(false);
        if (focused)
          document.querySelector<HTMLButtonElement>(".preview-toggle")?.focus();
      }
    };
    const closeSidebar = (event: MediaQueryListEvent) => {
      if (event.matches) {
        const focused = document
          .getElementById("workspace-sidebar")
          ?.contains(document.activeElement);
        setSidebarOpen(false);
        if (focused) document.getElementById("show-workspace-sidebar")?.focus();
      }
    };
    compact.addEventListener("change", closePreview);
    mobile.addEventListener("change", closeSidebar);
    return () => {
      compact.removeEventListener("change", closePreview);
      mobile.removeEventListener("change", closeSidebar);
    };
  }, []);

  const current = records.find((r) => r.id === selectedId) || records[0];
  const currentTitle = current
    ? identities.values.get(current.id)?.primary || current.ev
    : "";
  useEffect(() => {
    let active = true;
    if (!current) {
      setRecoveryCount(0);
      return;
    }
    listDraftRecoveries(current.id)
      .then((rows) => {
        if (active) setRecoveryCount(rows.length);
      })
      .catch(() => {
        if (active) setRecoveryCount(-1);
      });
    return () => {
      active = false;
    };
  }, [current?.id, recoveryRefresh]);

  const showToast = (message: string) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 4500);
  };

  const handleUpdate = (
    changes:
      | Partial<Evaluation>
      | ((latest: Evaluation) => Partial<Evaluation>),
  ) => {
    if (recovering.current) return;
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
    if (recovering.current || !current || !canUndoSuggestion(current, token))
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
    const unload = (event: BeforeUnloadEvent) => {
      if (
        workspace.current!.hasUnsaved() &&
        !localDraftRef.current.isDurable()
      ) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", unload);
    return () => window.removeEventListener("beforeunload", unload);
  }, []);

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

  const handleCreateNew = () => setNewEvaluationOpen(true);
  const confirmCreateNew = () => {
    setNewEvaluationOpen(false);
    const newEval = createEmptyEvaluation(records);
    setRecords((prev) => [newEval, ...prev]);
    setSelectedId(newEval.id);
    handleNavigate("formulario");
    showToast(`Nuevo borrador creado (${newEval.ev}).`);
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
    if (existing && workspace.current!.isDirty(existing) && report.savedAt) {
      setRecoveryError("");
      setSavedChoice(report);
      return;
    }
    if (existing && workspace.current!.isDirty(existing)) {
      setViewerReport(null);
      setSelectedId(report.id);
      handleNavigate("formulario");
      return;
    } else
      setRecords((previous) =>
        previous.some((row) => row.id === report.id)
          ? previous.map((row) => (row.id === report.id ? report : row))
          : [report, ...previous],
      );
    setViewerReport(null);
    setSelectedId(report.id);
    handleNavigate("formulario");
  };
  const recoverSavedChoice = async () => {
    if (!savedChoice || recovering.current) return;
    const selected = savedChoice,
      expected = records.find((r) => r.id === selected.id);
    if (!expected) return;
    recovering.current = true;
    setRecoveryBusy(true);
    setRecoveryError("");
    try {
      await localDraft.recover(async () => {
        const fresh = await readSavedReport(selected.id);
        if (fresh.savedEditingStatus === "finalizado")
          throw Error(
            "El informe se finalizó. Ábrelo en Ver y descargar; tus copias se conservan.",
          );
        if (fresh.savedRevision !== selected.savedRevision) {
          setSavedChoice(fresh);
          throw Error(
            "Hay una versión más reciente. Revisa la versión y vuelve a elegir.",
          );
        }
        const recovered = await recoverSavedDraft(fresh, expected);
        workspace.current!.acknowledge(fresh);
        return recovered;
      });
      setSavedChoice(null);
      setViewerReport(null);
      setSelectedId(selected.id);
      setRecoveryRefresh((n) => n + 1);
      handleNavigate("formulario");
      showToast(
        "Guardado recuperado. La copia anterior está en Copias del navegador.",
      );
    } catch (e) {
      setRecoveryError((e as Error).message);
    } finally {
      recovering.current = false;
      setRecoveryBusy(false);
    }
  };
  const recoverLocalCopy = async (copyId: string) => {
    if (!current || recovering.current) return;
    const expected = current;
    recovering.current = true;
    try {
      await localDraft.recover(async () => {
        const server = await readSavedReport(expected.id),
          copy = await recoverDraftCopy(expected.id, copyId, expected, server);
        workspace.current!.acknowledge(server);
        return copy;
      });
      setRecoveryOpen(false);
      setViewerReport(null);
      setSelectedId(expected.id);
      setRecoveryRefresh((n) => n + 1);
      handleNavigate("formulario");
      showToast(
        workspace.current!.isDirtyId(expected.id)
          ? "Copia recuperada sin guardar en el servidor."
          : "Copia recuperada; coincide con el guardado conocido.",
      );
    } finally {
      recovering.current = false;
    }
  };
  const copyReport = (report: Evaluation) => {
    const next = createEmptyEvaluation(records),
      copy: Evaluation = {
        ...copyWithoutClassification(JSON.parse(JSON.stringify(report))),
        id: next.id,
        ev: next.ev,
        nombreOt:
          (report.nombreOt || report.descripcion || "Informe") + " · Copia",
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
          {activePage === "formulario" && current && recoveryCount !== 0 && (
            <button
              className="outline draft-recovery-entry"
              onClick={() => setRecoveryOpen(true)}
            >
              Copias del navegador
              {recoveryCount > 0 ? " (" + recoveryCount + ")" : ""}
            </button>
          )}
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
          {activePage === "rag" && <RagAdminView />}
          {activePage === "inicio" && (
            <DashboardView
              onCreate={handleCreateNew}
              onView={setViewerReport}
              onEdit={openSavedForEdit}
              onViewAll={() => handleNavigate("documentos")}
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
                          ev: current.ev,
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
                showPreview={showPreview}
                onTogglePreview={() => setShowPreview((value) => !value)}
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
                <button
                  className="outline"
                  onClick={() => setRecoveryOpen(true)}
                >
                  Copias del navegador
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
      {savedChoice && (
        <ChooseSavedVersionDialog
          saved={savedChoice}
          identity={
            identities.values.get(savedChoice.id)?.primary ||
            savedChoice.documentCode ||
            savedChoice.ev
          }
          busy={recoveryBusy}
          error={recoveryError}
          onClose={() => {
            if (!recovering.current) setSavedChoice(null);
          }}
          onContinue={() => {
            if (recovering.current) return;
            const id = savedChoice.id;
            setSavedChoice(null);
            setViewerReport(null);
            setSelectedId(id);
            handleNavigate("formulario");
          }}
          onRecover={() => void recoverSavedChoice()}
          onDownload={() => {
            const local = records.find((r) => r.id === savedChoice.id);
            if (local) downloadDraftRecovery([local]);
          }}
        />
      )}
      {recoveryOpen && current && (
        <DraftRecoveryHistory
          reportId={current.id}
          identity={currentTitle}
          ot={current.ot}
          onClose={() => setRecoveryOpen(false)}
          onRecover={recoverLocalCopy}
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
          onDiscardAndContinue={async () => {
            if (savingNavigation.current) return;
            savingNavigation.current = true;
            setNavigationBusy(true);
            setNavigationError("");
            try {
              await localDraft.flush();
              const action = pendingNavigation;
              setPendingNavigation(null);
              action();
            } catch (e) {
              setNavigationError((e as Error).message);
            } finally {
              savingNavigation.current = false;
              setNavigationBusy(false);
            }
          }}
          onSaveAndContinue={async () => {
            if (savingNavigation.current) return;
            savingNavigation.current = true;
            setNavigationBusy(true);
            setNavigationError("");
            const snapshot = current;
            try {
              await persistReport(snapshot);
              if (workspace.current!.isDirtyId(snapshot.id))
                throw new Error(
                  "Hay cambios nuevos pendientes. Guarda de nuevo antes de continuar.",
                );
              setPendingNavigation(null);
              pendingNavigation();
            } catch (e) {
              setNavigationError(
                "No se guardó el informe: " + (e as Error).message,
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
                    ev: viewerReport.ev,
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
              savedTransition.item.ev,
          }}
          target={savedTransition.target}
          saveDraft={!!savedTransition.draft}
          onClose={() => setSavedTransition(null)}
          onConfirm={confirmSavedState}
        />
      )}

      <NewEvaluationModal
        isOpen={newEvaluationOpen}
        onClose={() => setNewEvaluationOpen(false)}
        onConfirm={confirmCreateNew}
        nextEv={createEmptyEvaluation(records).ev}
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
      <ReopenModal
        isOpen={isReopenModalOpen}
        onClose={() => setIsReopenModalOpen(false)}
        onConfirm={handleConfirmReopen}
      />
    </div>
  );
};
