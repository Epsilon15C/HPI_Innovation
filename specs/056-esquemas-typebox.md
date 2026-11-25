# 056 · Fuente única de verdad con `@sinclair/typebox`

## Motivación

Los contratos de `assemblyView` y los payloads de `saved-evaluations` se definían por duplicado: como JSON Schema manual en el backend (`assembly-view.ts`, `saved-evaluations.ts`) y como tipos TypeScript separados en `shared/cylinder-viewer.ts`. `@sinclair/typebox` emite JSON Schema puro compatible de forma nativa con Fastify 5 / AJV y deriva los tipos TypeScript con `Static<typeof Schema>`.

## Alcance

- Instalar `@sinclair/typebox` en `backend` (manteniendo `shared/` con cero dependencias externas para compatibilidad directa entre `frontend`, `backend` y Docker).
- Crear `backend/src/local/schemas/assembly-view.ts` como fuente única de verdad para:
  - `AssemblyViewSchema`, `AssemblyPartSchema`, `AssemblyPointSchema`, `AssemblyVectorSchema`, `BasicPieceSchema`, `WorkAssessmentSchema` y sus tipos `Static<...>`.
- Crear `backend/src/local/schemas/saved-evaluation.ts` para `EvaluationKeyParamsSchema`, `SaveEvaluationBodySchema` y `ExpectedRevisionBodySchema`.
- Consumir esos esquemas desde:
  - `backend/src/local/assembly-view.ts` (eliminando el objeto JSON Schema escrito a mano).
  - `backend/src/local/saved-evaluations.ts` (reemplazando los esquemas manuales de ruta/body).

## Criterios de aceptación (TDD)
1. Nueva prueba `backend/tests/typebox-schemas.test.ts` verifica que los esquemas TypeBox validan casos válidos y rechazan payloads inválidos (incluyendo `photoViews` descartado por `additionalProperties: false`).
2. Toda la suite aislada de backend (`test-db`), frontend (`tsc -b`, Vitest, `audit-loading.mjs`) y Docker (`db`, `api`, `web`) pasan al 100 %.
