# Integración de main · análisis y ensayo aislado

Fecha: 21-10-2026, America/Lima (UTC−05:00).

## Resultado

La integración es posible con resolución manual y pruebas. El merge directo presenta **13 archivos con conflictos**. No se aplicó a la rama de trabajo ni se modificaron los contenedores, la base o las fotos.

| Referencia verificada | Commit |
| --- | --- |
| Nuestra rama `codex/flujo-informes-local` | `37b8a19e22eebefdc7e73ae10fc03af14a7d3c37` |
| `origin/main`, después de fetch | `cc9cc05` |
| Base común | `f90e4986b19a2821b2e4014b5799eb00c8d4316d` |
| Respaldo local `respaldo/hito01-antes-main-2026-10-21` | Mismo commit que nuestra rama |

La base común completa y los hashes completos están en `.local/validation/merge-main-2026-10-21.json`; usar esos valores para repetir el ensayo. El respaldo es una referencia Git local: no incluye el volumen PostgreSQL ni los archivos privados.

## Qué cambió en main

Desde la base común hay 11 commits entrantes, incluidos commits de merge, y 37 rutas modificadas. Los PR #3 a #7 incorporaron:

- Generación Word en el navegador mediante PizZip y una plantilla oficial, con retirada del generador Python y su ruta de descarga.
- Ventanas para crear y clonar evaluaciones y avisar de cambios sin sincronizar.
- Historial en una ventana, retirada de `HistoryView.tsx` y cambios en listas, tablero, formulario y validaciones.
- Indicador de pasos que incluye documentos y emisión como quinto paso.
- Reducción de la barra lateral a Resumen/Evaluaciones y eliminación de varios textos de demostración.

## Ensayo realizado

Se creó un worktree temporal en `.local/merge-main-2026-10-21` desde nuestro commit, en HEAD separado. Allí se ejecutó `git merge --no-commit --no-ff origin/main`. Git informó los conflictos de la sección siguiente. Se guardó evidencia, se abortó el merge y se retiró el worktree temporal. Se comprobó después que HEAD y el respaldo seguían en `37b8a19`.

No se compiló ni se ejecutó una suite sobre el candidato: permanecía con conflictos. Las 61 pruebas del hito anterior no acreditan compatibilidad con main actualizado. El PR #2 sigue abierto en borrador y GitHub informó `CONFLICTING` en la consulta de este análisis.

Evidencias privadas: `.local/validation/merge-main-2026-10-21.json` y `.local/validation/merge-main-2026-10-21-conflicts.patch`. El resto del análisis se puede revisar mediante este MD sin esos archivos.

## Conflictos detectados

1. `.gitignore`
2. `frontend/package.json`
3. `frontend/package-lock.json`
4. `frontend/src/App.tsx`
5. `frontend/src/components/DashboardView.tsx`
6. `frontend/src/components/EvaluationFormView.tsx`
7. `frontend/src/components/PhotoHubManager.tsx`
8. `frontend/src/components/ReviewApprovalView.tsx`
9. `frontend/src/components/Sidebar.tsx`
10. `frontend/src/components/Topbar.tsx`
11. `frontend/src/styles.css`
12. `frontend/src/types/hpi.ts`
13. `frontend/src/utils/hpiRules.ts`

Las otras 24 rutas entran sin conflicto textual, pero requieren revisar sus dependencias. Por ejemplo, main elimina `HistoryView.tsx`, que nuestra app aún importa. Resolver los marcadores por sí solo no garantiza que compile o conserve comportamiento.

## Qué conviene integrar

| Cambio entrante | Propuesta | Condición para conservar nuestro trabajo |
| --- | --- | --- |
| Textos de marca y retirada de etiquetas de demo | Integrar primero | Conservar los controles de ocultar barra/preview y los accesos a Informes guardados e Historial. No reintroducir el aviso de conexión retirado por pedido del usuario. |
| Tipos y dependencias para Word | Unir de forma explícita | Conservar `pdf-lib`, `build:local`, campos de fotos, cotización y cierre/versiones. Regenerar lock desde el manifiesto combinado. |
| Generador Word en navegador | Adaptar como exportación adicional | `docxClientGenerator.ts` usa `rawFotos.slice(0, 6)`: corregir pérdida de fotos. Incorporar orientación, paginación, componentes y textos completos; cotejar Word renderizado con preview/PDF antes de conectarlo. |
| Crear/clonar evaluaciones | Aprovechar las ventanas | Mantener selector OT PostgreSQL, correlativo nuevo, fechas de Perú y separación entre copiar un informe y crear un cilindro nuevo sin evidencias previas. La clonación de main utiliza fecha UTC y aún no contempla nuestros campos locales. |
| Aviso de cambios sin sincronizar | Adaptar a nuestro guardado | Basarlo en guardado confirmado/versiones PostgreSQL; no sustituirlo por `saveDraftApi` heredado ni añadir confirmaciones a cada Siguiente. Un fallo no puede marcar como sincronizado. |
| Historial flotante | Aprovechar presentación | Cargar versiones PostgreSQL y respetar Finalizado/Volver a editar. No eliminar el acceso actual hasta que la alternativa funcione. |
| Pasos/documentos/aprobación | Adaptación posterior | Mantener cuatro secciones y Ver reporte completo. Aprobación técnica independiente del bloqueo de edición, con R19, persistencia y confirmación. No incorporar el quinto paso de emisión al formulario actual. |
| Cambios de estilos y reglas del formulario | Seleccionar por comportamiento | Mantener calendario, diccionario, medidas, comentarios legibles, ocho fotos por hoja, textos frecuentes y el PDF actual. Revisar cada regla, sin sustituir todo por una de las dos versiones. |

## Orden recomendado para la integración

1. Crear una rama candidata desde nuestro hito y repetir el merge allí. Mantener la app local en su rama actual durante el ensayo.
2. Unir manifiesto/lock, tipos y dependencias; resolver importaciones afectadas por archivos eliminados. Preservar PostgreSQL y los contratos de cierre de edición.
3. Integrar limpieza de marca y ventanas útiles, con navegación y guardado adaptados. Mantener íntegros editor, preview y PDF actuales mientras se verifica cada bloque.
4. Adaptar Word como función adicional; no sustituir el motor actual hasta demostrar que conserva fotos, orientación, texto y páginas.
5. Compilar ambas entradas frontend y backend. Repetir suite aislada en `hpi_test` y pruebas UI de OT, calendario, fotos 2/8/9/24, preview, guardado/recarga, copia y cierre/reapertura. No usar la base de trabajo como base desechable.
6. Revisar el resultado antes de llevarlo a `codex/flujo-informes-local` y actualizar el PR #2. La rama candidata no debe sustituir la app activa durante este proceso.

Este documento es el resultado del análisis solicitado; las integraciones propuestas aún no están implementadas ni validadas. No se publicó un merge ni se modificó main.
