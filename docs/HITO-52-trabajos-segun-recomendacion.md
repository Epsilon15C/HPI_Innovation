# Hito 52 · Trabajos según la recomendación actual

R158, 25-10-2026, America/Lima. Las nuevas consultas de Trabajos comprueban la acción pedida en la recomendación actual. En el contraejemplo de Desarrollo OT 2349, una base de pulido ya no recupera fabricación. Las referencias siguen siendo antecedentes para selección/revisión explícita, sin aprobación mecánica automática.

## Comportamiento y vocabulario

`local_hpi.rag_work_intent_configs` guarda versiones inmutables y una activa. API administrativa protegida `GET/POST /api/local/rag/admin/work-intent`, con revisión esperada, límites, validación estricta, CAS y configuración igual idempotente. La migración 280 carga una propuesta lingüística de diez acciones: pulido, fabricación, maquinado, rectificado, recuperación, bruñido, cromado, soldadura, cambio y limpieza. No hay reglas por OT, cliente, informe o color. Su editor visual sigue pendiente.

Sólo la recomendación actual define las acciones pedidas. Observación, lista de trabajos y referencias no amplían ese alcance. Un candidato debe mencionar una acción pedida y ninguna acción principal conocida ajena. Limpieza puede acompañar una acción pedida; no se introduce sola al pedir pulido. Con varias acciones, cada referencia puede corresponder a un subconjunto. No se infieren pasos implícitos de fabricación ni de reparación. Se conservan texto original y cita.

La comparación usa alias/palabras completas/tildes/plural conservador. Un texto sin acción reconocible queda fuera. Negaciones/condiciones reconocidas en el candidato lo excluyen. Si la recomendación carece de acción reconocible o contiene una señal de revisión, la consulta **abstiene antes de vectorizar**: guarda contexto vacío/motivo, sin índice ni recibo, y permite escribir manualmente. La observación no se convierte en orden. La interfaz explica el motivo; no muestra botones de replay ni contadores de una búsqueda que no se ejecutó.

El servidor incorpora `work-intent-v1`, su versión/configuración/huella y paquete `section-context-work-v4`. El navegador no puede suplantar el snapshot. El generador recibe sólo la huella de alcance, sin el vocabulario ni vectores; máximo de 6.000 bytes UTF-8/tres referencias conservado. Diagnóstico de intención/descartes queda en PostgreSQL, separado de etiquetas técnicas y semáforo.

Leer/repetir/exportar v1/v2/v3 mantiene sus reglas originales. Resolver/preparar/seleccionar una propuesta de trabajo exige configuración activa antes de inferir, y comprueba acciones en referencias/texto producido. Guardar procedencia ya aplicada usa su snapshot histórico. Recomendaciones y conclusiones no incorporan este nuevo filtro. No se reetiqueta corpus ni informes.

## SDD, TDD y prueba nativa

SDD previo al código; rojo de seis comportamientos y API ausente. Regresión final **323/323** sobre `test-db/hpi_test` nuevo en tmpfs y retirado. Incluye acciones combinadas/auxiliares/ajenas, desconocido, negación/condición, palabras completas/plural/tildes, base que no se amplía desde observación/lista, configuración estricta/perfil adulterado, legado y huella. API prueba protección, extras, CAS/idempotencia/inmutabilidad, cambio de vocabulario antes de inferencia y procedencia histórica guardable. Alias sintético «lustrado» y activaciones sólo en la base temporal; trabajo mantiene versión 1/diez acciones.

Los clientes instrumentados de prueba confirman cero llamadas de estado/embedding/proveedor en abstención y cero llamadas de modelo al rechazar contexto obsoleto. La propuesta sin referencias también abstiene. Se ajustaron dos fixtures artificiales que esperaban acciones distintas de su recomendación, conservando su prueba de origen/procedencia/cache; ningún informe real se cambió para conseguir verde. Los textos ya presentes se cuentan antes del filtro de acción en v4. API/tres entradas web compiladas; después del ajuste de mensajes/contadores se recompiló web y se verificó en pantalla. El mensaje de rechazo API se corrigió para nombrar pieza o trabajo, se recompiló API/worker y se comprobó BD intacta; sin repetir la suite de lógica inalterada.

