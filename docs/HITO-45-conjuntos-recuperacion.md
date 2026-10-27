# Hito 45 · Conjuntos reproducibles de recuperación

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R151](../specs/030-madurez-asistencia-segura.md). El objetivo completo de madurez continúa abierto.

## Resultado

**Administración → Probar búsqueda → Conjuntos** permite consultar el alcance de todos los informes o de uno, congelarlo en PostgreSQL, abrir los diez conjuntos recientes y descargar manifiesto JSON/casos JSONL. El lector muestra una consulta y sus referencias históricas a la vez. Las operaciones no llaman a embeddings ni a generación, ni modifican informes.

El snapshot conserva consulta, versión del informe, origen verificable, perfil, resultados y última valoración de propósito evaluación. Omite fotos/cabeceras y excluye las etiquetas/notas de QA. La interfaz identifica las referencias pendientes y las etiquetas provisionales. No calcula precisión con ellas.

Se deduplican consultas con el mismo origen, perfil y resultados. La agrupación transitiva reúne documentos de origen, copias, OT normalizadas y consultas exactas normalizadas. La semilla y la política fijan Desarrollo/Reserva por grupo; un solo grupo no permite una reserva independiente. Compartir el corpus recuperable es explícito: no se afirma independencia estadística ni detección de todas las paráfrasis.

La migración `250_retrieval_datasets.sql` añade una tabla inmutable, sin secuencia. La creación exige la huella de la vista previa; cambios posteriores requieren actualizarla. Reintentos y snapshots repetidos no duplican registros. Las descargas verifican integridad y usan nombres derivados de la huella. Sólo las recibe el administrador autenticado.

## Pruebas

- Rojo reproducido del endpoint ausente; **276/276 pruebas** verdes en PostgreSQL `hpi_test` tmpfs nuevo y retirado. Cubren agrupación transitiva/alias de OT, copias, orden independiente, variantes, QA, revisiones posteriores, integridad, límites, autorización, concurrencia, inmutabilidad y descargas estables. Las pruebas positivas usan contadores que rechazan llamadas a modelos. API y las tres entradas web compiladas en Docker.
- QA nativa con contextos de informes reales **OT 2325, 2333 y 2349**: 34 contextos candidatos, un origen sin verificar excluido y siete repeticiones deduplicadas. Resultado: **26 consultas, tres grupos, 19 de desarrollo y siete de reserva; 78 referencias sin revisar**. Una valoración de prueba excluida. Son consultas históricas sobre copias identificadas de informes reales, no etiquetas técnicas aprobadas ni informes nuevos.
- Congelar, reintentar y recargar/reabrir conservaron un único conjunto. Manifiesto y JSONL descargados por UI antes/después de recargar: bytes idénticos. Auditoría SELECT de contexto, texto/referencia, anotaciones y partición sin fallos; cero referencias etiquetadas. Vista previa de INF-000030 aislada: siete consultas/un grupo, sin crear otro conjunto.
- Escritorio y 391 px: sin desbordamiento del documento (1265/1265 y 376/376), foco en el conjunto abierto y consola sin advertencias/errores observados. Sesión/pestaña QA cerradas y viewport restablecido.

Conjunto real: `5baf17cd-a45d-417d-b660-8f63285e9b5e`; huella `ecc8dbc77d45a1279ae388e3d02c14d46186284584829076d14a12a204d47c5e`. JSONL SHA-256 `a04f3b33d5933f6db8c7355dccd1f4c295d05d6e5f762b7c3c29d11e2967b488`. Exportaciones y capturas quedan privadas en `.local/validation/r151-*`.

## Conservación y límites

**Las 48 tablas previas y las siete secuencias son idénticas** al inicio. Sólo se añadió `rag_retrieval_datasets` con una fila. Sin contextos/valoraciones, informes/versiones, fotos, archivos, aprendizaje, corpus, vectores, clasificaciones ni entregas nuevos. INF-000030/OT 2325/V14 conserva el contenido ya verificado; la conservación de su fila y sus versiones incluye fotos y decisiones.

Respaldo `delivery-20261025-080425` restaurado en `restore-db/hpi_restore_check` tmpfs: **49 tablas/siete secuencias idénticas**, dump SHA-256 `aa7bb7627268a3676de445406122f92be9f2e5c245dd7c73f9653a63e80a3fc8`. Base temporal retirada. API/worker locales `39cf6c2954f3`, web `117bf94a8333`; sin despliegue externo.

El archivo congela los resultados recuperados de cada consulta y su perfil. **No conserva ni reconstruye el índice histórico completo**; no permite atribuir a una consulta nueva exactamente el mismo inventario elegible de entonces. Límites explícitos: 1.000 contextos por alcance y 8 MiB; no hay truncamiento silencioso. Las etiquetas técnicas siguen pendientes y este conjunto no demuestra calidad o calibración.

Las fuentes oficiales de [Jev](https://docs.typesafe.ai/models), [Noul](https://docs.typesafe.ai/primitives/noul) y [OpenAI Decisions](https://developers.openai.com/api/docs/guides/decisions) se reconsultaron. Jev `jev-1.14.0` y Decisions `gpt-6-luna` conservan el alcance documentado en R146. No se activaron cuentas ni llamadas reales. La [guía de seguridad de OpenAI](https://developers.openai.com/api/docs/guides/agent-builder-safety) sostiene el uso de aislamiento y salidas estructuradas, sin eliminar todo riesgo de instrucciones maliciosas. Probabilidades del proveedor, similitud y precisión medida siguen separadas.

Siguiente: vincular el inventario elegible y su política a futuras consultas para facilitar comparaciones reproducibles, sin reescribir contextos históricos. Mantener la revisión técnica independiente antes de métricas/calibración y la comparación real Jev/OpenAI; continúan generación/tokens, UX, documentos, operación y los demás frentes del objetivo.
