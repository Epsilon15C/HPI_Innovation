import { useEffect, useMemo, useState } from 'react';
import type { Evaluation } from '../types/hpi';
import { listSavedReports, type SavedReportRow } from '../services/savedReports';
import { reportIdentity } from '../services/reportIdentity';
export function useReportIdentities(records: Evaluation[], refresh: number) {
  const [index, setIndex] = useState<SavedReportRow[]>([]),
    [error, setError] = useState(false),
    [retry, setRetry] = useState(0);
  useEffect(() => {
    let current = true;
    listSavedReports()
      .then((rows) => {
        if (current) {
          setIndex(rows);
          setError(false);
        }
      })
      .catch(() => {
        if (current) setError(true);
      });
    return () => {
      current = false;
    };
  }, [refresh, retry, records.length]);
  const values = useMemo(
    () => new Map(records.map((report) => [report.id, reportIdentity(report, index, records)])),
    [records, index],
  );
  const revisions = useMemo(() => new Map(index.map((row) => [row.id, row.revision])), [index]);
  return { values, revisions, error, reload: () => setRetry((value) => value + 1) };
}
