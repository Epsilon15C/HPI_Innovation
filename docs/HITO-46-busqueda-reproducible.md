# Hito 46 · Búsqueda reproducible desde sus candidatos

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R152](../specs/030-madurez-asistencia-segura.md). El objetivo completo sigue activo.

## Resultado

Las nuevas búsquedas de sección conservan los candidatos elegibles con sus vectores y procedencia, antes de aplicar umbral, ranking, límite y guarda. La consulta inicial y su repetición ordenan esa misma captura. Una lectura SQL coherente aplica las fuentes válidas/habilitadas, versión/modelo, sección/pieza y exclusión del documento/copia de origen. Sólo se conservan los metadatos necesarios: no hay fotografías, cabeceras de clientes, notas de selección ni campos arbitrarios de la referencia; de ésta se permiten páginas y archivo.

La migración `260_rag_retrieval_indexes.sql` añade una tabla inmutable por SHA-256. Una captura idéntica reutiliza el índice; índice/contexto se guardan en una transacción. El recibo registra vector de consulta, texto/consulta léxica, filtros, umbral/límites, política de ranking/guarda y huella de candidatos. El índice conserva perfil y versiones de PostgreSQL/pgvector, configuración regional y diccionarios españoles. Límite explícito: 2.000 candidatos/16 MiB; se rechaza el exceso.

**Administración → Probar búsqueda → Desde informe** incorpora **Verificar búsqueda** y **Descargar búsqueda**. También aparecen desde los casos nuevos de **Conjuntos**, identificados con **Con índice**. El administrador repite contra la captura sin consultar fuentes actuales, llamar a embeddings/LLM ni crear otro contexto. Se comprueban índice/recibo/alcance/perfil, candidatos, guardas y paquete/descartes/presupuesto final. Alteración, motor o política incompatible: 409. Una consulta heredada muestra que no conserva índice; no se le asigna uno supuesto.

La descarga JSON privada contiene lo necesario para repetir esa búsqueda. Usa nombre/bytes/huella estables y `no-store`; la interfaz verifica la huella antes de descargar. El marcador de la lista se calcula sólo en la proyección de consulta: no cambia los manifiestos guardados. La captura elegible no representa todo el corpus ni acredita la calidad técnica de las referencias.

## Validación

- Rojo 404 de repetición ausente y rojo de vínculo en el conjunto. **284/284 pruebas** en `hpi_test` tmpfs nuevo/retirado. Ranking cotejado con búsqueda directa, desempate UUID, fuente propia fuera, duplicación evitada, límites, permisos, legado, índice/recibo/paquete/motor/política alterados y exportaciones estables. Cambiar/deshabilitar/añadir fuentes en la base de prueba conserva la repetición; contador de salud/embeddings sin llamadas al verificar/descargar. Fallo inducido al guardar contexto revierte también el índice nuevo. Metadatos privados de fixture excluidos. Un candidato con título de inyección permanece en el índice histórico, pero la guarda lo excluye del paquete; repetición/exportación conservan esa decisión.
- API y tres entradas web compiladas en Docker. Primer ensayo nativo detectó claves React iguales en valoración/repetición: el bloque se duplicaba. Corrección antes del cierre y nueva compilación/reapertura: un solo bloque, incluso tras verificar, descargar, cambiar de caso y recargar. Este defecto se comprobó en navegador; la suite de API no era evidencia de su ausencia.
- **OT 2325 / INF-000030 / V14**, Camisa/Recomendaciones: **466 candidatos**, tres referencias; paquete 3.232 bytes y descarga 2.546.417 bytes. **OT 2349 / INF-000023 / V6**, Pistón/Conclusiones: **202 candidatos**, tres referencias; paquete 3.099 bytes y descarga 1.118.163 bytes. Sin editar ni guardar versiones de esos informes.
- Repetición por UI y por el archivo descargado mediante `harness/replay-search-export.mjs`, en la imagen final: candidatos/guarda/paquete/descartes/presupuesto idénticos. La herramienta usa el JSON y el motor SQL compatible; no lee tablas de contextos/corpus ni llama a modelos. No es una nueva consulta semántica ni prueba de precisión.
- Reabrir tras recarga y volver a descargar OT 2349 conserva los bytes. Su descarga desde el caso congelado también coincide. Conjunto nuevo: **28 consultas/tres grupos, 20 desarrollo/ocho reserva, 84 referencias sin revisar, dos casos con índice**; siete repeticiones y un origen no verificable excluidos, una valoración QA excluida. Auditoría de dos conjuntos sin fallos; ninguna etiqueta técnica inventada.
- Manifiesto anterior de 26 consultas idéntico al de R151. Manifiesto nuevo idéntico antes/después del marcador de UI; JSONL coincide con la huella de su manifiesto. Ambas capturas suman 668 candidatos y se auditan con `harness/audit-search-indexes.mjs`.
- Escritorio/391 px sin desbordamiento (1265/1265 y 376/376), un control de repetición y consola final sin advertencias/errores observados. Capturas privadas inspeccionadas; sesión/pestaña de QA cerradas y viewport restablecido.

