---
name: hpi-docker-datos
description: Levanta y verifica el entorno Docker local de HPI con PostgreSQL 17, Node 26, migraciones idempotentes, importación de maestros y respaldos. Usar para arranque, carga de datos, diagnóstico local y respaldo.
---

# Docker y datos HPI

Leer `compose.yaml`. Servicios activos del proyecto `hpi-informes-local`:
- `db`: imagen oficial fijada `postgres:17-alpine` (sin puerto expuesto al host, base `hpi_local`).
- `api`: Node 26 LTS (`node:26-alpine`), ejecuta automáticamente `backend/sql/001_production_schema.sql` al iniciar.
- `web`: `nginx:1.27-alpine`, sirve el panel trabajador en `http://127.0.0.1:5183/` (detrás de `/_worker_auth`) y el portal cliente en `http://127.0.0.1:5183/cliente/`.

## Esquema y datos

El esquema `local_hpi` consta de **12 tablas** definidas en `backend/sql/001_production_schema.sql`: `access_sessions`, `client_deliveries`, `client_portal_deliveries`, `client_portal_links`, `client_portal_sessions`, `client_portals`, `component_catalog` (con columna `seals jsonb`), `customers`, `machine_catalog`, `media_assets`, `report_files` y `saved_evaluations`.

- Fuentes privadas, evidencias y respaldos viven en `.local/`, excluidos de Git y del build Docker.
- Para importar componentes y despiece de sellos por consola: `python harness/import-components-excel.py <ruta.xlsx>` (idempotente por `signature`, mapeando los 10 encabezados `NP` canónicos).
- Para respaldar y verificar restauración en `hpi_restore_check`: `harness/backup-local.ps1`.
- Detener con `docker compose stop`; no usar `down -v` como operación rutinaria.

## Pruebas en PostgreSQL aislado (`test-db`)

Las suites de integración usan exclusivamente el perfil `test` (`test-db` efímero en `tmpfs`, base `hpi_test`):
```powershell
docker compose --profile test up -d --wait test-db
docker compose --profile test run --rm --no-deps -e GEMINI_API_KEY= api node tests/run-isolated.mjs
docker compose --profile test rm -s -f test-db
```
Nunca ejecutar pruebas destructivas ni negativas contra el servicio `db` compartido.
