---
name: hpi-tdd
description: Desarrolla cambios del flujo local HPI con pruebas de comportamiento antes del código, PostgreSQL aislado y evidencia de fallo y éxito. Usar al implementar persistencia, revisiones, evidencia o exportaciones.
---

# TDD para HPI

Leer `AGENTS.md`, `ESTADO.md` y la especificación del cambio. Escribir primero la prueba de comportamiento que reproduce el fallo o el nuevo contrato, verificar que falla por el motivo esperado y luego implementar lo mínimo necesario hasta pasar en verde.

## Comandos de verificación

- **Frontend (Vitest + TypeScript + auditoría de carga):**
  - `npx tsc -b`
  - `npm run test` (Vitest en `frontend/src/**/*.test.ts(x)`; sin imports `node:*` porque el `tsconfig.json` del frontend es solo navegador)
  - `node scripts/audit-loading.mjs --build --check` (verifica `failures: []`, carga diferida de visor 3D/Word y ausencia de `pdf-lib`)
- **Backend (compilación + suite aislada en PostgreSQL `test-db`):**
  - `npm run build` en `backend/`
  - `docker compose build api`
  - `docker compose --profile test up -d --wait test-db`
  - `docker compose --profile test run --rm --no-deps -e GEMINI_API_KEY= api node tests/run-isolated.mjs`
  - `docker compose --profile test rm -s -f test-db`

No probar solo nombres de funciones; verificar contratos observables (revisiones `409`, bloqueo `423`, idempotencia, proyección limpia al cliente y ausencia de fugas de datos internos).
