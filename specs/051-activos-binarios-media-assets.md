# 051 · Activos binarios deduplicados en `local_hpi.media_assets`

## Objetivo

Sacar los archivos binarios pesados (ensambles CAD `.glb` y fotografías JPEG/PNG) fuera de las columnas `JSONB` de `local_hpi.saved_evaluations`, `local_hpi.saved_evaluation_versions` y `local_hpi.client_deliveries`, almacenándolos una sola vez en la tabla PostgreSQL `local_hpi.media_assets` deduplicada por `sha256`.

Con esto:
- Cada nueva revisión en `saved_evaluation_versions` y cada entrega en `client_deliveries` almacena únicamente referencias livianas (`assetId`, `sha256`, `mimeType`, `size`, `url`/`fileUrl`) en lugar de duplicar megabytes en Base64.
- `pg_dump` / `pg_restore` sigue siendo atómico porque los binarios viven dentro de PostgreSQL (igual que `local_hpi.report_files`).
- El aislamiento de seguridad entre taller, entregas individuales y portales de cliente se mantiene estricto.

## Contrato de almacenamiento (`local_hpi.media_assets`)

- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
- `sha256 text NOT NULL UNIQUE CHECK(length(sha256) = 64)`
- `kind text NOT NULL CHECK(kind IN ('photo', 'cad_glb'))`
- `mime_type text NOT NULL CHECK(mime_type IN ('image/jpeg', 'image/png', 'image/svg+xml', 'model/gltf-binary'))`
- `filename text NOT NULL CHECK(length(filename) BETWEEN 1 AND 255)`
- `size integer NOT NULL CHECK(size > 0 AND size <= 36700160)` (máximo 35 MiB para `.glb`; 15 MiB para fotografías)
- `bytes bytea NOT NULL`
- `created_at timestamptz NOT NULL DEFAULT now()`
- Inmutabilidad: un trigger `media_assets_immutable` bloquea `UPDATE` y `DELETE` sobre `local_hpi.media_assets` para garantizar que los snapshots históricos (`saved_evaluation_versions` y `client_deliveries`) nunca pierdan sus activos.

## Contrato HTTP

### 1. Subida desde taller (autenticado `worker`)
- `POST /api/local/media` (`multipart/form-data` con campo `file` y opcional `kind`: `'photo' | 'cad_glb'`).
- Validación por *magic bytes* reales:
  - `photo`: JPEG (`FF D8 FF`), PNG (`89 50 4E 47 0D 0A 1A 0A`) o SVG (`<svg`), tamaño `<= 15 MiB`.
  - `cad_glb`: encabezado glTF binario (`glTF` = `0x67 0x6C 0x54 0x46`), tamaño `<= 35 MiB`.
- Deduplicación idempotente por `sha256`:
  - Nuevo binario: responde `201` con `{ assetId, sha256, kind, mimeType, filename, size, url: "/api/local/media/<assetId>" }`.
  - Binario ya existente: responde `200` devolviendo el registro existente con su mismo `assetId` y `url`.

### 2. Lectura desde taller (autenticado `worker`)
- `GET /api/local/media/:id`
- Requiere sesión de trabajador (`hpi_worker`).
- Responde los bytes con `Content-Type`, `ETag: "<sha256>"`, `X-Content-Type-Options: nosniff` y `Content-Disposition: inline; filename="..."`.

### 3. Lectura aislada para entregas a cliente
- `GET /api/client/:deliveryId/media/:assetId`
  - Requiere sesión `hpi_client` vigente y no revocada para `:deliveryId`.
  - Verifica que `:assetId` aparezca referenciado en la proyección inmutable (`client_deliveries.projection`) de `:deliveryId`. Si pertenece a otra entrega u otro informe, responde `404`.
- `GET /api/client-portal/:portalId/deliveries/:deliveryId/media/:assetId`
  - Requiere sesión `hpi_portal` vigente, membresía válida de `:deliveryId` en `:portalId` y pertenencia de `:assetId` en `projection`. De lo contrario responde `404`.

### 4. Persistencia de evaluaciones sin Base64 en `JSONB`
- `PUT /api/local/saved-evaluations/:key` acepta referencias por `assetId` (`/api/local/media/<uuid>`) en `recepcionFoto`, `componentesEvaluados[].fotos`, `galeriaFotos` y `cadModel`.
- Toda referencia `assetId` se valida contra `local_hpi.media_assets` (existencia y correspondencia de `kind`).
- Si un cliente o prueba envía un `data:` URI Base64 válido, `persistSavedEvaluation` externaliza el binario dentro de la misma transacción a `local_hpi.media_assets` y persiste únicamente la referencia liviana en `saved_evaluations.content` y `saved_evaluation_versions.content`.
- Resultado verificable: las columnas `JSONB` nunca almacenan `data:image/...;base64,` ni `data:model/gltf-binary;base64,`.

### 5. Proyección de entregas y reescritura de URLs
- `clientProjection` conserva las referencias `assetId` / `sha256` / `mimeType` / `size` en fotos y `cadModel`, rechazando URLs externas o SVG activo.
- `clientReportPackage(d, base)` reescribe dinámicamente `photo.dataUrl` y `cadModel.fileUrl` a `${base}/media/${assetId}` para que el portal cliente y el visor 3D carguen los binarios desde la ruta aislada de la entrega o del portal.

## Criterios de aceptación (TDD)
1. Subir un `.glb` y una foto vía `POST /api/local/media` devuelve `201`, y subir los mismos bytes devuelve `200` con el mismo `assetId` (1 sola fila en `local_hpi.media_assets`).
2. Subir un archivo con magic bytes falsos o tamaño fuera de rango devuelve `400`.
3. Guardar múltiples revisiones de un informe con foto y `.glb` no almacena Base64 en `saved_evaluations.content` ni en `saved_evaluation_versions.content`, y mantiene 1 sola fila por binario en `media_assets`.
4. Un trabajador autenticado descarga los binarios vía `GET /api/local/media/:id`; sin sesión devuelve `401`.
5. Un cliente con sesión de entrega descarga los binarios de SU entrega vía `GET /api/client/:deliveryId/media/:assetId`, pero recibe `404` al intentar acceder al `assetId` de otra entrega o tras revocar su entrega.
6. Un cliente de portal descarga los binarios vía `GET /api/client-portal/:portalId/deliveries/:deliveryId/media/:assetId`, con el mismo aislamiento y revocación.
7. `UPDATE` y `DELETE` directos sobre `local_hpi.media_assets` son bloqueados por el trigger de inmutabilidad.
