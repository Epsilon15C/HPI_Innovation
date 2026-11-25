# 053 · Retiro del subsistema de realce fotográfico y casos de inspección

## Motivación

En taller el técnico evalúa el componente físicamente; las fotografías cumplen la función de **evidencia visual clara** para el informe y el portal del cliente. El subsistema de realce de píxeles (`PhotoInspection`, Web Workers de filtros/sugerencias y pool `/api/local/inspection-cases`) añadía complejidad innecesaria sin aportar valor operativo.

## Alcance retirado

- **Frontend**: `PhotoInspection.tsx`, `DeferredPhotoInspection.tsx`, `photo-inspection.css`, `services/photoSuggestions.ts`, `workers/photo-inspection.worker.ts`, `workers/photo-suggestions.worker.ts` y la acción «Ver detalle / realce» en `PhotoPresentation.tsx`.
- **Backend**: `inspection-cases.ts` y su registro en `app.ts` (`/api/local/inspection-cases/*` pasa a no existir / responder `404` a trabajadores), más el retiro completo de `photoViews`/`photoRecipeSchema` en `assembly-view.ts` y `client-projection.ts`.
- **Shared**: `photo-inspection.ts`, `photo-suggestions.ts`, `localized-photo.ts`, más `PhotoRecipe`/`photoViews` en `cylinder-viewer.ts`.
- **Pruebas obsoletas**: `inspection-cases.test.ts`, `photo-inspection.test.ts`, `photo-suggestions.test.ts`, `localized-photo.test.ts`, `point-photo-views.test.ts`.

## Capacidades conservadas

- Ampliación de fotografías en taller (100 %–300 %), giro de 90° y acomodo de orientación en `PhotoPresentation.tsx`.
- Visor interactivo con zoom/pan del portal cliente (`ClientPhotoDetail.tsx`).
- Almacenamiento deduplicado en `local_hpi.media_assets`, galería masiva (`BatchPhotoUploadModal`) y exportación Word/PDF.

## Criterios de aceptación (TDD)
1. `PhotoPresentation` conserva ampliación, giro y orientación, y ya no muestra el botón «Ver detalle / realce».
2. Las rutas `/api/local/inspection-cases/*` no están registradas (responden `404` a sesión autenticada y `401` sin sesión).
3. Compilación frontend/backend, `audit-loading.mjs --build --check`, Vitest y suite aislada `test-db` pasan al 100 %.
