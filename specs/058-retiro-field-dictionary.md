# 058 · Retiro de `local_hpi.field_dictionary` y rutas `/api/local/catalog`

## Motivación

`local_hpi.field_dictionary` y sus rutas `/api/local/catalog` constituían un diccionario legado de texto plano que fue reemplazado completamente por los catálogos estructurados `component_catalog` (`/api/local/component-catalog`) y `machine_catalog` (`/api/local/machine-catalog`). Ningún archivo del frontend consume `/api/local/catalog`.

## Alcance retirado

- **Esquema SQL**: eliminar la tabla `local_hpi.field_dictionary` de `backend/sql/001_production_schema.sql` (quedando 12 tablas exactas en `local_hpi`).
- **Backend**:
  - Eliminar `backend/src/local/routes/catalog-routes.ts` (conservando `backend/src/local/catalog.ts` solo por los helpers `cleanCatalog`/`normalizeCatalog`/`usableCatalog` usados por `customers.ts` y `management.ts`).
  - Retirar `registerCatalogRoutes` de `backend/src/local/app.ts`.
  - Retirar `PUT /api/local/catalog/:id` en `backend/src/local/management.ts`.
- **Pruebas y utilidades**: retirar pruebas obsoletas de `/api/local/catalog` y añadir verificación TDD de que `GET /api/local/catalog` responde `404` y `field_dictionary` no existe en `local_hpi`.

## Criterios de aceptación (TDD)
1. `local_hpi.field_dictionary` no existe en el esquema `local_hpi` y `GET /api/local/catalog` responde `404`.
2. `component_catalog`, `machine_catalog` y `customers` siguen funcionando al 100 %.
3. `backend` compila (`npm run build`), Docker `api` levanta saludable y toda la suite aislada `test-db` pasa al 100 %.
