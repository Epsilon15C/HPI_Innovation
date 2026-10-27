# Hito 51 · Etapas explícitas y repeticiones de forma

R157, 25-10-2026, America/Lima. Las nuevas consultas RAG excluyen referencias de una etapa que la pieza no identifica y evitan repetir textos que sólo cambian en tildes, mayúsculas o puntuación final. Mantienen las búsquedas v1/v2 reproducibles. No modifican informes, fotografías, semáforos ni documentos.

## Comportamiento

El servidor usa `piece-scope-v3` y paquetes de sección v3 para consultas nuevas, con el vocabulario versionado PostgreSQL de R156. No hay reglas por OT, cliente o color. La etapa es un calificador explícito del nombre de pieza; no se infiere desde cotas, fotografía, observación o cantidad total de etapas.

El motor reconoce números 1–20, romanos I–XX y un conjunto acotado de ordinales en español (primera–duodécima), además de ordinales numéricos habituales. Una referencia a etapa 2 no se atribuye a un Pistón sin etapa identificada. Con una etapa propia numérica inequívoca, admite la misma etapa y antecedentes sin etapa; rechaza etapas diferentes/combinadas/desconocidas y números decimales. «3 etapas» describe un total y no identifica la etapa 3. «Etapa final» no se convierte automáticamente en un número. No incorpora todavía un campo de identidad de etapa separado en captura: cuando esa identidad no consta en el nombre, el filtro es conservador.

La deduplicación v3 conserva el primer texto elegible y su cita, sin reescribirlo. Compara candidatos y texto/lista existentes ignorando sólo mayúsculas, espacios repetidos, acentos agudos y puntuación final. Mantiene ñ, negaciones, cifras, unidades, signos, separadores decimales y contenido interior. No fusiona trabajos por similitud ni interpreta equivalencia mecánica. El paquete sigue limitado a 6.000 bytes UTF-8/tres referencias; el vocabulario y los vectores quedan fuera del generador.

Contextos v1/v2 se leen, repiten y descargan con sus reglas originales. Resolver una selección/preparar una propuesta exige motor/configuración activos antes de inferir. Una procedencia ya aplicada puede guardarse con su snapshot histórico. El contador administrativo dice «fuera de alcance», porque incluye pieza y etapa. No se reetiqueta corpus ni informes.

## SDD y pruebas

Especificación previa al código. Rojo de cinco comportamientos v3 no admitidos y expectativas de API del nuevo motor; infraestructura disponible y base temporal retirada. Verde final **313/313** en `test-db/hpi_test` nuevo en tmpfs. Incluye ordinales/metadatos/etapas combinadas, conteos y entradas decimales, observación que no cambia identidad, deduplicación sobre base y candidatos, negación/números/unidades/ñ, legado v1/v2 y rechazo de motor inventado. API comprueba lectura/reconstrucción exacta v2 y 409 al resolver/proponer antes de llamadas al modelo; mantiene CAS/configuración y procedencia histórica. API/tres entradas web compiladas en Docker.

| Informe guardado | Pieza | Referencias | Paquete UTF-8 | Tokens del vectorizador local |
|---|---|---:|---:|---:|
| INF-000010 · OT 2323 · V10 | Pistón | 3 | 3.011 bytes | 24 |
| INF-000023 · OT 2349 · V6 | Pistón | 3 | 3.046 bytes | 24 |
| INF-000011 · OT 2328 · V8 | Tapa principal | 3 | 3.297 bytes | 77 |

OT 2323 conserva consulta vectorial e índice de R156; reemplaza la referencia a pistón de segunda etapa por otra sin etapa específica. Su descarga v2 anterior permanece idéntica byte por byte. OT 2349 y OT 2328 se probaron con textos distintos. No se usó Reserva OT 2333 para ajustar.

Los tres JSON se repitieron con candidatos/vectores congelados y SQL, sin corpus actual ni inferencia. Auditoría acumulada: **16 búsquedas/cinco índices/1.369 miembros**, **tres conjuntos/86 casos/diez grupos**, sin fallos y cero etiquetas técnicas. OT 2349 se reabrió tras recargar, con descarga nueva idéntica y marca QA persistente; la nota exacta se cotejó en PostgreSQL. Escritorio y móvil 391 px (376/376 de contenido/viewport), consola sin advertencias/errores observados. Sesiones/pestaña QA cerradas y viewport restablecido. Evidencia privada en `.local/validation/r157-*`.

## Contraejemplo conservado y límites

En OT 2349, al eliminar una repetición de pulido aparece una referencia de fabricación, aunque la recomendación de base pide pulido general. Se guardó como **Dudosa, sólo QA**, con contraste textual pendiente de revisión técnica. No se aplicó al informe ni se creó una etiqueta técnica. El filtro de etapas/deduplicación no resuelve intención de trabajo, redundancia semántica o contradicción; no se presenta como mejora medida de precisión. La selección sigue siendo explícita y las referencias son antecedentes pendientes de revisión.

La gramática es acotada y conservadora; no es un modelo de comprensión mecánica. Relaciones entre familias, identidad de etapa separada, abreviaturas o palabras pegadas como «etapa2» y revisión técnica siguen abiertas. El reconocimiento requiere la palabra etapa separada; no cubre todo texto posible. Las mejoras posteriores deben usar otra política, sin cambiar las reglas de los contextos v3 guardados. Jev/OpenAI reales, calibración con etiquetas independientes, evaluación de seguridad y demás frentes del objetivo completo permanecen abiertos.

## Conservación y operación

**49/51 tablas y las ocho secuencias idénticas**. Las 72 filas anteriores de contextos y las tres valoraciones anteriores también son exactas. Sólo se añaden tres consultas (72→75) y una nota QA (3→4). Informes/versiones/fotos/PDF/Word/propuestas/conjuntos/índices/corpus/vectores/clasificaciones/entregas intactos. Sin cambios de compositor ni nuevos documentos.

Respaldo `.local/backups/delivery-20261025-103731` restaurado en PostgreSQL temporal: **51 tablas/ocho secuencias idénticas**, SHA-256 `e0ca667da54b4966df61fecd973fd5a527b11603bd4bbc9ffd387148cae39e94`. La base final coincide con el respaldo; contenedores test/restore retirados.

API/worker locales `304b718d62b3bf65f03b0fca23ff1925cf1066b10d780516a1bbd81dc45be082`; web `a64c01f308d648ce00f8c38987cce39c7af423f846bfcb0478e120bc78da482c`; vectorizador conservado. Sin ERROR/FATAL/Unhandled/Traceback observados en los 20 minutos de logs consultados. No implica ausencia de fallos fuera de esa ventana. Datos/evidencia/secretos/respaldos privados excluidos de Git/Docker. Sin llamadas reales a proveedores, despliegue externo ni fusión.

Siguiente acción: revisar correspondencia de intención de trabajo y contradicciones sin convertir un antecedente en instrucción automática; usar el contraejemplo de Desarrollo como QA y comprobar con documentos independientes. El objetivo completo continúa activo.
