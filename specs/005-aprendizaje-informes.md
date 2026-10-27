# R58 · Valores de informes para análisis posterior

Pedido de Bryan del 21-10-2026, America/Lima: registrar automáticamente los valores de nuevos informes en PostgreSQL para aprender después qué se necesita. Esta extensión conserva el recorrido de cuatro secciones y el archivo Word/PDF actual.

## Captura

Cada nueva versión guardada crea una muestra única `(report_id, revision)` en `local_hpi.report_learning_samples`, con código INF, OT/EV, nombre del cliente literal, estado reportado, cierre de edición, fecha fuente, SHA-256 de la versión y copia JSONB de los valores. Conservar campos actuales y adicionales, textos literales, negaciones, unidades, ceros, vacíos y null sin reinterpretar diagnósticos. Los valores conservan su estructura para comparar cabeceras, equipos, componentes, observaciones, recomendaciones, lecturas, repuestos, trabajos y conclusiones.

Las fotos mantienen metadatos y referencia al campo exacto de `saved_evaluation_versions`; reemplazar sólo imágenes incrustadas por referencia/ruta JSON y SHA-256 del data URL original. No duplicar base64 en la muestra. La versión fuente conserva los bytes. No es una clasificación automática de defectos.

`local_hpi.report_learning_events` distingue guardado, finalizado, reapertura, emisión reportada por `estado = Emitida` y archivo generado. Generar Word/PDF registrado crea evento ligado al archivo ARC y a su versión; varios formatos o reintentos no multiplican la muestra. Un archivo de una versión anterior toma los valores de esa versión. Descargar un borrador sin guardar no registra muestra ni emisión.

Finalizado es cierre de edición. Un Word/PDF generado es exportación. `emision_reportada` registra el estado literal de la versión guardada, sin certificar aprobación técnica ni activar el flujo de emisión heredado. No añadir botones o confirmaciones en este frente.

## Integridad y revisión

Captura dentro de la misma transacción PostgreSQL mediante triggers: si falla, se revierte también el guardado/transición/archivo. Reintentos idempotentes no duplican filas. Conflictos y operaciones rechazadas no producen registros. Muestras/eventos son inmutables; las correcciones crean otra versión. No copiar automáticamente el histórico anterior a esta función. Archivar un documento de una versión existente sí captura esa versión por la nueva acción explícita.

Todas las muestras nacen `pendiente_revision` y `training_eligible = false`. El dato ingresado por un usuario no se convierte por sí solo en verdad de entrenamiento; copias y pruebas conservan sus etiquetas. No entrenar ni activar modelos/RAG/Gemini, poblar automáticamente maestros o transmitir datos a terceros.

Consulta local de muestras: listado paginado de metadatos con filtro OT y detalle por informe/versión con valores y eventos/archivos. No devolver imágenes base64. Conservar zona de visualización Perú y marcas temporales con zona. Incluir tablas y bytes fuente en la verificación de respaldo/restauración.

## Aceptación

- Prueba que falla antes del código: guardar una versión y consultar su muestra/evento.
- Una muestra por versión; idempotencia al guardar/finalizar/exportar; eventos por archivo; distinción entre exportación, cierre y estado reportado.
- Valores literales, campos adicionales, cero/null/vacío, foto con referencia/hash sin base64 y fuente recuperable.
- Edición/reapertura no cambia muestras anteriores; archivo viejo usa su versión y conserva nombre sencillo.
- Rechazo CAS y fallo forzado de captura revierten cambios, versión y archivo sin filas parciales.
- Consulta acotada, metadatos sin payload ni fotos, detalle ligado a la versión y origen; muestras/eventos no actualizables ni eliminables.
- Migración sin backfill ni cambios en informes/archivos existentes; respaldo independiente restaurado. Datos y evidencia permanecen fuera de Git.
