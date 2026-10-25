# R124–R125 · Piezas agrupadas y clasificación semántica replicable

Pedido de Bryan del 24-10-2026, America/Lima. La pieza aparece una sola vez y sus puntos debajo, sin repetir el nombre completo en una lista general y otra de puntos. Seleccionar una pieza abre sus puntos; seleccionar un punto muestra su evidencia y mantiene la jerarquía. Nombres repetidos como Vástago · Vástago se simplifican sólo al mostrarlos. Conservar nombres distintos, IDs, datos, colores, filtros y entregas.

## R125 · Texto semántico primero

La clasificación actual debe proceder de observaciones/recomendaciones mediante embeddings locales, no de colores escritos para una OT ni de listas de palabras en React. Esta precisión sustituye la asignación exclusivamente manual de R122/R123. Mantener la corrección manual y distinguir propuesta semántica de aprobación técnica.

Entrada por informe: ID, componentes con ID/observación/recomendación y puntos con ID/componente/observación. Sin fotos/base64 ni llamadas externas en esta fase. Motor semantic-local-v1: comparar semánticamente cada cláusula de recomendación (observación cuando falta recomendación) con ejemplos configurados en PostgreSQL. Múltiples cláusulas pueden producir amarillo + rojo. Buen estado es exclusivo. Datos vacíos, baja similitud o margen insuficiente quedan Sin clasificar. La similitud no se presenta como probabilidad ni como tolerancia.

PostgreSQL conserva configuración versionada con ejemplos, criterios, umbrales y procedencia; ejecuciones con entrada/hash, motor/versión/perfil de embeddings, resultados por objetivo y evidencia de comparación; y vínculo al informe/revisión cuando se guarda. Los ejemplos iniciales son criterios propuestos pendientes de revisión, no etiquetas industriales validadas ni aprendizaje automático. No deducirlos de la OT ni simular aprobación humana. No sobrescribir configuración, ejecuciones o revisiones históricas.

Clasificar texto es una acción breve del trabajador disponible también para informes nuevos. Calcula y aplica niveles al borrador; Guardar conserva la revisión y su vínculo con la ejecución. Controlar respuestas obsoletas: si cambia el texto durante la llamada, no aplicar el resultado. Al guardar un resultado con textos distintos, rechazar como obsoleto y permitir volver a clasificar; una corrección manual retira el vínculo automático del borrador. Sin motor disponible, conservar borrador/colores y mostrar error reintentable; no inventar una clasificación. Cliente y entregas permanecen de sólo lectura e inmutables.

Ninguna regla de asignación depende de IDs de informes, clientes u OT. Las citas de ejemplos sí conservan ID/hash del documento, página y texto literal para auditoría; esos campos no entran al embedding ni deciden niveles. Añadir un nuevo ejemplo/configuración en PostgreSQL debe afectar nuevas ejecuciones sin cambiar TypeScript. Mantener la misma salida para un adaptador posterior de visión, LLM o multimodal. «jev» queda pendiente de identificar; no asumir que sea JEPA ni activar un modelo con ese nombre.

## Integración futura verificada

OpenAI Responses API admite texto e imágenes como entrada. Structured Outputs permite devolver JSON conforme a un esquema; esto permite proponer niveles, evidencias y zonas usando un único adaptador multimodal. No garantiza precisión de diagnóstico. Consultado el 24-10-2026: [Images and vision](https://developers.openai.com/api/docs/guides/images-vision), [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs). Futuro no implementado, sin claves, envío de documentos ni consumo de API externa en este incremento.

## Aceptación

TDD: endpoint inicialmente ausente; clasificación con embeddings inyectados, DB/configuración editable/versionada, varios niveles, negación/ambiguos como pendiente cuando no separan clases, ausencia de texto, rechazo de entrada inválida, cache/idempotencia, perfil cambiado, error del modelo, guardar/enlazar y rechazar texto obsoleto. Repetir con ID de informe nuevo y ejemplos cambiados, sin lógica por OT. Validar también embeddings reales y textos de informe real; registrar resultados y límites sin tratarlos como diagnóstico. UI trabajador/cliente, jerarquía, teclado y 391 px. Respaldar/restaurar antes y después de migrar; conservar archivos y entregas anteriores.

Precisión de UX: un clic en la fila de pieza la selecciona/enfoca y filtra los puntos de esa pieza. Mostrar todas recupera el conjunto. Conservar selección múltiple explícita por casillas. Eliminar Sólo esta pieza como paso redundante y la lista global de puntos de otras piezas; sin rótulo General adicional.

R126, prueba con otros informes del 24-10-2026: al crear/eliminar puntos o cambiar piezas visibles, filtrar de inmediato los anclajes anteriores contra las referencias y piezas actuales antes de componer etiquetas. Un fotograma con datos previos no debe acceder a una referencia retirada ni cerrar WebGL. Mantener fotos/textos sin cambios; probar sustitución general → punto, creación, ocultar y consulta del cliente.

## R127 · Ampliación documental reproducible

Importar ejemplos mediante una herramienta Docker local, sin publicar el corpus. Exigir versión activa esperada, conservar sin cambios los ejemplos anteriores y los umbrales/motor, y comprobar cada ejemplo añadido contra source_pages de PostgreSQL: documento, SHA-256, página y cita literal (se permite normalizar espacios). La etiqueta es una propuesta pendiente de revisión técnica. Rechazar citas inexistentes, etiquetas inválidas o versiones obsoletas sin cambiar la configuración activa. Insertar/activar una nueva versión en una transacción; conservar todas las versiones anteriores.

Para esta comparación excluir los documentos originales de las OT 2323 y 2328 de la selección de ejemplos. La exclusión pertenece al manifiesto de evaluación, nunca a las reglas de clasificación. Las frases comunes entre documentos pueden repetirse: medir cobertura y conservación, no presentar exactitud ni generalización industrial. Repetir ambas OT con el mismo modelo y umbrales; guardar ejecución y vínculo por revisión, entregar y reabrir desde el panel cliente. Conservar textos, fotos, posiciones y recetas.

R128, 24-10-2026: probar documentos adicionales que no aportaron ejemplos a la configuración activa. Fijar casos antes de inferir y conservar modelo/umbrales/configuración. Citas comunes entre documentos no constituyen independencia de frases. Revisar cláusulas con bajo margen y contradicciones entre secciones; no convertir una similitud alta en validación de coherencia ni modificar la fuente para resolver discrepancias. Registrar hallazgos de revisión como metadatos privados de la copia de comprobación. Guardar resultados en PostgreSQL y reabrir entregas en el panel de cada cliente correcto, con fotos/puntos propios y recarga. Conservar abstenciones y distinguir cobertura, persistencia y precisión técnica.
