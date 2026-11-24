import { useEffect, useRef, useState } from 'react';
import type { Evaluation } from '../types/hpi';
import { loadEvaluations, readLegacyDrafts } from '../utils/storage';

export function useInitialDrafts() {
  const [initial, setInitial] = useState<{
    records: Evaluation[];
    error: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    loadEvaluations()
      .then((records) => {
        if (active) setInitial({ records, error: '' });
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

  return initial;
}

export function useMobileSidebarGuard(setSidebarOpen: (open: boolean) => void) {
  useEffect(() => {
    const mobile = window.matchMedia('(max-width:780px)');
    const closeSidebar = (event: MediaQueryListEvent) => {
      if (event.matches) {
        const focused = document
          .getElementById('workspace-sidebar')
          ?.contains(document.activeElement);
        setSidebarOpen(false);
        if (focused) document.getElementById('show-workspace-sidebar')?.focus();
      }
    };
    mobile.addEventListener('change', closeSidebar);
    return () => {
      mobile.removeEventListener('change', closeSidebar);
    };
  }, [setSidebarOpen]);
}

export function useBeforeUnloadGuard(shouldBlock: () => boolean) {
  const guardRef = useRef(shouldBlock);
  guardRef.current = shouldBlock;

  useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      if (guardRef.current()) {
        event.preventDefault();
        event.returnValue = 'Hay cambios pendientes de guardar en esta evaluación.';
        return 'Hay cambios pendientes de guardar en esta evaluación.';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);
}

export function useAutoSaveDraft(options: {
  enabled: boolean;
  report: Evaluation | undefined;
  isDirty: (report: Evaluation) => boolean;
  onPersist: (report: Evaluation) => Promise<unknown>;
  onSaved: () => void;
  intervalMs?: number;
}) {
  const { enabled, report, isDirty, onPersist, onSaved, intervalMs = 8 * 60 * 1000 } = options;
  const busyRef = useRef(false);
  const callbacksRef = useRef({ isDirty, onPersist, onSaved });
  callbacksRef.current = { isDirty, onPersist, onSaved };

  useEffect(() => {
    if (!enabled || !report || report.savedEditingStatus === 'finalizado') {
      return;
    }
    const interval = setInterval(() => {
      if (callbacksRef.current.isDirty(report) && !busyRef.current) {
        busyRef.current = true;
        callbacksRef.current
          .onPersist(report)
          .then(() => {
            callbacksRef.current.onSaved();
          })
          .catch((err) => {
            console.warn('Auto-guardado en servidor postergado:', err);
          })
          .finally(() => {
            busyRef.current = false;
          });
      }
    }, intervalMs);

    return () => clearInterval(interval);
  }, [enabled, report, intervalMs]);
}
