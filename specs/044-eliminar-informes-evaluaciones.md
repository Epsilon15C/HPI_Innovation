# 044 · Eliminar informes desde Evaluaciones con confirmación

R181 · 09-11-2026 · America/Lima. Solicitud directa del usuario para habilitar la eliminación de informes dentro de la sección **Evaluaciones**, respaldada por un modal de confirmación. Alcance aprobado explícitamente mediante selección: permitir eliminar informes tanto en estado **Borrador** como **Finalizado**, mostrando advertencia adicional cuando esté finalizado o tenga enlaces compartidos vigentes.

## 1. Contrato de interfaz y experiencia de usuario (Evaluaciones)

- **DEL01 (Acceso desde tabla Evaluaciones):** En [EvaluationsTable](frontend/src/components/EvaluationsTable.tsx), el menú contextual de tres puntos de cada fila incluye al final, separado por un divisor visual, el botón **Eliminar informe** con estilo destructivo claro.
- **DEL02 (Modal de confirmación):** Al pulsar **Eliminar informe** se abre `DeleteEvaluationModal` (sobre `DialogFrame`, accesible, cierre por `Escape` bloqueado mientras `busy`, foco inicial seguro en **Cancelar** y orden `Cancelar` / `Eliminar informe`):
  - Muestra la identidad del informe (`INF-XXXXXX` o `Borrador · Sin guardar`), Orden de Trabajo (`OT`), cliente, tipo/componente, versión (`VXXXX` o local sin guardar) y estado (`Borrador`, `Finalizado`, etc.).
  - Si es un borrador local sin guardar en servidor (`!persisted` y `!savedRevision`), advierte que se eliminará permanentemente de este navegador y no podrá recuperarse.
  - Si es un informe guardado en PostgreSQL en `Borrador`, advierte que se retirará del listado operativo (**Evaluaciones**, **Resumen** e **Informes guardados**) y del navegador, conservando el historial/snapshot inmutable para auditoría.
  - Si el informe está **Finalizado** o consulta entregas compartidas activas (`GET /api/local/saved-evaluations/:key/deliveries` con `!revokedAt && expiresAt > now`), presenta una **advertencia destacada adicional**: el informe está finalizado y/o posee enlaces compartidos con clientes (`N enlace(s) activo(s)` si existen) que quedarán revocados automáticamente en el servidor al confirmar.
  - Muestra errores inline con `role="alert"` sin cerrar ni borrar el borrador local si el servidor rechaza la operación (`409`, `401`, `500` o red).

## 2. Contrato Backend y PostgreSQL (borrado lógico seguro)

- **DEL03 (Esquema y migración):** Migración `backend/sql/300_saved_evaluation_delete.sql`, registrada en `migrate()` de `backend/src/local/store.ts`:
  - `ALTER TABLE local_hpi.saved_evaluations ADD COLUMN IF NOT EXISTS deleted_at timestamptz;`
  - Índice parcial `saved_evaluations_active_idx` sobre `(saved_at DESC, id) WHERE deleted_at IS NULL`.
  - No se ejecuta `DELETE` físico sobre `saved_evaluations` para no violar FKs ni disparar triggers de inmutabilidad en `saved_evaluation_versions`, `report_files`, `report_learning_samples`, `report_learning_events`, `client_deliveries` ni `purchase_requests`, y para garantizar que la secuencia correlativa `INF-XXXXXX` nunca reutilice códigos ya emitidos.
- **DEL04 (Endpoint `DELETE /api/local/saved-evaluations/:key`):**
  - Autenticado como trabajador (`worker-auth.ts`, protección de origen).
  - Cuerpo JSON obligatorio: `{ expectedRevision: number }` (`integer >= 1`, `additionalProperties: false`).
  - Transaccional con `pg_advisory_xact_lock(hashtextextended('saved-evaluation:' || key, 0))` y `SELECT ... FOR UPDATE`:
    - Si el registro no existe o ya tiene `deleted_at IS NOT NULL`: rechaza con HTTP `404` (`"Informe guardado no encontrado"`).
    - Si `current.revision !== expectedRevision`: rechaza con HTTP `409` (`"Existe otra versión. Actualiza el listado antes de continuar."`) sin modificar la fila.
    - Actualiza `deleted_at = now()` en `saved_evaluations`.
    - Revoca automáticamente todas las entregas compartidas activas (`UPDATE local_hpi.client_deliveries SET revoked_at = coalesce(revoked_at, now()) WHERE report_id = $1 AND revoked_at IS NULL`), aprovechando la excepción explícita del trigger `immutable_delivery()` que preserva la fila y solo registra `revoked_at`.
    - Responde HTTP `200` con `{ id, documentCode, revision, deletedAt }`.
- **DEL05 (Exclusión consistente y cierre seguro contra reescritura):**
  - `persistSavedEvaluation` (`PUT /api/local/saved-evaluations/:key`): selecciona `deleted_at`; si la fila existe con `deleted_at IS NOT NULL`, rechaza limpiamente con HTTP `404` (`"El informe fue eliminado y ya no está disponible."`) antes de intentar `INSERT` (evita error `500` por PK duplicada).
  - Consultas de operación filtran `deleted_at IS NULL`: `GET /saved-evaluations`, `GET /saved-evaluations/:key`, `GET /saved-evaluations/:key/versions` (devuelve `404` si fue eliminado, conservando `[]` para borradores locales nunca guardados), `POST /finalize`, `POST /reopen`, `GET /overview` y `GET /overview/assessments`, `GET|POST /saved-evaluations/:key/files`, `GET /client-preview`, `GET|POST /deliveries`, `POST /api/client/session`, vistas cliente/portal (`delivery()`, `delivered()`, `GET /api/client-portal/:portalId/reports`), `POST /purchase-requests` (origen `reportId`), `POST /quotation-numbers` (rechaza `404` si eliminado), `origin-preview`/`origin-link`, `resolveRagOrigin`, `rag/admin/retrieval-reports`, `decision-evaluations/datasets` y `decision-evaluations`.
  - Se conservan intactas las filas históricas inmutables (`saved_evaluation_versions`, `report_files`, `client_deliveries`, `report_learning_samples`, `report_learning_events`) y el filtro de exclusión histórica de origen en `ragOriginFilter` (`rag-origin.ts`).

## 3. Almacenamiento en navegador y coordinación de estado

- **DEL06 (`DraftStore`, `DraftPersistence` y `ReportWorkspace`):**
  - `DraftStore.deleteDraft(id)` encola la eliminación atómica en una transacción `readwrite` sobre `['drafts', 'meta']`, removiendo el registro de `drafts`, el índice `draftRecoveryIndex:<id>` y todas las copias `draftRecovery:<id>:*` en `meta`, actualizando `rows` y `baseline` sin afectar otros informes.
  - `DraftPersistence.remove(id, operation, commit)` serializa la limpieza contra `flush()` y auto-guardado (`350ms`) para que ninguna escritura pendiente vuelva a insertar el informe eliminado en IndexedDB.
  - `ReportWorkspace.forget(id)` / `remove(id)` descarta el baseline en memoria sin alterar las filas restantes.
  - Si un borrador tenía estado guardado local en Tab B cuando ya fue eliminado en servidor en Tab A (`DELETE` responde `404`), el cliente retira el borrador local obsoleto e informa al usuario tras no encontrar conflicto `409` ni fallo de red/500.
  - Si la eliminación elimina el informe activo (`selectedId`) o visible en `FullReportViewer`, se limpia `viewerReport` y se reasigna `selectedId` al siguiente informe disponible (o `""`).
