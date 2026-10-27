# Hito 57 · Cobertura documental de piezas

Implementado y validado localmente el 25-10-2026, America/Lima. Rama `codex/flujo-informes-local`. El objetivo completo continúa activo.

## Resultado

Administración → Fuentes → **Cobertura de piezas** muestra qué documentos históricos conservan metadatos de pieza. Permite buscar por nombre/OT, filtrar pendientes/actualizados/sin textos y recorrer páginas de 25 fuentes. Revisar abre la comparación literal existente; cancelar conserva filtro/página. Reconstruir actualiza los conteos y deja la nueva versión sin seleccionar. Habilitar sigue siendo una acción explícita en Todas las fuentes, con motivo; no hay reconstrucción ni aprobación masiva.

Cada tarjeta separa fragmentos de comentario/recomendación con pieza, sin pieza y fragmentos generales. **Actualizada** indica política y huella del vocabulario vigentes en la procedencia declarada. No certifica rangos, diagnóstico, pertinencia mecánica ni revisión técnica. El auditor documental R162 comprueba por separado páginas, rangos, texto, manifiesto y representación para embeddings.

GET `/api/local/rag/admin/corpus-coverage` exige sesión de trabajador y clave administrativa en el entorno activo. Admite búsqueda literal (incluidos `%` y `_`), estado, límite 1–50 y offset acotado; filtra antes de paginar. Consulta configuración y metadatos actuales en un snapshot PostgreSQL de sólo lectura. No carga páginas ni texto literal, no llama modelos y no escribe tablas/auditorías/secuencias. Política/procedencia ausente o incompleta se muestra Sin actualizar; huella completa distinta del vocabulario activo, Revisar vocabulario; cero fragmentos, Sin textos. El endpoint no prueba por sí solo si habría cambios al reconstruir: esa comprobación sigue en Revisar.

UI con carga inmediata al cambiar filtros, cancelación de solicitudes y descarte por época al salir/volver de una vista o sesión. Actualizar refresca también cobertura sin perder filtros. Se conserva el disparador antes de deshabilitarlo durante la carga; tras cerrar, vuelve el foco al botón o al buscador si la fila ya desapareció de Pendientes. El retorno usa el cuadro siguiente para esperar la limpieza del diálogo. No se alteró el lector ni el formato Word/PDF.

## SDD, TDD y navegador

