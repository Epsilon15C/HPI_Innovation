import type { Evaluation } from '../types/hpi';
import type { SaveReceipt } from './savedReports';

const transient = new Set([
  'documentCode',
  'savedRevision',
  'savedAt',
  'savedEditingStatus',
  'componentes',
]);
const keys = (value: Record<string, unknown>) =>
  Object.keys(value).filter((key) => value[key] !== undefined);
function sameValue(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let index = 0; index < a.length; index++)
      if (
        !sameValue(
          a[index] === undefined ? null : a[index],
          b[index] === undefined ? null : b[index],
        )
      )
        return false;
    return true;
  }
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (
    ![Object.prototype, null].includes(Object.getPrototypeOf(a)) ||
    ![Object.prototype, null].includes(Object.getPrototypeOf(b))
  )
    return false;
  const left = a as Record<string, unknown>,
    right = b as Record<string, unknown>,
    names = keys(left);
  return (
    names.length === keys(right).length &&
    names.every(
      (key) => Object.prototype.hasOwnProperty.call(right, key) && sameValue(left[key], right[key]),
    )
  );
}
/** Same payload as saveReport, before its local photo URL resolution. */
export function sameReportContent(a: Evaluation, b: Evaluation): boolean {
  if (a === b) return true;
  const names = keys(a as unknown as Record<string, unknown>).filter((key) => !transient.has(key));
  return (
    names.length ===
      keys(b as unknown as Record<string, unknown>).filter((key) => !transient.has(key)).length &&
    names.every(
      (key) =>
        Object.prototype.hasOwnProperty.call(b, key) && sameValue((a as any)[key], (b as any)[key]),
    )
  );
}
const persisted = (report: Evaluation) =>
  Number.isInteger(report.savedRevision) &&
  (report.savedRevision || 0) > 0 &&
  typeof report.savedAt === 'string' &&
  Number.isFinite(Date.parse(report.savedAt)) &&
  typeof report.documentCode === 'string' &&
  !!report.documentCode.trim() &&
  ['borrador', 'finalizado'].includes(report.savedEditingStatus || '');
type Update = Evaluation[] | ((latest: Evaluation[]) => Evaluation[]);
export class ReportWorkspace {
  private rows: Evaluation[] = [];
  private baselines = new Map<string, Evaluation>();
  private comparisons = new WeakMap<Evaluation, { base: Evaluation | undefined; dirty: boolean }>();
  constructor(initial: Evaluation[]) {
    for (const report of initial) this.acknowledge(report);
    this.update(initial);
  }
  get records() {
    return this.rows;
  }
  /** Only call for server reads/receipts or previously acknowledged local rows. */
  acknowledge(report: Evaluation): boolean {
    if (!persisted(report)) return false;
    const previous = this.baselines.get(report.id);
    if (previous && (previous.savedRevision || 0) > (report.savedRevision || 0)) return false;
    this.baselines.set(report.id, report);
    return true;
  }
  isDirty(report: Evaluation): boolean {
    const base = this.baselines.get(report.id),
      cached = this.comparisons.get(report);
    if (cached && cached.base === base) return cached.dirty;
    const dirty =
      !base ||
      report.savedRevision !== base.savedRevision ||
      report.savedEditingStatus !== base.savedEditingStatus ||
      report.documentCode !== base.documentCode ||
      !sameReportContent(report, base);
    this.comparisons.set(report, { base, dirty });
    return dirty;
  }
  isDirtyId(id: string) {
    const report = this.rows.find((row) => row.id === id);
    return !!report && this.isDirty(report);
  }
  hasUnsaved() {
    return this.rows.some((report) => this.isDirty(report));
  }
  private status(report: Evaluation): Evaluation {
    const savedAt = this.isDirty(report) ? undefined : this.baselines.get(report.id)!.savedAt;
    return report.savedAt === savedAt ? report : { ...report, savedAt };
  }
  /** Apply once, synchronously, against the latest rows; React reflects the result. */
  update(change: Update): Evaluation[] {
    const next = typeof change === 'function' ? change(this.rows) : change,
      prepared = next.map((report) => this.status(report));
    this.rows = prepared.every((report, index) => report === next[index]) ? next : prepared;
    return this.rows;
  }
  forget(id: string) {
    this.baselines.delete(id);
  }
  remove(id: string): Evaluation[] {
    this.baselines.delete(id);
    return this.update((latest) => latest.filter((row) => row.id !== id));
  }
  acceptSaved(
    snapshot: Evaluation,
    receipt: SaveReceipt,
  ): { records: Evaluation[]; saved: Evaluation | null } {
    const saved = {
      ...snapshot,
      documentCode: receipt.documentCode,
      savedRevision: receipt.revision,
      savedAt: receipt.savedAt,
      savedEditingStatus: receipt.editingStatus,
    };
    if (
      receipt.id !== snapshot.id ||
      !persisted(saved) ||
      (snapshot.savedRevision || 0) > receipt.revision
    )
      throw Error('El recibo no corresponde a este informe y su versión. Conserva el borrador.');
    const previous = this.baselines.get(snapshot.id);
    // A duplicate/late response must not replace a newer known baseline or view.
    if (previous && (previous.savedRevision || 0) > receipt.revision)
      return { records: this.rows, saved: null };
    this.acknowledge(saved);
    const records = this.update((latest) =>
      latest.some((r) => r.id === snapshot.id)
        ? latest.map((r) =>
            r.id === snapshot.id
              ? {
                  ...r,
                  documentCode: receipt.documentCode,
                  savedRevision: receipt.revision,
                  savedEditingStatus: receipt.editingStatus,
                  savedAt: receipt.savedAt,
                }
              : r,
          )
        : [saved, ...latest],
    );
    return { records, saved };
  }
}
