# Hito 42 · Deshacer texto y semáforo

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R148](../specs/030-madurez-asistencia-segura.md). El objetivo completo de madurez continúa activo.

## Resultado

Al aplicar un texto similar o una selección de referencias, las decisiones automáticas dependientes pasan a pendientes, como antes. **Deshacer** recupera ahora el texto, su procedencia y las decisiones previas de pieza/puntos cuando la entrada todavía coincide con aquella aplicación. No consulta al clasificador ni al proveedor generativo.

El editor conserva hasta diez operaciones por bloque montado. Su registro es temporal y opaco: texto/procedencia y decisiones, sin fotografías, cotas ni copia completa del informe. No se añade al JSON persistido ni a paquetes del proveedor. El estado histórico con ejecución global se materializa en fuentes explícitas; conserva su ejecución y decisiones, sin recalcularlas.

Cambiar una observación, recomendación, decisión manual, ejecución, estructura, fuente, revisión o estado impide recuperar las decisiones antiguas. Las fotos, cotas y cabeceras posteriores se conservan. La comprobación se repite sobre el estado más reciente dentro de la actualización React. Las ediciones normales siguen invalidando clasificaciones. Tras recargar o cuando la operación ya no coincide, **Deshacer texto** conserva su comportamiento anterior si el texto completo aún coincide; no recupera colores de una entrada distinta. No se añade una confirmación.

## Validación

- Rojo reproducido: Deshacer devolvía el texto pero conservaba `stale` en la pieza. Cinco pruebas nuevas cubren restauración completa, manuales/varios niveles, ausencia de clasificación y procedencia, legado, dos aplicaciones consecutivas, propuesta y referencia, cambios concurrentes rechazados, token deserializado inválido y conservación de fotos/cotas/cabecera.
- **257/257 pruebas** sobre `hpi_test` en tmpfs nuevo, retirado al terminar. API y tres entradas web compiladas con Docker. Sólo se actualizó la web local; API/worker/base de trabajo continuaron ejecutándose.
- Recorrido nativo con INF-000030 / OT 2325 / V14: referencia individual y propuesta literal de dos párrafos. Cada aplicación produjo dos pendientes; Deshacer recuperó la recomendación completa y `Clasificar texto`, sin pendientes derivados. Editar la recomendación después ocultó la restauración completa mientras el texto difería. Repetido en 391 px: contenido/viewport 376/376, sin desborde; consola del recorrido sin advertencias ni errores.
- Copia descargada por la UI después de Deshacer comparada con la versión del servidor: `componentesEvaluados` y `assemblyView` idénticos, incluidas decisiones/procedencia/fotos. Los únicos campos adicionales distintos son metadatos de identificación/revisión del editor, fuera del contenido guardado. Se recuperó V14 desde la UI para dejar limpio el borrador; copias previas conservadas en el navegador, sin guardar otra versión.
- Conservación PostgreSQL: **45 de 47 tablas y siete secuencias idénticas**. Sólo `rag_contexts` 56→58 y `rag_proposals` 5→6 por las consultas/propuesta explícitas del ensayo; sesiones de QA cerradas. Informes, revisiones, archivos, fotos, puntos, colores, recetas, aprendizaje, corpus y entregas sin cambios. V14 conserva SHA-256 `b0d0e4411691d7cb225ee7d303fdddf51c74871c59dc9d89d8c262f8160b1aea`.

Respaldo final `delivery-20261025-065450` restaurado en tmpfs: 47 tablas y siete secuencias idénticas, SHA-256 del dump `fab8f9685a6c34d2558e1dda26911d47ee121c87df92bb6dbc1ed849928e1675`. Web activa `3f60acafcccf`; API/worker anteriores conservados. Sin ERROR/FATAL observados desde la activación; bases temporales retiradas y sesión/pestaña QA cerradas.

Evidencia privada: `.local/validation/r148-*`. No se modificó el compositor ni se generaron PDF/Word o entregas nuevas; esta prueba no es un cotejo visual nuevo de documentos. No se configuró ni llamó a Jev/OpenAI. El semáforo recuperado sigue siendo una propuesta, sin aprobación técnica implícita. El indicador conservador de cambios del editor continúa mostrando el aviso de salida después de editar y deshacer; la comparación de contenido para limpiar ese indicador se resolvió posteriormente en [R150/Hito 44](HITO-44-cambios-reales-del-editor.md).

Siguiente: facilitar juicios de pertinencia de los contextos para medir recuperación con informes independientes y revisión humana. Continúan comparación real/calibración de proveedores, generación y uso real de tokens, otras secciones, cotejo y operación del producto completo.