[SDD R163](../specs/030-madurez-asistencia-segura.md#r163--cobertura-documental-de-piezas) previo al código. Rojo real: ruta ausente, 404 frente a 401; el subtest y su contenedor fallan. Implementación, 346/346 pruebas finales en `hpi_test` tmpfs nuevo y retirado; API compilada y tres entradas web compiladas. Fixtures aislados de fuentes antiguas/actuales/vocabulario anterior/vacías/manuales/procedencia incompleta; paginación, filtro previo, texto acentuado, búsqueda literal, límites/campos/repetición de query, protección y huellas exactas de todas las tablas/secuencias. Cero llamadas a modelo en la prueba del inventario.

Prueba nativa: 41 pendientes, primera página y segunda 26–41, búsqueda OT 2323, comparación/cancelación con el mismo filtro, reconstrucción selectiva de las tres fuentes de abajo, cambio a Todos/Actualizados, búsqueda `23`, recarga y Actualizar con conteos persistidos. Móvil 391×844 sin desbordamiento de tarjetas/controles; diálogo dentro del viewport. Esta emulación no equivale a un teléfono real. Regresión nativa de foco BODY tras Escape documentada antes de corregir; después, Escape y Cerrar recuperan Revisar en móvil/escritorio. El fallback a buscador cuando una fila desaparece está implementado, sin una repetición nativa posterior a la corrección que vuelva a reconstruir otra fuente sólo para probarlo. Tampoco se forzó latencia de red para medir carreras de respuesta; las guardas se inspeccionaron en código. Sin advertencias/errores de consola observados. Pestaña/sesiones de QA cerradas y viewport restablecido.

Una lectura HTTP real de 25 fuentes devolvió 5.522 bytes en 35 ms; una lectura de 43, 9.395 bytes en 63 ms. Son observaciones locales, no un benchmark de capacidad ni ahorro de tokens. La primera lectura CLI sin sesión de trabajador recibió 401, como exige la política; se corrigió el cliente de QA para usar una sesión temporal y cerrarla. No se redujo la autenticación.

## Cobertura real y procedencia

Comparación SELECT-only de los **43 históricos**: 41 con cambios pendientes, 1.545 entradas propuestas y 1.020 con encabezado explícito; ninguna fuente con error de lectura. Esa proyección no reconstruye ni habilita las 41 fuentes.

Sólo se reconstruyeron tres documentos ya conocidos como QA, después de cotejar visualmente sus páginas originales y comprobar hashes SHA-256:

| Documento | Páginas cotejadas | Nuevos fragmentos | Con pieza | Generales |
|---|---|---:|---:|---:|
| OT 2323 | 2–4 | 17 | 17 | 0 |
| OT 2328 | 2–5 | 26 | 26 | 0 |
| OT 2349 | 2–3 | 19 | 10 | 9 |

En OT 2349, «Por indicación del cliente solo se realizó pulido de vástago» conserva su texto y contexto literal. Los trabajos y conclusiones globales no heredan pieza. Mismo texto en distintas piezas queda separado; ello explica el crecimiento de 16→17 y 25→26 en las dos primeras fuentes. No se corrigieron ortografía, afirmaciones ni recomendaciones dentro del documento histórico.

Proceso local `74e55a39-c4b3-494b-b185-2679cbb6aea7`: completado **62/62**, nueve vectores reutilizados; 53 solicitudes de embedding local restantes, sin atribuir inferencias medidas fuera de ese contador. Las fuentes quedaron sin seleccionar al reconstruirse y luego se habilitaron con motivo de cotejo documental y pertinencia técnica pendiente por caso. Sin llamadas Jev/OpenAI, etiquetas técnicas nuevas ni uso de Reserva para ajustar.

Resultado: **5/43 fuentes actualizadas**, 38 pendientes. Auditor documental: cinco fuentes/161 fragmentos/118 con pieza explícita/43 generales o sin identificar, sin fallos. Búsquedas históricas: 26 consultas/ocho índices/2.723 miembros reproducidos; intención siete contextos/dos perfiles/una abstención/17 referencias, propuestas 12/tres subconjuntos/32 párrafos y conjuntos tres/86 casos/diez grupos, sin fallos. No se guardaron consultas ni propuestas nuevas en este incremento y no se atribuye precisión mecánica.

## Conservación

46/52 tablas y nueve/nueve secuencias exactas antes/después, incluida retirada de la sesión de QA. Cambios previstos: tres encabezados de fuente (reconstruir y seleccionar), tres versiones, 62 fragmentos, 62 vectores, un proceso y siete auditorías. Comparación con el respaldo R162 restaurado de nuevo en una base aislada: las otras 49 fuentes son exactas; sólo cambian los cinco campos autorizados de los tres encabezados, con revisión +2. Las 67 versiones/2.479 fragmentos/2.478 vectores/seis procesos/24 auditorías previos conservan conteos y huellas exactos. Informes, versiones, fotos, archivos originales, páginas, vocabularios, clasificaciones, propuestas, conjuntos, consultas, índices y entregas permanecen intactos.

Respaldo `.local/backups/delivery-20261025-134536` restaurado con 52 tablas/nueve secuencias exactas, SHA-256 `b194e25dd0af265b9f2808261f2bc133999190588114961e0caf17a38ffaf819`. BD final idéntica al respaldo tras la última comprobación nativa. Contenedores test-db/restore-db y scripts/dump temporales propios retirados. API/worker `0b84d89415d4` y web `e8b9d793ce0b` activos localmente; vectorizador conservado. Sin marcadores ERROR/FATAL/Unhandled/Traceback en 25 minutos de logs API/worker/web. Compilación y smoke nativo repetidos tras reforzar el descarte de respuestas tardías: filtros, comparación sin cambios, Escape y foco correctos; ninguna escritura adicional persistente. Evidencias privadas `.local/validation/r163-*`, páginas PNG y respaldos excluidos de Git/contexto Docker. Poppler avisó ausencia de fuente de pantalla Symbol; los encabezados/textos pertinentes se cotejaron visualmente. No se generaron ni modificaron PDF/Word.

## Continuación

Revisar otros formatos y las 38 fuentes pendientes, conservando comparación selectiva y versiones históricas. Investigar el vínculo de origen ausente de la copia QA antigua con evidencia, sin deducirlo sólo por OT. Zona/objeto, contradicciones y pertinencia técnica requieren etiquetas y reserva independientes. Acceso/calidad reales de Jev/OpenAI, generación eficiente, guardas, operación y análisis/3D siguen dentro del objetivo completo; este hito no los declara terminados.
