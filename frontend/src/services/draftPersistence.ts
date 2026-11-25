import type { Evaluation } from '../types/hpi';
/** Serializes browser writes and replacements; stale renders cannot reapply the old view. */
export class DraftPersistence {
  private latest: Evaluation[];
  private view: Evaluation[];
  private saved: Evaluation[] | null;
  private queue: Promise<void> = Promise.resolve();
  constructor(
    initial: Evaluation[],
    private write: (records: Evaluation[]) => Promise<void>,
    durable = true,
  ) {
    this.latest = this.view = initial;
    this.saved = durable ? initial : null;
  }
  accept(records: Evaluation[]) {
    if (records !== this.view) {
      this.view = records;
      this.latest = records;
    }
  }
  isDurable() {
    return this.saved === this.latest;
  }
  private enqueue(operation: () => Promise<void>) {
    const task = this.queue.catch(() => {}).then(operation);
    this.queue = task;
    return task;
  }
  private async flushLatest() {
    if (this.isDurable()) return;
    for (let attempt = 0; attempt < 3; attempt++) {
      const snapshot = this.latest;
      await this.write(snapshot);
      this.saved = snapshot;
      if (snapshot === this.latest) return;
    }
    throw Error('Hay cambios nuevos pendientes. Reintenta conservar el borrador.');
  }
  flush() {
    return this.enqueue(() => this.flushLatest());
  }
  recover(operation: () => Promise<Evaluation>, commit: (records: Evaluation[]) => void) {
    return this.enqueue(async () => {
      await this.flushLatest();
      const snapshot = this.latest,
        recovered = await operation(),
        next = this.latest.map((r) => (r.id === recovered.id ? recovered : r));
      this.saved = this.latest === snapshot ? next : null;
      this.latest = next;
      commit(next);
    });
  }
  remove(id: string, operation: () => Promise<void>, commit: (records: Evaluation[]) => void) {
    return this.enqueue(async () => {
      await operation();
      const wasDurable = this.saved === this.latest,
        next = this.latest.filter((r) => r.id !== id);
      this.view = next;
      this.latest = next;
      this.saved = wasDurable ? next : null;
      commit(next);
      if (!wasDurable) await this.flushLatest();
    });
  }
}
