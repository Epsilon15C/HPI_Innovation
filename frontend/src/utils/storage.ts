import type { Evaluation } from '../types/hpi';
import { DraftStore } from '../services/draftStore';
export { readLegacyDrafts } from '../services/draftMigration';
const store = new DraftStore();
export const loadEvaluations = (): Promise<Evaluation[]> => store.load();
export const saveEvaluations = (records: Evaluation[]): Promise<void> => store.save(records);
export const recoverSavedDraft = (saved: Evaluation, expected: Evaluation) =>
  store.recoverSaved(saved, expected);
export const deleteEvaluationDraft = (id: string): Promise<void> => store.deleteDraft(id);