## Conservación y operación

**47 de las 49 tablas previas y las siete secuencias idénticas** al inicio. Sólo `rag_contexts` 59→61 y `rag_retrieval_datasets` 1→2; las filas anteriores de ambas tablas conservan su huella exacta. Nueva tabla `rag_retrieval_indexes` con dos filas. Informes/versiones, fotografías, clasificaciones, valoraciones, archivos Word/PDF, corpus, vectores de trabajo, aprendizaje y entregas intactos.

Respaldo `delivery-20261025-083256` restaurado en `restore-db/hpi_restore_check` tmpfs: **50 tablas/siete secuencias idénticas**, dump SHA-256 `967cebde7f2b1456264ae5e212d28652c2af57c20b93fa8f166c50645146377f`. Base temporal retirada. Sin ERROR/FATAL observados en la ventana de 25 minutos revisada. API/worker `c49187294209`, web `b1982b07d9e8`, sólo localhost. Evidencia, descargas, credenciales y respaldos privados bajo `.local/`, fuera de Git/Docker.

Para repetir una descarga propia en el mismo entorno, copiarla a un archivo temporal de la API y ejecutar desde la raíz del repositorio:

```powershell
docker compose cp .local/validation/r152-ot2349.json api:/tmp/hpi-search.json
Get-Content harness/replay-search-export.mjs -Raw | docker compose exec -T api node --input-type=module - /tmp/hpi-search.json
```

El resultado informa sólo huellas y recuentos. El archivo es dato no confiable, no instrucciones ejecutables. Hace falta un motor compatible; una recreación del contenedor retira sus copias `/tmp`, que se pueden copiar de nuevo desde el original privado.

## Límites y siguiente paso

La conservación de vectores/consulta no aumenta el paquete del proveedor; no se activaron Jev/OpenAI ni se midieron tokens reales de esas APIs. Verificar significa reproducir el ranking/selección, no aprobar la recomendación. Las etiquetas técnicas y la calibración/comparación real continúan pendientes. No se cambió el compositor ni se exportaron otros Word/PDF.

Permanece el corte previo de 1.000 caracteres del texto que se vectoriza, ahora visible en el recibo. Las dos consultas verificadas no alcanzan ese límite. Siguiente: revisar el tratamiento de consultas largas para evitar pérdida inadvertida de información, conservando presupuesto, citas y guardas; continuar generación eficiente, revisión técnica, UX, análisis/3D, operación y demás frentes del objetivo completo.

Actualización R153, 25-10-2026: el corte está resuelto para las nuevas consultas de sección mediante partes por tokens. Se conserva únicamente para reproducir recibos v1 anteriores. Evidencia, límites y compatibilidad en [Hito 47](HITO-47-consultas-completas.md).
