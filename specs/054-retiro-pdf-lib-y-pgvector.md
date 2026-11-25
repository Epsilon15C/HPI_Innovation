# 054 · Retiro de generación PDF (`pdf-lib`), `pgvector` y residuos RAG

## Motivación

1. **Generación PDF**: el flujo operativo oficial es descargar el documento Word (`.docx`) generado por la web app, ajustarlo si hace falta y subir el Word y PDF oficiales al informe. La visualización del PDF la resuelve directamente el navegador (`<iframe>`/blob URL), por lo que la librería `pdf-lib` y sus reglas de empaquetado ya no se requieren.
2. **RAG y `pgvector`**: el módulo `RagAdminView` y las tablas `rag_*` ya fueron retirados del flujo de producción. Compilar `pgvector` en `backend/Dockerfile.db`, mantener `PageId = 'rag'`, la opción `rag` en `buildApp`, helpers huérfanos en `backend/tests/` y scripts obsoletos en `harness/` añade complejidad y tiempo de build innecesario.

## Alcance retirado

- **Bloque 1 (PDF client-side)**:
  - Desinstalar `pdf-lib` (y `@pdf-lib/*`) de `frontend/package.json` y `frontend/package-lock.json`.
  - Retirar el chunk `vendor-pdf` en `frontend/vite.chunks.ts`.
  - Limpiar checks obsoletos (`pdfEngineDeferred`, `administrationDeferred`, `photoEditorDeferred`) en `frontend/scripts/audit-loading.mjs` y asegurar que `pdf-lib` no exista en ningún bundle.
- **Bloque 2 (`pgvector` y código residual RAG)**:
  - Eliminar `backend/Dockerfile.db` y usar la imagen oficial fijada `postgres:17-alpine@sha256:742f40ea20b9ff2ff31db5458d127452988a2164df9e17441e191f3b72252193` en `compose.yaml` (`db`, `restore-db`, `test-db`).
  - Retirar servicios obsoletos del perfil `tools` en `compose.yaml`: `photo-proof-index`, `pool-python`, `pool-render`.
  - Retirar `'rag'` de `PageId` en `frontend/src/types/hpi.ts` y `rag?: any` de `buildApp` en `backend/src/local/app.ts`.
- **Bloque 3 (Helpers huérfanos y `harness/`)**:
  - Retirar helpers huérfanos de RAG en `backend/tests/`: `classification-edit-checks.ts`, `decision-safety-checks.ts`, `text-guard-api-checks.ts`, `work-classification-checks.ts`.
  - Retirar los 19 scripts/Dockerfiles obsoletos de RAG y pool de inspección fotográfica en `harness/`.

## Capacidades conservadas

- Generación oficial de Word (`.docx`) en navegador (`reportWord.ts`, `pizzip`, plantilla `HPI-OP-F004_plantilla_oficial.docx`).
- Subida, almacenamiento en `local_hpi.report_files`, verificación `technical_sha256`, descarga y vista previa nativa de PDF en taller (`/`) y portal cliente (`/cliente/`).
- Volumen de datos PostgreSQL 17 (`pgdata`) compatible sin pérdida de datos.

## Criterios de aceptación (TDD)
1. `frontend/package.json` no declara `pdf-lib` y ningún chunk de producción importa `pdf-lib`.
2. `backend/Dockerfile.db` no existe y `compose.yaml` usa `postgres:17-alpine` sin `pgvector`.
3. Compilación frontend (`tsc -b`), Vitest, `audit-loading.mjs --build --check`, backend (`npm run build`), Docker (`db`, `api`, `web`) y la suite aislada `test-db` pasan al 100 %.
