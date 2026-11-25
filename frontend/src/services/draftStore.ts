import { openDB, wrap, type DBSchema, type IDBPDatabase } from 'idb';
import type { Evaluation } from '../types/hpi';
import { migrateDraft, readLegacyDrafts, validateDraftList } from './draftMigration';

type Row = {
  id: string;
  revision: number;
  createdAt: number;
  data: Omit<Evaluation, 'componentes'>;
};

interface DraftDbSchema extends DBSchema {
  drafts: { key: string; value: Row };
  meta: { key: string; value: { key: string; version: number; count: number } };
}

type Options = { factory?: IDBFactory; legacy?: Pick<Storage, 'getItem'>; name?: string };

export class DraftConflictError extends Error {
  constructor() {
    super(
      'Este borrador cambió en otra pestaña. Guarda el avance o descarga una copia antes de recargar.',
    );
  }
}

const record = (value: Evaluation) => {
  const { componentes, ...data } = value;
  return data;
};

const sameValue = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== 'object' ||
    typeof b !== 'object' ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const left = a as Record<string, unknown>,
    right = b as Record<string, unknown>,
    keys = Object.keys(left).filter((key) => left[key] !== undefined),
    other = Object.keys(right).filter((key) => right[key] !== undefined);
  return (
    keys.length === other.length &&
    keys.every(
      (key) => Object.prototype.hasOwnProperty.call(right, key) && sameValue(left[key], right[key]),
    )
  );
};

const storageError = (cause: unknown) =>
  cause instanceof DraftConflictError
    ? cause
    : new Error(
        cause instanceof Error &&
          /borrador|copia|anterior|identidades|componente/i.test(cause.message)
          ? cause.message
          : 'No se pudo guardar el borrador en este navegador. Guarda el avance o descarga una copia.',
      );

function openFactoryDb(
  factory: IDBFactory,
  name: string,
  onClose: () => void,
): Promise<IDBPDatabase<DraftDbSchema>> {
  const timeoutError = new Error(
    'El borrador del navegador está ocupado. Cierra otras ventanas de la app y reintenta.',
  );

  const openPromise: Promise<IDBPDatabase<DraftDbSchema>> =
    factory === globalThis.indexedDB
      ? openDB<DraftDbSchema>(name, 1, {
          upgrade(db) {
            if (!db.objectStoreNames.contains('drafts'))
              db.createObjectStore('drafts', { keyPath: 'id' });
            if (!db.objectStoreNames.contains('meta'))
              db.createObjectStore('meta', { keyPath: 'key' });
          },
          blocked() {
            throw new Error('El borrador del navegador está ocupado.');
          },
          blocking(_cur, _next, event) {
            (event.target as IDBDatabase | null)?.close();
            onClose();
          },
          terminated() {
            onClose();
          },
        })
      : new Promise<IDBPDatabase<DraftDbSchema>>((resolve, reject) => {
          let request: IDBOpenDBRequest;
          try {
            request = factory.open(name, 1);
          } catch (e) {
            reject(e);
            return;
          }
          request.onupgradeneeded = () => {
            if (!request.result.objectStoreNames.contains('drafts'))
              request.result.createObjectStore('drafts', { keyPath: 'id' });
            if (!request.result.objectStoreNames.contains('meta'))
              request.result.createObjectStore('meta', { keyPath: 'key' });
          };
          request.onerror = () => reject(request.error);
          request.onblocked = () => reject(new Error('El borrador del navegador está ocupado.'));
          request.onsuccess = () => {
            const nativeDb = request.result;
            nativeDb.onversionchange = () => {
              nativeDb.close();
              onClose();
            };
            nativeDb.onclose = () => onClose();
            resolve(wrap(nativeDb) as unknown as IDBPDatabase<DraftDbSchema>);
          };
        });

  let expired = false;
  return new Promise<IDBPDatabase<DraftDbSchema>>((resolve, reject) => {
    const timer = setTimeout(() => {
      expired = true;
      reject(timeoutError);
    }, 8000);
    openPromise.then(
      (db) => {
        clearTimeout(timer);
        if (expired) {
          db.close();
          return;
        }
        resolve(db);
      },
      (err) => {
        clearTimeout(timer);
        reject(storageError(err));
      },
    );
  });
}

export class DraftStore {
  private connection?: Promise<IDBPDatabase<DraftDbSchema>>;
  private initializing?: Promise<void>;
  private initialized = false;
  private baseline = new Map<string, Evaluation>();
  private rows = new Map<string, Row>();
  private queue: Promise<void> = Promise.resolve();

  constructor(private options: Options = {}) {}

  private db(): Promise<IDBPDatabase<DraftDbSchema>> {
    if (this.connection) return this.connection;
    const factory = this.options.factory ?? globalThis.indexedDB;
    if (!factory) return Promise.reject(storageError(new Error('Almacenamiento no disponible')));
    this.connection = openFactoryDb(
      factory,
      this.options.name || 'hpi-worker-drafts-v1',
      () => {
        this.connection = undefined;
      },
    ).catch((e) => {
      this.connection = undefined;
      throw storageError(e);
    });
    return this.connection;
  }

