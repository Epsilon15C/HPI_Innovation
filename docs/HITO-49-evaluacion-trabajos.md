# Hito 49 · Evaluación de trabajos por versión

R155, 25-10-2026, America/Lima. Administración → Probar búsqueda → Desde informe incorpora Trabajos. La consulta se construye desde la pieza y la lista de trabajos de la versión guardada; el cliente sólo elige informe, revisión, pieza y sección. No modifica el informe ni sus archivos. La captura y las sugerencias de R154 conservan su flujo.

## Comportamiento y reproducibilidad

Trabajos admite observación y/o recomendación, incluida recomendación sola. La base completa se valida antes de inferir y se representa por huella en el paquete acotado. Conserva exclusión de documento/copia, límites, citas, índice y recibo. Historial y lector de conjuntos identifican correctamente Recomendaciones, Conclusiones y Trabajos. Se mantienen sesión de trabajador y clave administrativa.

Los conjuntos nuevos usan `retrieval-dataset-v2` y admiten trabajo con recomendación y huella de lista verificables. Conservan seed/reglas de agrupación transitiva por documento/OT/consulta y separación por grupos, QA fuera de las etiquetas y revisión técnica pendiente. No reescriben conjuntos v1 ni sus particiones. Añadir consultas puede cambiar los grupos y la reserva de un conjunto nuevo; no se promete estabilidad entre snapshots distintos.

Durante la prueba nativa se reprodujo una fricción: al reabrir Pistón/Trabajos del historial, los controles aún mostraban Camisa/Recomendaciones. Se corrigió para sincronizar pieza/sección sólo si informe, revisión, ID de pieza y sección corresponden a la ficha cargada. La apertura no crea consultas ni vuelve a vectorizar. Una revisión antigua no se presenta como la actual. El antes/después de la misma versión se comprobó en pantalla tras recargar; la condición de versiones antiguas se revisó en código, sin un ensayo nativo de ese caso.

## SDD y TDD

SDD previo al código. Rojo reproducido: sección trabajo rechazada con 400 y casos excluidos del conjunto. Regresión final **301/301**, PostgreSQL `test-db/hpi_test` nuevo en tmpfs y retirado al terminar. Incluye trabajos ya presentes, origen propio, recomendación sola, versión obsoleta, pieza inexistente, sobreescritura de base/campos extra y lista de 101 filas rechazada antes de embeddings; casos mixtos, agrupación, deduplicación, abstención, integridad, QA excluido, congelación, CAS/idempotencia, inmutabilidad y exportaciones sin modelos.

La expectativa inicial de 422 para Recomendaciones sin observación se corrigió en la prueba al contrato existente de 400; no se alteró esa respuesta pública. API y tres entradas web compiladas en Docker. La corrección posterior del selector sólo cambió el componente web; se recompilaron sus tres entradas y se verificó con rojo/verde nativo, sin repetir la suite backend inalterada.

## Prueba nativa con informes reales

| Informe y pieza | Referencias | Contexto UTF-8 | Tokens del vectorizador local |
|---|---:|---:|---:|
| INF-000030 · OT 2325 · V14 · Camisa | 3 | 3.278 bytes | 77 |
| INF-000023 · OT 2349 · V6 · Pistón | 3 | 3.063 bytes | 24 |
| INF-000022 · OT 2333 · V6 · Sellos, sin observación | 3 | 3.107 bytes | 25 |

Una parte por consulta; las cifras son del tokenizador local, no consumo de un LLM externo. Archivos congelados reejecutados con la herramienta independiente: 249/245/249 candidatos, mismos resultados/huellas sin corpus actual ni inferencia. Ninguna llamada a Jev/OpenAI.

Dos hallazgos se conservaron únicamente como QA textual: una referencia de tapa al consultar Pistón y una formulación ambigua de reutilización/cambio. No se aplicaron a informes ni se transformaron en etiquetas técnicas. La nota QA de OT 2349 se reabrió idéntica tras recargar. Los casos revelan limitaciones de pertinencia; una similitud alta no demuestra aplicabilidad mecánica.

Conjunto v2 nuevo: **32 consultas/cuatro grupos**, 22 desarrollo/diez reserva, 96 referencias sin revisar, tres valoraciones QA excluidas, siete repeticiones y un origen sin verificar. Incluye los tres trabajos. JSONL/manifiesto idénticos tras recarga/reapertura y SHA-256 JSONL `134d92d0fce89975bf6468e46d2862c613876b94942df381e982f2cc583b12ff`. Conjunto v1 de 28 consultas reabierto: ambas descargas idénticas byte por byte a R152. Auditoría SELECT-only: diez búsquedas/cinco índices/1.369 candidatos y tres conjuntos/86 casos/10 grupos acumulados, cero etiquetas técnicas y ningún fallo de conservación/partición/procedencia.

**Reserva no significa muestra ciega.** OT 2333, que cae en Reserva, se inspeccionó como QA. No usar ese caso para ajustar umbrales ni afirmar una evaluación ciega; una futura calibración exige etiquetas técnicas y reserva independiente. La corrección de separación de piezas puede partir del contraejemplo de Desarrollo OT 2349 y comprobarse con otros documentos, preservando snapshots anteriores.

Escritorio y móvil 391 px (contenido/viewport 376/376); consola sin advertencias/errores observados. Sesiones de administración/trabajador y pestaña QA cerradas, viewport restablecido. Evidencia privada en `.local/validation/r155-*`: exportaciones, repetición, nota QA reabierta, imágenes, rojo/verde del historial y suites.

## Conservación y operación

Las **46 tablas no afectadas y siete secuencias permanecen idénticas**. Las cuatro afectadas conservan todas sus filas anteriores exactas: contextos 66→69, índices 4→5, conjuntos 2→3 y valoraciones 1→3, estas últimas sólo QA. Informes, versiones, fotos, Word/PDF, propuestas, aprendizaje, corpus, vectores, clasificación y entregas intactos. No se cambió el compositor ni se generaron nuevos Word/PDF.

Respaldo `.local/backups/delivery-20261025-095419` restaurado en tmpfs: **50 tablas/siete secuencias idénticas**, SHA-256 `46564da4c5e942628aab3d62cd611b3a96573de68e44f576b1cc669365c016bc`; BD final igual al respaldo. Servicios test/restore retirados. Sin ERROR/FATAL/Unhandled observados en los 15 minutos de logs consultados; no es una garantía de ausencia de fallos fuera de esa ventana.

API/worker locales `5ad2b4880ba3ede33b61e0f38d999b2cdfd38e568fcf4f29b3c702b32fe03669`; web `67524ca1959f7d2dd829f1ed991737bcd461e4618d97ed45dfb0d067b8b9d57f`; vectorizador conservado. Fuentes, datos, secretos y respaldos privados fuera de Git/imágenes. Sin despliegue externo ni llamadas reales a proveedores.

## Continuación

Priorizar separación entre piezas y revisión de redundancia/contradicción, con políticas versionadas para no invalidar las búsquedas congeladas. Mantener los contraejemplos QA separados del corpus aprobado y no ajustar con Reserva. Continúan revisión técnica/calibración independiente, comparación real Jev/OpenAI, generación/tokens, UX/análisis/3D/operación y el objetivo completo.
