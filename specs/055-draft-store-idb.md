# 055 · Simplificación de `DraftStore` con `idb`

## Motivación

`frontend/src/services/draftStore.ts` (~333 líneas) envolvía manualmente `IDBOpenDBRequest`, `IDBTransaction` y callbacks `onsuccess`/`onerror`/`onabort` de IndexedDB. Reemplazar esa plomería manual por `idb` (~1.2 KB) reduce código repetitivo y mejora la legibilidad con `async/await` manteniendo idénticas garantías de integridad.

## Alcance

- Instalar `idb` en `frontend` (runtime) y `backend` (`devDependencies` para `draft-storage.test.ts` con `fake-indexeddb`).
- Refactorizar `frontend/src/services/draftStore.ts` usando `openDB` / `wrap` de `idb` y `DBSchema` tipado (`drafts` y `meta`).
- Conservar al 100 % el comportamiento existente:
  - Migración atómica desde `localStorage` (`legacyImported`) sin modificar `localStorage`.
  - Detección de conflictos entre pestañas (`DraftConflictError`).
  - Reversión atómica ante fallos de cuota/escritura (`QuotaExceededError`/`AbortError`).
  - Escritura diferencial (solo registros modificados) y `recoverSaved` / `deleteDraft`.

## Criterios de aceptación (TDD)
1. Toda la suite `backend/tests/draft-storage.test.ts` pasa sin cambios en sus aserciones.
2. `frontend` compila (`tsc -b`), pasa Vitest y `audit-loading.mjs --build --check` (`failures: []`).