  private async initialize() {
    if (this.initialized) return;
    if (this.initializing) return this.initializing;
    this.initializing = (async () => {
      const db = await this.db();
      const imported = Boolean(await db.get('meta', 'legacyImported'));
      if (!imported) {
        const legacy = readLegacyDrafts(this.options.legacy ?? globalThis.localStorage);
        const tx = db.transaction(['drafts', 'meta'], 'readwrite');
        try {
          const metaStore = tx.objectStore('meta');
          if (!(await metaStore.get('legacyImported'))) {
            const draftStore = tx.objectStore('drafts');
            const now = Date.now();
            for (const [index, value] of legacy.entries()) {
              await draftStore.add({
                id: value.id,
                revision: 1,
                createdAt: now - index,
                data: record(value),
              });
            }
            await metaStore.add({ key: 'legacyImported', version: 1, count: legacy.length });
          }
          await tx.done;
        } catch (e) {
          try {
            tx.abort();
          } catch {}
          await tx.done.catch(() => {});
          throw storageError(e);
        }
      }
      const rows = await db.getAll('drafts');
      const stored = new Map<string, Row>(),
        values = new Map<string, Evaluation>();
      for (const row of rows.sort(
        (a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id),
      )) {
        if (row.id !== row.data?.id || !Number.isInteger(row.revision) || row.revision < 1)
          throw new Error('El borrador del navegador es ilegible. No se reemplazó.');
        stored.set(row.id, row);
        values.set(row.id, migrateDraft(row.data));
      }
      this.rows = stored;
      this.baseline = values;
      this.initialized = true;
    })().catch((e) => {
      this.initializing = undefined;
      throw storageError(e);
    });
    return this.initializing;
  }

  async load(): Promise<Evaluation[]> {
    await this.initialize();
    return [...this.baseline.values()];
  }

  save(values: Evaluation[]): Promise<void> {
    const operation = this.queue
      .catch(() => {})
      .then(async () => {
        await this.initialize();
        validateDraftList(values);
        const changed = values.filter((value) => {
          const previous = this.baseline.get(value.id);
          return previous !== value && (!previous || !sameValue(record(previous), record(value)));
        });
        if (!changed.length) return;
        const db = await this.db(),
          written = new Map<string, Row>(),
          tx = db.transaction('drafts', 'readwrite');
        try {
          for (const value of changed) {
            const previous = await tx.store.get(value.id),
              expected = this.rows.get(value.id)?.revision || 0;
            if ((previous?.revision || 0) !== expected) throw new DraftConflictError();
            const row: Row = {
              id: value.id,
              revision: expected + 1,
              createdAt: previous?.createdAt ?? Date.now(),
              data: record(value),
            };
            await tx.store.put(row);
            written.set(value.id, row);
          }
          await tx.done;
        } catch (e) {
          try {
            tx.abort();
          } catch {}
          await tx.done.catch(() => {});
          throw storageError(e);
        }
        for (const value of changed) {
          this.baseline.set(value.id, value);
          this.rows.set(value.id, written.get(value.id)!);
        }
      });
    this.queue = operation;
    return operation;
  }

  async recoverSaved(saved: Evaluation, expected: Evaluation): Promise<Evaluation> {
    if (
      saved.id !== expected.id ||
      !saved.savedAt ||
      !Number.isInteger(saved.savedRevision) ||
      (saved.savedRevision || 0) < 1 ||
      saved.savedEditingStatus !== 'borrador'
    )
      throw new Error('La versión guardada no está disponible para recuperar en edición.');
    const operation = this.queue
      .catch(() => {})
      .then(async () => {
        await this.initialize();
        validateDraftList([saved]);
        const data = structuredClone(record(saved)),
          stored = this.rows.get(saved.id);
        if (!stored) throw new DraftConflictError();
        const db = await this.db(),
          tx = db.transaction('drafts', 'readwrite');
        let written: Row;
        try {
          const previous = await tx.store.get(saved.id),
            revision = this.rows.get(saved.id)?.revision || 0;
          if (!previous || previous.revision !== revision || expected.id !== saved.id)
            throw new DraftConflictError();
          written = {
            id: saved.id,
            revision: revision + 1,
            createdAt: previous.createdAt,
            data,
          };
          await tx.store.put(written);
          await tx.done;
        } catch (e) {
          try {
            tx.abort();
          } catch {}
          await tx.done.catch(() => {});
          throw storageError(e);
        }
        const result = migrateDraft(data);
        this.rows.set(saved.id, written);
        this.baseline.set(saved.id, result);
        return result;
      });
    this.queue = operation.then(
      () => {},
      () => {},
    );
    return operation;
  }

  deleteDraft(id: string): Promise<void> {
    const operation = this.queue
      .catch(() => {})
      .then(async () => {
        await this.initialize();
        const db = await this.db(),
          tx = db.transaction('drafts', 'readwrite');
        try {
          await tx.store.delete(id);
          await tx.done;
        } catch (e) {
          try {
            tx.abort();
          } catch {}
          await tx.done.catch(() => {});
          throw storageError(e);
        }
        this.rows.delete(id);
        this.baseline.delete(id);
      });
    this.queue = operation.then(
      () => {},
      () => {},
    );
    return operation;
  }

  close() {
    this.connection?.then((db) => db.close()).catch(() => {});
    this.connection = undefined;
  }
}
