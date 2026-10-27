# Hito 43 · Valoración de contextos del RAG

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R149](../specs/030-madurez-asistencia-segura.md). La madurez del producto completo continúa abierta.

## Uso

En **Administración → Probar búsqueda → Desde informe**, abrir una consulta reciente o preparar una nueva. El resultado muestra la observación y recomendación de la versión consultada, incluso si después cambió el informe. Cada referencia permite elegir **Útil**, **No corresponde** o **Dudosa**; pulsar otra vez la opción seleccionada la deja sin revisar. Nota opcional y un solo **Guardar valoración** para el lote.

Los recuentos muestran las elecciones actuales y señalan Sin guardar cuando difieren del registro. Sin cambios, Guardar permanece deshabilitado. Los nombres de sección tienen tildes y los recuentos distinguen singular/plural. No se añade una ventana de confirmación.

**Opciones de prueba → Registrar como prueba de interfaz** conserva QA aparte. La vista de evaluación no hereda las etiquetas de QA; ambos propósitos mantienen su último registro. El modo no cambia mientras haya elecciones sin guardar, para evitar perderlas. Una valoración textual no aprueba el informe ni acredita criterio técnico experto.

## Persistencia y límites

Migración aditiva `240_rag_context_reviews.sql`: contexto/huella, revisión de valoración, propósito, operación idempotente, autor de sesión, fecha y etiquetas/notas. Posición, fuente, versión y huella del texto se resuelven en el servidor desde el paquete histórico. No se acepta texto, puntuación o procedencia enviados por el navegador. Eventos inmutables; cada corrección crea otra revisión.

La revisión esperada y el bloqueo del contexto serializan escritores. Una operación repetida exactamente no duplica filas; reutilizar su ID para otro contenido se rechaza. Contexto alterado, referencias ajenas/repetidas, etiquetas o tamaños inválidos y propiedades extra no se guardan. Los registros anteriores quedan intactos. Reabrir no solicita embeddings ni generación; valorar no cambia informes, corpus, fuentes habilitadas, vectores, propuestas o colores.

Los recuentos no son precisión/recall ni calibración del semáforo. Faltan valoraciones independientes revisadas, más casos y comparación de recuperación/proveedores. Las etiquetas de QA introducidas por Codex en este recorrido no se presentan como evaluación técnica.

## Comprobaciones

- Rojo: GET de valoraciones devolvía 404. Verde final **260/260** en `hpi_test` tmpfs nuevo/retirado. Tres pruebas nuevas abarcan autorización, pendiente inicial, CAS concurrente, reintento exacto, separación QA/evaluación, pertenencia/duplicados/límites, paquetes alterados e inmutabilidad. Contexto e informes iguales y cero llamadas de modelo en la prueba de API.
- API/tres entradas web compiladas en Docker. Migración y servicios activados sólo localmente, tras verificar que el respaldo restaurado previo `delivery-20261025-065450` coincidía con las 47 tablas/siete secuencias iniciales. API/worker `c229b5601246`, web final `91008277a4b6`.
- Recorrido nativo en consulta histórica de INF-000030 / OT 2325 / V14, camisa/recomendaciones. Una útil, una dudosa con nota de ensayo y una no correspondiente, **sólo propósito QA**. Recarga completa, nueva entrada a Administración y reapertura: tres selecciones y nota idénticas. Evaluación conserva cero etiquetas/tres sin revisar. Guardar sin cambios deshabilitado; deseleccionar/restablecer en móvil no creó otra fila.
- Escritorio y 391 px: contenido/viewport 376/376 en móvil, botones adaptables, recuentos y selección comprobados. Consola del recorrido final sin advertencias/errores. Viewport restablecido y sesiones/pestaña temporal cerradas. El intento de pulsar Guardar deshabilitado fue rechazado por el control del navegador; no fue error de la app ni escritura.
- Auditoría SELECT-only reproducible con `Get-Content harness/audit-rag-reviews.mjs -Raw | docker compose exec -T api node --input-type=module`: una fila/un contexto QA, cero evaluaciones, cero fallos de vínculo/huellas/procedencia.
- **47 tablas previas y siete secuencias idénticas**. Única tabla nueva con aquella fila QA; no hay informes/versiones/archivos/entregas, contextos/propuestas, aprendizaje, fuentes o vectores nuevos. No se generaron PDF/Word ni se cambió su compositor; no se hizo otro cotejo visual documental por este incremento.

Respaldo final `delivery-20261025-071110` restaurado en tmpfs: **48 tablas/siete secuencias idénticas**, SHA-256 del dump `eff4570b6e25ca5ad624667af9b68d83d701d2d98ff361c59079b95a7edbf191`. Sin ERROR/FATAL observados desde la activación y temporales retirados.

Evidencia privada en `.local/validation/r149-*`; corpus, fotografías, claves y respaldos fuera de Git. No se activó Jev/OpenAI ni se enviaron informes a servicios externos. Checkpoint registrado en `ESTADO.md`.

Continúan la revisión técnica independiente y las mediciones de recuperación, comparación/calibración real Jev/OpenAI, generación y uso de tokens, otras secciones y operación. El aviso conservador al salir después de editar y deshacer se resolvió posteriormente en [R150/Hito 44](HITO-44-cambios-reales-del-editor.md).
