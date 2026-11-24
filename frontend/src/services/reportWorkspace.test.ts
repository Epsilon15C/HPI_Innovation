import { describe, expect, it } from 'vitest';
import { ReportWorkspace, sameReportContent } from './reportWorkspace';
import { makeEvaluation } from '../test/fixtures';

describe('ReportWorkspace & sameReportContent', () => {
  it('detects clean state on persisted baseline and dirty state on edit + revert', () => {
    const base = makeEvaluation();
    const ws = new ReportWorkspace([base]);

    expect(ws.isDirty(base)).toBe(false);
    expect(ws.hasUnsaved()).toBe(false);

    const edited = { ...base, descripcion: 'Descripción editada' };
    ws.update([edited]);
    expect(ws.isDirty(ws.records[0])).toBe(true);
    expect(ws.records[0].savedAt).toBeUndefined();
    expect(ws.hasUnsaved()).toBe(true);

    // Reverting content back to baseline restores clean state and savedAt
    const reverted = { ...ws.records[0], descripcion: base.descripcion };
    ws.update([reverted]);
    expect(ws.isDirty(ws.records[0])).toBe(false);
    expect(ws.records[0].savedAt).toBe(base.savedAt);
    expect(ws.hasUnsaved()).toBe(false);
  });

  it('ignores transient persistence metadata in sameReportContent', () => {
    const a = makeEvaluation({ savedRevision: 1, documentCode: 'INF-000011' });
    const b = makeEvaluation({
      savedRevision: 2,
      documentCode: 'INF-000099',
      savedAt: '2026-11-24T10:00:00.000Z',
      savedEditingStatus: 'finalizado',
    });
    expect(sameReportContent(a, b)).toBe(true);
  });

  it('updates baseline on acceptSaved and ignores late/stale receipts', () => {
    const base = makeEvaluation({ savedRevision: 1 });
    const ws = new ReportWorkspace([base]);
    const edited = { ...base, ot: '2051' };
    ws.update([edited]);

    const { saved } = ws.acceptSaved(edited, {
      id: edited.id,
      documentCode: 'INF-000011',
      revision: 2,
      savedAt: '2026-11-24T12:00:00.000Z',
      sha256: 'abc',
      editingStatus: 'borrador',
    });

    expect(saved?.savedRevision).toBe(2);
    expect(ws.isDirtyId(edited.id)).toBe(false);

    // Stale duplicate receipt for revision 1 must not downgrade revision 2
    const stale = ws.acceptSaved(base, {
      id: base.id,
      documentCode: 'INF-000011',
      revision: 1,
      savedAt: '2026-11-23T17:31:50.000Z',
      sha256: 'old',
      editingStatus: 'borrador',
    });
    expect(stale.saved).toBeNull();
    expect(ws.records[0].savedRevision).toBe(2);
  });

  it('removes record and clears baseline on remove()', () => {
    const base = makeEvaluation();
    const ws = new ReportWorkspace([base]);
    ws.remove(base.id);
    expect(ws.records).toHaveLength(0);
    expect(ws.hasUnsaved()).toBe(false);
  });
});
