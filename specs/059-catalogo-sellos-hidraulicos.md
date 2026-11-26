# 059 · Catálogo de sellos hidráulicos y panel interno de taller

## Motivación

El taller mantiene la base de datos `DB SELLOS CILINDROS HIDRAULICOS.xlsx` con los kits y despieces de sellos usados en reparaciones previas. Al evaluar un cilindro, el técnico necesita consultar rápidamente el despiece completo de sellos asociado al `N° de parte` del cilindro (`current.parte`) para evitar re-identificar cada sello manualmente, y poder agregar con un clic la fila resumida `Kit de sellos` al punto `7. Listado de repuestos requeridos` (lo único que ve el cliente en el informe Word y en el portal).

## Decisiones de diseño aprobadas

1. **Persistencia y gestión**: tabla `local_hpi.seal_kits` en PostgreSQL + pestaña **"Sellos"** en **Maestros** (`MasterDataView`) para consultar, crear/editar/eliminar e importar/reimportar desde Excel (`.xlsx`).
2. **Cobertura completa del Excel**: se importan tanto los registros con `P/N CILINDRO` (50 cilindros) como las filas sin `P/N CILINDRO` agrupadas por `P/N KIT DE SELLO` + `COMPONENTE/CILINDRO` + `MODELO` + `MARCA`. La búsqueda normaliza mayúsculas, espacios y guiones (`3128 3176 98` == `3128-3176-98` == `3128317698`), con búsqueda secundaria por modelo/marca o P/N de kit.
3. **Inserción explícita en punto 7**: botón **"Agregar Kit de sellos al punto 7"** dentro del panel interno que agrega `{ descripcion: 'Kit de sellos', np: kit.kitPn || '', cantidad: 1 }`, detectando si ya existe una fila de `Kit de sellos` para evitar duplicados y ofrecer actualización de `N/P`.
4. **Solo referencia interna (nunca al cliente)**: el panel interno antes del punto 7 es de solo lectura desde `local_hpi.seal_kits`, no se guarda dentro de `saved_evaluations.content`, no se exporta en `reportWord.ts` y no se proyecta en `clientProjection()`.

## Contrato técnico

- **Tabla PostgreSQL**: `local_hpi.seal_kits`
  - `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`
  - `code text GENERATED ALWAYS AS ('SEL-' || lpad(number::text, GREATEST(6, length(number::text)), '0')) STORED UNIQUE`
  - `signature text NOT NULL UNIQUE` (clave determinista idempotente para re-importación sin duplicar)
  - `cylinder_pn text NOT NULL DEFAULT ''`, `cylinder_pn_norm text NOT NULL DEFAULT ''`
  - `kit_pn text NOT NULL DEFAULT ''`, `kit_pn_norm text NOT NULL DEFAULT ''`
  - `component_name text NOT NULL DEFAULT ''`, `model text NOT NULL DEFAULT ''`, `brand text NOT NULL DEFAULT ''`
  - `items jsonb NOT NULL DEFAULT '[]'::jsonb` (`Array<{ descripcion: string; partNumber: string; dimensions: string; quantity: number }>`)
  - `revision integer NOT NULL DEFAULT 1`, `updated_at timestamptz NOT NULL DEFAULT now()`
- **API Backend (`backend/src/local/seal-kits.ts` + TypeBox en `backend/src/local/schemas/seal-kits.ts`)**:
  - `GET /api/local/seal-kits` (listado completo ordenado)
  - `GET /api/local/seal-kits/lookup?pn=...&model=...&brand=...&q=...` (búsqueda normalizada por P/N cilindro + fallback por modelo/marca/texto)
  - `PUT /api/local/seal-kits/:id` (crear/actualizar con CAS `expectedRevision`)
  - `DELETE /api/local/seal-kits/:id`
  - `POST /api/local/seal-kits/import` (importación idempotente masiva por `signature`)

## Criterios de aceptación (TDD)
1. Pruebas backend (`backend/tests/seal-kits.test.ts` en `test-db`): alta, búsqueda normalizada (`3128-3176-98` encuentra `3128 3176 98`), búsqueda secundaria por modelo/marca cuando falta `cylinder_pn`, importación idempotente sin duplicados y verificación de aislamiento (no se expone en `/api/client/*`).
2. Pruebas frontend (`frontend/src/components/evaluation-form/SealKitReferencePanel.test.tsx`): muestra el despiece completo interno, agrega `Kit de sellos` al punto 7 con `N/P` y `CANT. = 1`, y evita duplicados ofreciendo actualizar `N/P`.
3. Importación real de `DB SELLOS CILINDROS HIDRAULICOS.xlsx` a PostgreSQL local + build Docker (`api`, `web`) + suite completa en verde.