| Informe y pieza | Acción reconocida | Referencias | Paquete UTF-8 | Descartes por trabajo entre candidatos |
|---|---|---:|---:|---:|
| INF-000023 · OT 2349 · V6 · Pistón | Pulido | 3 | 3.059 bytes | 8 |
| INF-000010 · OT 2323 · V10 · Pistón | Pulido | 3 | 3.011 bytes | 14 |
| INF-000011 · OT 2328 · V8 · Tapa principal | Maquinado, pulido, rectificado | 3 | 3.297 bytes | 10 |

Una parte por consulta; 24/24/77 tokens del vectorizador E5 local. Son conteos locales, no consumo de un LLM externo. No se promete reducción de bytes en cada paquete. La mejora comprobada de uso consiste en abstener antes de ejecutar búsqueda cuando la recomendación no permite delimitarla.

OT 2349 sustituye la referencia de fabricación por otra de pulido; sus referencias requieren revisión de zona/aplicabilidad. La descarga v3 anterior sigue idéntica byte por byte. Tras recargar, consulta nueva y abstención reaparecen; nueva descarga exacta. Los tres JSON se repitieron con índice/vectores congelados y SQL, sin corpus actual ni modelos. OT 2349/Elementos sellantes, con observación pero sin recomendación, guarda abstención de 633 bytes sin índice/recibo y muestra el motivo sin etiquetas de búsqueda perdida. Reserva OT 2333 no se usó para ajustar.

Auditorías: **19 búsquedas/cinco índices/1.369 miembros** y **tres conjuntos/86 casos/diez grupos**, sin fallos ni etiquetas técnicas nuevas. El verificador SELECT-only [audit-work-intents.mjs](../harness/audit-work-intents.mjs) reconstruye los cuatro perfiles/contextos nuevos: un perfil, una abstención y nueve referencias, sin fallos ni inferencia. Escritorio/móvil 391 px sin desborde (376/376), consola sin advertencias/errores observados. Sesiones/pestaña QA cerradas y viewport restablecido. Evidencia privada `.local/validation/r158-*`.

## Límites y continuación

Esto es un control léxico versionado; no un clasificador mecánico ni un parser completo. El vocabulario es parcial: por ejemplo, rellenado/barrenado vistos en otras recomendaciones no están cubiertos como acciones independientes. Verbos desconocidos pueden quedar fuera o acompañar una acción reconocida sin ser detectados como otra acción. Una misma acción no confirma zona, objeto o dimensión; el antecedente de pulido de asiento en tomas necesita revisión para el pistón. No se infiere intención futura de un texto que describe trabajo pasado. Señales de negación/condición pueden abstener de más.

No se calculó precisión ni calibración; QA sigue separado de evaluación técnica. Las señales no certifican ausencia de prompt injection. Nuevas reglas necesitan otra versión de política, sin cambiar los contextos guardados; cambiar vocabulario crea otra versión. Jev/OpenAI reales, etiquetas/reserva independientes y demás frentes del objetivo completo siguen abiertos. Siguiente: facilitar edición administrativa de vocabularios y revisión de cobertura/ambigüedades; no ocultar estos límites con más reglas por caso.

## Conservación y operación

**50/51 tablas previas y ocho secuencias idénticas**; las 75 filas anteriores de contextos también son exactas. Sólo se añaden cuatro contextos (75→79) y una tabla de vocabulario con versión/secuencia 1. Sin nuevas valoraciones, propuestas, versiones, fotos, Word/PDF, corpus, vectores, clasificaciones, conjuntos ni entregas. No se cambió compositor ni se generaron documentos.

Respaldo `.local/backups/delivery-20261025-110126` restaurado en PostgreSQL temporal: **52 tablas/nueve secuencias idénticas**, SHA-256 `dda08d84d00c39ca0f1421fd8752c0aa7f5f123fcd1a872b8b706c776242374f`. La base final coincide con el respaldo, también tras reiniciar API/worker por el ajuste de mensaje. Contenedores test/restore retirados.

API/worker locales `3f8c8b92b0c8fa157247984fe3077fdfe0d75f1dd19afaebf71a416e2f7b2260`; web `25ff766dad9a7e488d95add8a9b587b8e635ff46a28543d402e60af9b3cff3ba`; vectorizador conservado. Sin ERROR/FATAL/Unhandled/Traceback observados en la ventana consultada de 20 minutos. Datos/secretos/evidencia/respaldos privados fuera de Git/Docker. Sin llamadas reales a proveedores, despliegue externo ni fusión. El objetivo completo permanece activo.
