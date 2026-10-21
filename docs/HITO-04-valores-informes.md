# Hito 04 · Valores de informes para análisis posterior

Pedido de Bryan del 21-10-2026, America/Lima: guardar automáticamente los valores de informes nuevos en PostgreSQL para poder aprender después qué se necesita. Contrato [R58](../specs/005-aprendizaje-informes.md). Rama `codex/flujo-informes-local`, PR #2.

## Qué se registra

| Tabla | Contenido |
| --- | --- |
| `local_hpi.report_learning_samples` | Una muestra por informe/versión: INF, OT, EV, cliente, fecha fuente, hash, estado reportado, cierre de edición y `values_json` |
| `local_hpi.report_learning_events` | Acción, versión y fecha; archivo ARC/formato/hash cuando corresponde |

`values_json` conserva la ficha completa y los campos adicionales: datos del cliente/equipo, componentes, hallazgos, observaciones, recomendaciones, medidas/unidades, repuestos, trabajos y conclusiones. No se normalizan diagnósticos ni se alteran cifras, condiciones, negaciones, ceros, vacíos o null. Las imágenes incrustadas se sustituyen por referencia a su campo en `saved_evaluation_versions` y SHA-256 del **data URL original**, conservando giro, dimensiones y demás metadatos. Ese hash identifica el texto del data URL; no se presenta como hash de los bytes decodificados de la imagen.

La fuente, las muestras y los eventos tienen protección de actualización/eliminación. Cada corrección produce otra versión. Las relaciones de archivo incluyen informe y versión, evitando asociar evidencia de otro documento.

## Cuándo ocurre

- Guardar una nueva versión, finalizar o reabrir: triggers PostgreSQL registran muestra/evento en la misma transacción.
- Guardar una versión cuyo estado pasa a `Emitida`: evento `emision_reportada`, conservando el estado literal; no acredita aprobación.
- Registrar Word/PDF: evento `archivo_generado` ligado a ARC y versión. Los formatos comparten una muestra; reintentar los mismos bytes no duplica archivo, muestra o evento.
- Reutilizar explícitamente un archivo previo a R58 también permite registrar su muestra/evento de forma idempotente, con fecha de captura actual y fecha fuente separadas. Leer/descargar un archivo ya registrado no inventa una emisión nueva.
- Descargar cambios sin guardar mantiene su recorrido actual y no registra una versión automática.

La migración no recorre ni importa todo el histórico. Finalizado sigue siendo cierre de edición; exportación y emisión reportada permanecen diferenciadas. No se modifica la pantalla ni se añade una quinta sección. Todas las muestras quedan `pendiente_revision` y `training_eligible = false`; la revisión y selección para un conjunto de entrenamiento son trabajo futuro. Las etiquetas de pruebas/copias se conservan. No se entrena ningún modelo, activa RAG/Gemini, corrigen maestros o transmiten datos.

## Consultar

API local de sólo lectura:

```text
GET /api/local/learning-samples?ot=2321&limit=25&offset=0
GET /api/local/learning-samples/{reportId}/{revision}
```

Listado de metadatos sin fotos ni valores completos; máximo cien filas por petición. El detalle contiene valores y eventos de esa versión. Fechas ISO con zona; visualización operativa en `America/Lima` (UTC-05:00).

```sql
-- Revisar procedencia, acción y fecha Perú.
SELECT s.ot, s.ev, s.revision, s.review_status, e.kind, f.code,
       e.created_at AT TIME ZONE 'America/Lima' AS registrado_peru
FROM local_hpi.report_learning_samples s
JOIN local_hpi.report_learning_events e USING (report_id, revision)
LEFT JOIN local_hpi.report_files f ON f.id = e.file_id
ORDER BY e.created_at DESC;

-- Consultar observaciones/recomendaciones literales.
SELECT s.ot, s.ev, s.revision, c.value->>'tipo' AS componente,
       c.value->>'comentario' AS observacion,
       c.value->>'recomendacion' AS recomendacion
FROM local_hpi.report_learning_samples s
CROSS JOIN LATERAL jsonb_array_elements(s.values_json->'componentesEvaluados') c(value);
```

Una muestra representa una versión, no un caso independiente para estadísticas. Antes de calcular frecuencias, seleccionar una versión por informe y revisar procedencia/calidad; no sumar cada corrección y cada formato como si fueran trabajos diferentes.

## Validación

- Red: consulta de muestra devolvió 404 antes del código. Green: **69 pruebas aprobadas, cero fallidas** en `hpi_test`; backend compilado en Docker.
- Casos: valores literales/adicionales, cero/null/vacío, fotos recuperables por referencia/hash, estados separados, duplicados, versiones anteriores, consulta acotada e inmutabilidad. Fallo de captura forzado revierte por completo guardado, cierre y archivo.
- HTTP real por Nginx/API: EV-2324 V1 / INF-000001, OT 2321. Un registro de valores y dos eventos, ligados a los Word/PDF ARC-000001/ARC-000003. Tercer registro del mismo Word reutilizó ARC-000001 sin duplicar muestra/evento. El modelo literal `CAT D8Tel in`, observaciones, recomendaciones, medidas, repuestos, trabajos y conclusiones se conservaron.
- Comparación íntegra antes/después del informe y sus archivos: contenido/versión/estado/hash sin cambios. La prueba reutilizó los bytes archivados y nombres simples; no regeneró ni reescribió el Word/PDF.
- La captura del informe real queda pendiente de revisión, no aprobada para entrenamiento. Las pruebas sintéticas permanecen sólo en `hpi_test`.
- Respaldo previo restaurado antes de migrar; respaldo final incluye huellas de muestras/eventos, fuentes/versiones y archivos. Datos y evidencias permanecen privados fuera de Git.

Evidencia privada en `.local/validation/`: `aprendizaje-red.txt`, `aprendizaje-green.txt`, `aprendizaje-build.txt`, `aprendizaje-http-real.json`, `aprendizaje-conservacion.json`, `aprendizaje-backup-previo.txt` y `aprendizaje-backup-final.txt`. Este hito registra datos para análisis posterior; no incorpora aprobación técnica ni integración ERP.
