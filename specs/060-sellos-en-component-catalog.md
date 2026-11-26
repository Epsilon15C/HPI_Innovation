# 060 · Unificación del catálogo de sellos dentro de `local_hpi.component_catalog` y búsqueda manual en taller

## Motivación

El Excel `DB SELLOS CILINDROS HIDRAULICOS.xlsx` ahora incluye las columnas `COMPONENTE` y `APLICACION` junto con `MARCA`, `MODELO` y `P/N CILINDRO`, coincidiendo 1 a 1 con los 5 campos de `local_hpi.component_catalog`. Unificar el kit y despiece de sellos en una columna `seals jsonb` de `component_catalog` elimina la tabla separada `local_hpi.seal_kits`, mantiene una única fuente de verdad en **Maestros → Componentes** (3 pestañas y 12 tablas totales) y alimenta a la vez el autocompletado de Datos generales y la referencia interna de sellos en taller.

## Decisiones aprobadas

1. **Columna separada `seals jsonb`** en `local_hpi.component_catalog` (`{ kitPn: string, items: Array<{ descripcion, partNumber, dimensions, quantity }> }`), manteniendo `data` exclusivamente con los 5 campos del componente (`descripcion`, `marca`, `modelo`, `parte`, `aplicacion`).
2. **Retiro de `local_hpi.seal_kits`**: eliminada la tabla, `backend/src/local/seal-kits.ts`, `shared/seal-catalog.ts`, `SealKitEditorDialog.tsx` y la pestaña separada `Sellos`.
3. **Maestros → Componentes**: agrega botón **Importar Excel (.xlsx)** en la barra de herramientas y sección editable de **Kit de sellos y despiece** dentro de `ComponentCatalogEditorDialog`.
4. **Búsqueda 100 % manual en el panel interno de sellos (Tab 4)**: `SealKitReferencePanel` ya no consulta automáticamente con `current.parte`; el evaluador busca manualmente en el cuadro de búsqueda cuando llega a la pestaña de repuestos y agrega/actualiza `Kit de sellos` al punto 7 con un clic. El despiece de sellos nunca se copia al informe Word ni al portal cliente.

## Criterios de aceptación (TDD)
1. `backend/tests/component-seals.test.ts` verifica `component_catalog.seals`, `POST /api/local/component-catalog/import` idempotente y ausencia de `local_hpi.seal_kits`.
2. `SealKitReferencePanel.test.tsx` verifica que no muestra resultados automáticos al abrir sin búsqueda manual, que busca al escribir y que agrega/actualiza `Kit de sellos` en el punto 7 sin duplicar.
3. Importación real de los 73 componentes y 439 sellos desde `DB SELLOS CILINDROS HIDRAULICOS.xlsx` a `local_hpi.component_catalog`, más build Docker (`api`, `web`) y suite completa en `test-db`.
