# 057 · Migración de runtime a Node.js 26 LTS

## Motivación

Node.js 22 se acerca al fin de su mantenimiento (EOL abril 2027), mientras que **Node.js 26 ("Lithium")** ya está en **Active LTS** desde octubre 2026 con soporte hasta abril 2029. La aplicación no usa addons nativos C++, por lo que migrar a `node:26-alpine` asegura soporte a largo plazo y mejoras de rendimiento de V8 sin cambios de arquitectura.

## Alcance

- Actualizar `backend/Dockerfile.local` a `FROM node:26-alpine`.
- Actualizar `frontend/Dockerfile.local` a `FROM node:26-alpine AS source`.
- Actualizar cualquier referencia a Node 22 en flujos CI (`.github/workflows/`) si aplica.

## Criterios de aceptación (TDD)
1. Compilación local y pruebas (`tsc -b`, Vitest, `audit-loading.mjs --build --check`, backend `npm run build`) pasan sobre Node 26.
2. Reconstrucción de contenedores Docker (`api`, `web`) sobre `node:26-alpine` exitosa y respuestas `200` en `/`, `/cliente/` y `/api/local/health`.
3. Suite completa de backend en `test-db` dentro del contenedor `node:26-alpine` pasa al 100 % sin errores.
