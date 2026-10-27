# Hito 28 · Semáforo al editar y procedencia por pieza

25-10-2026, 00:02, America/Lima (UTC−05:00). Rama `codex/flujo-informes-local`. R132 del [SDD de madurez](../specs/030-madurez-asistencia-segura.md). Implementación y validación local con Docker; sin despliegue externo ni cierre del objetivo completo.

## Resultado

Editar una observación/recomendación ya no obliga a abrir el 3D ni a ejecutar el modelo antes de guardar. Sólo las propuestas automáticas afectadas pasan a Pendiente de actualizar y pierden su color; las piezas no afectadas y las decisiones manuales se conservan. El estado pendiente se puede guardar y reabrir. **Actualizar semáforo** está en Componentes evaluados y en el visor, con la misma operación compartida.

**Estado manual → Usar propuesta automática** permite volver expresamente a una propuesta. Clasificar no reemplaza decisiones manuales por defecto. La aplicación usa el estado vigente de React y comprueba texto, cierre y decisión manual esperada; una respuesta atrasada no pisa un cambio posterior. Cerrar el control impide aplicar su resultado. Estas acciones no guardan ni aprueban automáticamente.

La revisión comprueba la entrada de la pieza/punto y su componente padre, sin invalidarse por una edición ajena. El punto pendiente con estado propio ya no hereda el color de su pieza. Flechas/lista/evidencia comparten esa regla. Cambiar fotos, cotas o posición no invalida una decisión sólo textual. Copias/duplicados desvinculan propuestas de la identidad anterior; históricos no se reescriben.

Se simplificó el bloque de consolidación y se retiró la frase que llamaba aprobadas a recomendaciones sin una aprobación técnica. Conserva su acción manual, ahora con menos texto y paleta HPI.

## Persistencia y compatibilidad

Origen por objetivo: `workAssessmentSource` manual o clasificación con `runId` y estado current/stale; `workAssessmentIndependent` diferencia estado propio vacío de herencia. El cliente recibe sólo el indicador funcional, sin IDs internos de ejecución ni procedencia de clasificación.

Migración `190_work_classification_targets.sql`: tabla inmutable `work_classification_target_links`, por informe/revisión/tipo/objetivo, con ejecución, estado, niveles y hashes de entrada original/actual. Verifica pertenencia, parentesco, texto y niveles exactos; stale exige ausencia de color e independencia. Un fallo revierte todo el guardado y sus vínculos. Permite conservar ejecuciones distintas en piezas no modificadas; las decisiones manuales no se atribuyen al modelo.

Los informes con `workClassificationRunId` global anterior siguen validando el contrato estricto. Al editarlos, el frontend materializa las asociaciones por objetivo. No hay backfill de versiones ni de entregas existentes. Current indica correspondencia con el texto de esa ejecución; no certifica usar los últimos criterios ni aprobación técnica.

## Evidencia

TDD rojo de dos comportamientos: color antiguo conservado al editar y procedencia por objetivo aceptada sin comprobar texto. Prueba adicional roja de respuesta atrasada sobre una decisión manual posterior. Final: **186 pruebas aprobadas, cero fallos**, en PostgreSQL efímero nuevo `test-db/hpi_test`. Incluye históricos, dependencias de puntos, manual/automático, copia, metadatos inválidos, referencia ajena, niveles falsos, rollback/inmutabilidad, mezcla de ejecuciones y proyección privada.

API y tres entradas web compiladas/activadas en Docker. API/rag-worker usan la misma imagen `sha256:efe882dfbb74df3e7dbbc5fb98b72b7b159dc516b137d9297896942d36b9ec26`.

Copia real **INF-000030 / OT 2325**, desde V4:

1. Se cambió sólo a mayúsculas la observación del vástago, sin inventar un hallazgo. Vástago/punto 2 quedaron pendientes; los demás niveles permanecieron. Guardar V5 y abrir desde Guardados conservó los dos pendientes. WebGL mostró pieza/punto neutros y su foto propia.
2. Se marcó la tapa con su mismo nivel amarillo como decisión manual y se guardó V6. Se restauró el texto del vástago y se actualizó desde captura, sin abrir 3D para clasificar. V7 conserva la tapa manual y recupera las propuestas del vástago/punto con la ejecución original reutilizada.
3. Desde Estado manual se pulsó Usar propuesta automática y se guardó V8. PostgreSQL verifica seis asociaciones actuales y los textos, fotos, llegada, repuestos, trabajos, conclusiones, posiciones, vínculos y recetas originales. V4–V8 permanecen; una clasificación/guardado idéntico posterior mantiene V8.
4. En 391 px, entrada nueva con sidebar/preview plegados por defecto: acción visible dentro del viewport, anchos de 120/304 px sin desbordamiento propio y documento de 376 px. La prueba no certifica todas las pantallas móviles.

Evidencia privada: `.local/validation/classification-edit-red.log`, `classification-edit-race-red.log`, `classification-edit-final-green.log`, builds/activación con el mismo prefijo, `classification-edit-real-proof.json`, `classification-edit-final-proof.json`, `classification-edit-mobile-proof.json`, capturas `classification-edit-pending-3d.png`, `classification-edit-manual-editor.png`, `classification-edit-final-editor.png` y `classification-edit-mobile.png`. No se repitió un cotejo completo PDF/Word ni se creó una entrega nueva al cliente en este incremento; la proyección pendiente se comprobó en pruebas/API.

## Conservación y recuperación

Previo `delivery-20261024-234826`: restaurado, **41 tablas/7 secuencias idénticas** a su origen. Final `delivery-20261025-000030`: restaurado, **42/7 idénticas**; SHA-256 del dump `9c9eb2a01beb0488fd55e3735d2f283d69c4e553dabbd598086f5d192caa1f04`.

Entre ambos orígenes: **37 tablas previas sin cambios**. Sólo cambian guardados/versiones y muestras/eventos de aprendizaje por la copia QA; única tabla nueva de vínculos por objetivo. Ejecuciones/configuraciones, fuentes, corpus, imágenes y entregas conservadas. Sesión de trabajador cerrada y herramientas efímeras retiradas; volumen de trabajo preservado.

## Hallazgo abierto y siguiente paso

La consola registra **QuotaExceededError** al escribir todos los informes/fotos en localStorage. No se modificó ese mecanismo en R132. Los guardados PostgreSQL aquí cotejados son correctos, pero la copia de cambios sin guardar en el navegador no está garantizada; no se declara consola limpia ni recuperación local completa. Evidencia privada `classification-edit-console-errors.json`, causa visible en `frontend/src/utils/storage.ts`.

R133 documenta como prioridad migrar los borradores con fotos a almacenamiento asíncrono adecuado, conservar la copia anterior y mostrar fallos reales. Después siguen identificación EV, adaptadores comparables, generación tipada/evaluada, seguridad, análisis y 3D del objetivo completo. Jev/OpenAI no se han ejecutado; no hay transferencia de corpus, entrenamiento ni validación industrial nueva.
