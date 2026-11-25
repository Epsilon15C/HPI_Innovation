# 052 · Eliminación de historial duplicado (`saved_evaluation_versions`)

## Objetivo

Mantener la base de datos libre de copias duplicadas del formulario de evaluación: cada informe conserva **una sola fila vigente** en `local_hpi.saved_evaluations` (estado `borrador` o `finalizado`), eliminando la tabla `local_hpi.saved_evaluation_versions` y la ruta `GET /api/local/saved-evaluations/:key/versions`.

## Decisiones de diseño

1. **Una sola fila por informe (`local_hpi.saved_evaluations`)**:
   - Guardar avances (`PUT /api/local/saved-evaluations/:key`), finalizar (`/finalize`) y reabrir (`/reopen`) actualizan la fila única de `saved_evaluations`.
   - La columna `revision` se conserva exclusivamente como contador entero interno de control de concurrencia optimista (CAS / `expectedRevision`, HTTP `409`), sin duplicar `content jsonb` en ninguna tabla de historial.
2. **Integridad de archivos Word/PDF (`local_hpi.report_files`)**:
   - La llave foránea apunta directamente a `local_hpi.saved_evaluations(id)`.
   - `report_files.filename` se calcula y persiste al archivar (inmutable) sin requerir joins históricos.
   - `report_files.technical_sha256` guarda el hash SHA-256 del contenido técnico (excluyendo metadatos documentales `pdf`, `docxBaseGenerado`, `docxBaseFecha`) para que `client-deliveries` siga validando que el PDF oficial corresponde exactamente al contenido técnico actual sin depender de `saved_evaluation_versions`.
3. **Activos binarios y entregas**:
   - `local_hpi.media_assets` sigue deduplicando `.glb` y fotografías por `sha256`.
   - `local_hpi.client_deliveries` sigue congelando únicamente la proyección ligera (texto + UUIDs) al momento de compartir un enlace con el cliente.

## Criterios de aceptación (TDD)
- La tabla `local_hpi.saved_evaluation_versions` no existe en el esquema PostgreSQL.
- `GET /api/local/saved-evaluations/:key/versions` responde `404`.
- Guardar múltiples veces un borrador, finalizar, reabrir y volver a guardar mantiene 1 sola fila por informe en `saved_evaluations`, conservando CAS (`409`), bloqueo de finalizados (`423`), validación de PDF oficial en entregas (`client-delivery-checks`) y deduplicación en `media_assets`.
