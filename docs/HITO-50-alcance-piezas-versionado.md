# Hito 50 · Referencias de la misma familia de pieza

R156, 25-10-2026, America/Lima. Las nuevas consultas RAG identifican familias de piezas por un vocabulario versionado en PostgreSQL. Corrige el contraejemplo de Desarrollo OT 2349: al consultar Pistón ya no devuelve el trabajo de tapa. No añade reglas por OT, cliente, informe o color. No cambia informes, fotografías, clasificaciones ni archivos.

## Comportamiento

`local_hpi.rag_piece_scope_configs` conserva versiones inmutables y una activa. La migración 270 carga seis familias iniciales con alias y rol estructural/accesorio; es un vocabulario lingüístico propuesto, pendiente de revisión técnica. La API administrativa `GET/POST /api/local/rag/admin/piece-scope` permite consultar/activar una versión con revisión esperada. Valida campos, tamaño, duplicados, ambigüedad literal e instrucciones detectables por la guarda local. Una configuración igual no crea otra versión. No incorpora todavía un editor visual del vocabulario.

El servidor incorpora el snapshot de configuración a la consulta antes de inferir. La petición del navegador no puede sustituirlo. Se comprueban texto y metadatos de pieza, palabras completas, tildes y plural conservador. Una pieza estructural admite accesorios dentro de ella, pero excluye menciones a otra familia estructural. Un accesorio exige una mención explícita propia si el texto menciona una pieza estructural. Los nombres desconocidos conservan el filtro literal de la ficha.

Las consultas con snapshot usan `piece-scope-v2` y paquetes de sección v2. El generador recibe sólo la huella del alcance, sin cargar el vocabulario en sus tokens. Conserva el máximo de 6.000 bytes UTF-8 y tres referencias. La huella distingue políticas/configuraciones en los conjuntos sin reescribir snapshots previos.

Leer, repetir y descargar una búsqueda antigua usa sus reglas originales. Resolver una selección o preparar una propuesta exige una búsqueda con la configuración activa; una consulta obsoleta pide buscar de nuevo antes de usar modelos. Guardar una procedencia ya aplicada sigue permitido con su snapshot histórico. Activar vocabulario no reetiqueta informes ni corpus.

## SDD, TDD y prueba nativa

SDD previo al código; rojo reproducido por alias/metadatos ajenos, descriptor alterado y ruta administrativa ausente. Regresión final **307/307**, con PostgreSQL `test-db/hpi_test` nuevo en tmpfs y retirado al terminar. Incluye límites/Unicode/plural, accesorios, piezas desconocidas, compatibilidad v1, CAS/idempotencia/inmutabilidad, rechazo de snapshot suplantado, cambio de configuración antes de inferencia y guardado de procedencia histórica. Activaciones de prueba y alias sintéticos sólo en la base temporal; la base de trabajo mantiene la versión inicial 1. API y tres entradas web compiladas en Docker.

| Informe guardado | Pieza | Referencias | Paquete UTF-8 | Descartes por alcance entre los candidatos |
|---|---|---:|---:|---:|
| INF-000023 · OT 2349 · V6 | Pistón | 3 | 3.035 bytes | 13 |
| INF-000010 · OT 2323 · V10 | Pistón | 3 | 3.068 bytes | 7 |
| INF-000011 · OT 2328 · V8 | Tapa principal | 3 | 3.297 bytes | 4 |

La nueva consulta OT 2349 reutiliza la misma consulta vectorial y el mismo índice anterior; cambia el alcance y sustituye la referencia de tapa por otra de alojamientos de pistón. La descarga histórica sigue idéntica byte por byte a R155. Las otras dos OT comprobaron el comportamiento con textos distintos; no se usó OT 2333 de Reserva para ajustar.

OT 2328 se verificó en pantalla, se reabrió tras recargar y se descargó exactamente igual. La repetición independiente de los tres JSON usa sus candidatos/vectores congelados y el motor SQL, sin corpus actual ni inferencia. Auditoría acumulada: **13 búsquedas/cinco índices/1.369 miembros**, y **tres conjuntos/86 casos/diez grupos**, sin fallos. Cero etiquetas técnicas revisadas: no se calcula precisión ni se convierte QA en entrenamiento.

Escritorio y móvil 391 px sin desborde horizontal (376/376 px de contenido/viewport), sin advertencias/errores de consola observados. Sesiones de trabajador/administración y pestaña QA cerradas, viewport restablecido. Evidencia privada en `.local/validation/r156-*`.

## Límites comprobados

El filtro delimita familias; no demuestra pertinencia mecánica. OT 2323 conserva una referencia a pistón de segunda etapa, sin equivalencia de etapas confirmada. Tampoco resuelve negaciones, contradicciones, redundancia o posiciones dentro de la misma familia. Los textos genéricos pueden seguir como antecedentes.

La exclusión es conservadora: una relación que mencione dos familias estructurales puede quedar fuera aunque sea válida. Las familias/alias no constituyen una taxonomía completa. Las reglas de seguridad detectan patrones y no certifican ausencia de prompt injection. Una mejora del motor debe usar otra versión de política, sin cambiar el significado de los contextos v2 ya guardados.

## Conservación y operación

De las 50 tablas previas, **49 siguen idénticas**; las 69 filas anteriores de contextos también son exactas. Sólo se añaden tres contextos (69→72) y la tabla de configuración con una fila. Las siete secuencias previas permanecen idénticas y la nueva queda en 1. Informes/versiones/fotos/Word/PDF/propuestas/valoraciones/conjuntos/índices/corpus/vectores/clasificaciones/entregas intactos. No se generaron nuevos documentos.

Respaldo `.local/backups/delivery-20261025-102234` restaurado en PostgreSQL temporal: **51 tablas/ocho secuencias idénticas**, SHA-256 `096aa1a2f84253dc8d2c7ea579e3070b45b2b88a8ddc13fb8adb4a5e0601a6b9`. La base final coincide con ese respaldo. Contenedores de prueba/restauración retirados; entorno de trabajo conservado.

API/worker locales `6c6349a3d40d7b51f08dbec1345ac7f70383675d15ce40514b60a2876bab0351`; web `9909f36515696484541b68d3210f00c57d48f9f9d182cb0f748910bec4080184`; vectorizador conservado `c0e79152f7ec3e8ea0d4d30370897d5b0c6e2de6bb188463cb698e92019e45c8`. Sin errores ERROR/FATAL/Unhandled/Traceback observados en la ventana de 20 minutos de logs consultada; no es una garantía fuera de esa ventana. Fuentes/secretos/evidencias/respaldos privados excluidos de Git y Docker.

## Continuación

Revisar etapas, relaciones entre piezas y redundancia con políticas nuevas, revisión técnica y reserva independiente. Conservar las referencias como antecedentes hasta selección explícita; no inferir una aprobación mecánica. Comparación real Jev/OpenAI, calibración, generación/tokens, UX/análisis/3D/operación y el objetivo completo continúan abiertos. Ninguna llamada real a proveedores externos ni despliegue externo en este incremento.
