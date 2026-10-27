# Hito 38 · Resumen y acceso a evidencia guardada

Contrato: R144 de `specs/030-madurez-asistencia-segura.md`. Rama `codex/flujo-informes-local`; trabajo local y objetivo completo de madurez todavía abierto.

## Cambio

Resumen consulta las últimas filas de `local_hpi.saved_evaluations`. Los informes de PostgreSQL y los borradores del navegador tienen accesos separados; no se suman sus cifras. Identidad INF/UUID, OT y revisión permiten distinguir dos informes de la misma OT. Finalizado es cierre de edición, no aprobación técnica.

Cuatro indicadores: informes, borradores, finalizados y piezas con datos por completar. Se muestran además piezas, referencias fotográficas de llegada/componentes y puntos guardados. No se cuentan versiones históricas como informes ni fotografías de galería aún sin asignación como evidencia de una pieza. Tampoco se deduplican bytes iguales usados en informes/piezas diferentes.

Por completar identifica ausencia de foto, observación, recomendación o clasificación vigente; los informes sin piezas tienen su propia entrada. Son datos de captura, no defectos mecánicos ni requisitos técnicos obligatorios inferidos. Un nivel almacenado con procedencia obsoleta sigue pendiente. No se infieren colores del texto ni se ejecuta clasificación al consultar.

Búsqueda por informe/OT/cliente/pieza y filtro de pendiente operan sobre todo el conjunto compacto antes de paginar. Ocho pendientes por página, Anterior/Siguiente, ocho recientes; límites y total visibles. El servidor acota una página que quedó fuera de rango en la misma lectura. Cambiar búsqueda/filtro vuelve a la primera página. Una lectura nueva puede reflejar modificaciones concurrentes; no se promete un snapshot retenido entre páginas.

Al abrir una pieza se lee otra vez el informe canónico y se muestran revisión, fotos, observación, recomendación y puntos propios. Un clic en un punto abre el visor con su pieza/punto seleccionados. El detalle y visor consultan; Continuar edición utiliza el flujo existente con sus comprobaciones de cierre/conflicto. Una pieza eliminada no se sustituye silenciosamente por otra. Los realces abiertos desde fotografía son exploración temporal; las recetas guardadas por punto se consultan desde el visor existente.

## Arquitectura y límites

- `GET /api/local/overview`: sesión de trabajador, `Cache-Control: no-store`, filtros tipados y acotados. Una sentencia PostgreSQL proyecta metadatos/conteos; no transporta al agregador los bytes de fotos, comentarios completos, observaciones de puntos, recetas ni fuentes privadas. Agregación pura reproducible y listas limitadas antes de responder.
- Sin nuevas tablas, migraciones, escrituras, eventos, entregas o llamadas a modelos. La consulta no reemplaza borradores ni adelanta su revisión esperada.
- Carga/error/reintento sin mostrar cero o cifras anteriores como si fueran actuales. Peticiones canceladas al cambiar filtros/desmontar; aperturas obsoletas ignoradas. Diálogos mantienen foco/Escape propios, texto React sin HTML interpretado y orientación de foto compartida con el informe.
- La proyección compacta se construye para todos los informes actuales. Este incremento no prueba capacidad para un catálogo masivo ni latencia de producción; no añadir un índice/materialización sin medir la carga real. La navegación no modifica exportaciones ni su motor de páginas.

## Evidencia de desarrollo

Rojo previo: endpoint 404 y ausencia del foco inicial de punto. Rojo adicional tras inspección visual: lista de veinte pendientes sin paginación; prueba esperaba ocho y acceso a página dos. Las suites usan exclusivamente `hpi_test` en tmpfs, recreado/retirado por `harness/test-local.ps1`.

Cobertura: colección vacía, última versión, misma OT con UUID distintos, datos faltantes, estado obsoleto/finalizado, conteos globales, búsqueda Unicode/pieza sobre todas las filas, filtros antes de límites, páginas sin duplicación/acotadas, metadatos sin contenido de fotos/textos, 401/400, lectura sin mutación y selección de punto propio sin referencia cruzada ni modificación de entrada.

La prueba visual también detectó una referencia EV histórica que coincidía con otra OT y un error técnico de JSON durante reinicio. Ambos se reprodujeron en rojo y corrigieron: búsqueda sólo sobre INF/OT/cliente/título/pieza mostrados; mensajes de proxy/timeout en español, sesión vencida con acceso Ingresar, respuestas inválidas sin cifras falsas ni detalles internos. EV original permanece conservado.

Verde final **240/240**, cero fallos en PostgreSQL efímero nuevo/retirado. API y tres entradas web compiladas en Docker. Contratos de errores HTML/JSON/timeout/401 con respuestas de prueba sin red; no se afirma haber simulado todos esos fallos desde UI.

QA nativa con entrada nueva: 15 informes (8 borradores/7 finalizados), 63 piezas, 192 referencias fotográficas y 21 puntos; 36 piezas con captura por completar. Recorrido de las cinco páginas (ocho filas, cuatro en última), Siguiente deshabilitado al final y foco recuperado. Filtro de fotos: 15 pendientes/dos páginas. Buscar 2328 devuelve sólo INF-000011, finalizado V8; abre Reporte completo en consulta con nueve hojas, sin descargar/guardar otro archivo. OT 2325/INF-000030 V12: camisa con cuatro fotos, otra fotografía ampliada y punto 1 seleccionado sólo en su pieza con su evidencia. Sin clasificar refleja el estado guardado, no ausencia de texto; no se infirió un nivel nuevo.

Escritorio y viewport móvil de 391 px: Resumen 344/344 px, detalle 371/371 y escena 330/330, sin desbordamiento horizontal. Escape cierra el visor y devuelve foco al punto del diálogo padre; cerrar comparación devuelve foco a Ampliar fotografía. Consola final observada sin errores/advertencias. La pestaña/sesiones QA se cerraron y el viewport se restableció.

Conservación final: **47 tablas/7 secuencias exactamente iguales** al inicio y al respaldo `delivery-20261025-040420`, restaurado previamente el 25-10-2026 04:05 America/Lima. Se volvió a cotejar su huella y el archivo dump: SHA-256 `9b688866ef675a096579fb308bdd32db9d336c9a706bb4831d0712dd7c0943d2`. No se generó un respaldo redundante para un cambio de lectura sin mutación. Fotos, colores, puntos, recetas, revisiones, archivos, corpus y entregas permanecen intactos. Sin ERROR/FATAL/panic observados en logs de db/api/worker desde 04:14; no sustituye revisión histórica o prueba de carga.

API/rag-worker `47728a4a71b8`, web `10ccc259e474` activos localmente; db/api/vectorizer saludables, web/worker sin healthcheck propio. Sin despliegue externo. Logs/capturas/huellas en `.local/validation/overview-*`, fuera de Git. Jev/OpenAI reales, etiquetas humanas/calibración, otras secciones de generación/RAG, formato y operación continúan como frentes abiertos. El siguiente frente es cobertura/procedencia del semáforo para revisión, sin presentar evolución mecánica sin identidad de equipo/instancia confirmada.
