# Hito 56 · Pieza explícita desde el documento de origen

Implementado y validado localmente el 25-10-2026, America/Lima. Rama codex/flujo-informes-local; objetivo completo activo.

## Problema comprobado y corrección

OT 2215/p3 contiene el encabezado VÁSTAGO antes de las recomendaciones sobre horquilla. En OT 2200, VÁSTAGO empieza en p3 y continúa con comentarios/recomendaciones en p4 antes de TAPA PRINCIPAL. Texto y tres páginas PDF renderizadas cotejados visualmente. La ingesta anterior descartaba la pieza: esos textos podían aparecer al consultar pistón o camisa. No se dedujo una relación mecánica entre horquilla y vástago: se recuperó el encabezado literal del documento.

La nueva biblioteca de ingesta conserva rangos de párrafo/encabezado, página, política y huella del vocabulario de piezas. Sólo asigna encabezados explícitos en mayúsculas que comienzan por alias configurados en PostgreSQL; no contiene reglas por OT. Continúa sólo entre páginas consecutivas del mismo documento. Página ausente, hash/offset/texto discrepantes, cabecera desconocida/ambigua o formato no reconocido dejan la pieza sin identificar; encabezados con mayúsculas mixtas cortan el arrastre sin asignar. Trabajos/conclusiones generales no heredan la última pieza. Negaciones, cifras, etapas y texto literal conservados; rangos expresados en puntos de código Unicode.

La biblioteca de textos frecuentes mantiene su salida/IDs/frecuencias anteriores. Las partes literales se extraen con el mismo criterio; los rangos nuevos se usan sólo para asociar el documento a la ingesta. El caso de retornos de carro internos queda cubierto como compatibilidad.

## Administrar una fuente sin rehacer todo

Fuentes → Actualizar piezas muestra comparación previa sin escrituras ni modelos. Cancelar conserva tablas/secuencias. Reconstruir exige revisión esperada y huella del preview; recalcula bajo bloqueo de fuente y vocabulario, rechaza cambios concurrentes y guarda otra versión sin habilitarla. No toca otras fuentes ni ejecuta embeddings por sí solo. Una reconstrucción idéntica no crea versión; el diálogo muestra Cerrar. Sólo admite corpus con origen existente y hash original coincidente; no rutas arbitrarias ni edición del PDF. Habilitar y Vectorizar pendientes siguen siendo pasos explícitos existentes.

Las futuras sincronizaciones completas usan el mismo constructor. Esto no migra automáticamente las 41 fuentes históricas restantes ni las habilita. Los contextos/propuestas/índices y versiones anteriores permanecen inmutables; el uso nuevo revalida fuentes actuales y la procedencia aplicada mantiene sus reglas históricas. No hay cambios de motor de alcance ni reglas por cliente/color.

## SDD/TDD y operación real

[SDD R162](../specs/030-madurez-asistencia-segura.md#r162--componente-explícito-del-documento-en-la-ingesta) previo al código. Rojo: componente undefined en vez de VÁSTAGO y endpoint preview ausente. Pruebas aisladas de misma página/continuación/salto/documento/encabezado desconocido/etapas/número de parte/Unicode/offset/hash/igual texto en piezas distintas; preview protegido sin mutar BD/secuencias ni llamar modelos; CAS/huella/configuración cambiada, idempotencia, versiones antiguas y otras fuentes intactas. Sólo PostgreSQL hpi_test tmpfs nuevo/retirado.

Prueba nativa: preview de OT 2215 cancelado, huellas iguales excepto sesión QA; después reconstrucción selectiva de OT 2215 y OT 2200 con nueva versión sin seleccionar y cero vectores actuales. Vectorización local: 99 fragmentos, 34 vectores reutilizados y 65 solicitudes de vectorización; job completed. Habilitación posterior con nota explícita: metadatos cotejados por encabezados y uso sólo como antecedente, cada aplicación pendiente de revisión técnica. Los 34 textos generales no se asignaron a una pieza para llenar huecos.

Dos fuentes/99 fragmentos: **65 con pieza explícita y 34 sin identificar**. Biblioteca de textos frecuentes: 1.035 entradas y huella 37061a9587212450640603df36984e829fc2f00978c04db3d7c6f79b5a5abffb, igual a la implementación anterior. No se generaron diagnósticos, colores, etiquetas técnicas ni propuestas nuevas durante estas consultas.

## Comparación reproducible

Pistón de INF-000014/OT 2321/V1 y Camisa de INF-000044/OT 2325/V1: las nuevas consultas ya excluyen las recomendaciones de vástago de estas dos fuentes. En pistón desaparece la recomendación de horquilla de OT 2215; en camisa desaparecen las dos recomendaciones de horquilla/ojo de OT 2200 que antes ocupaban lugares 2/3. Los reemplazos de otras fuentes continúan pendientes de revisión de zona/aplicabilidad. INF-000014 muestra Origen sin vincular: no se afirma exclusión documental en esa copia antigua; OT 2325 sí excluye su documento. No se corrigió ni inventó el vínculo durante el ensayo.

[Comparador SELECT-only](../harness/compare-corpus-piece-metadata.mjs) repite los dos contextos de R161 con las mismas consultas, vectores y orden archivados. Modifica sólo metadatos nuevos no ambiguos, sin guardar el resultado como contexto. Descartes de alcance 3→6 y 1→4; en ambos cambia el resultado como en la consulta nueva. Esto aísla la corrección de metadatos del cambio de embeddings; no mide precisión mecánica.

Consulta nueva OT 2325 reabierta tras recarga y descarga idéntica. Auditorías de búsquedas antiguas desde índices/vectores congelados, sin corpus actual ni modelos. [Auditor documental](../harness/audit-corpus-piece-scope.mjs) reconstruye manifiestos/chunks/rangos y texto de embedding con el vocabulario histórico correspondiente. No reescribe etiquetas ni usa Reserva para ajustar. Evidencia privada .local/validation/r162-*.

## Límites

Sólo dos fuentes reconstruidas, con asociación por estructura textual reconocible. Trabajos/conclusiones generales, encabezados no reconocidos, relaciones entre piezas y zona/objeto específicos siguen sin deducirse. Mostrar una referencia no la aprueba. La recuperación semántica puede proponer alternativas de otras acciones; no se atribuye equivalencia, precisión ni calibración. La captura de encabezados no reemplaza extracción geométrica/OCR ni revisión técnica independiente.

Jev/OpenAI reales, calidad de generación/guardas y demás frentes siguen pendientes de configuración explícita/evaluación independiente. Sin claves creadas, llamadas externas ni compositor/Word/PDF nuevos. Los datos del informe y fotografías no se editaron. Se detectó el vínculo de origen ausente de una copia QA antigua; se deja para revisar con evidencia, sin asignarlo por el número de OT.

Resultado final: **345/345 pruebas** aisladas y API/tres entradas web compiladas. Ajuste conservador de encabezados con mayúsculas mixtas y Cerrar cuando no hay cambios incluido en la regresión final; fuentes reconstruidas reproducibles tras activar esa imagen. Ventana móvil 391×844 dentro del viewport (ancho 391/391, top 0/bottom844), cierre y sesión/pestaña QA retirados, viewport restablecido. Consola sin advertencias/errores observados. Emulación, no prueba de teléfono real.

Las dos consultas nuevas tienen exactamente los mismos inputs y texto vectorizado que R161: 3.067/3.249 bytes de paquete, 30/44 tokens del vectorizador local. Sus JSON se repitieron sin modelos; nueva descarga de OT 2325 tras recarga idéntica. Auditorías sin fallos: 26 búsquedas/ocho índices/2.723 miembros; siete contextos/dos perfiles/una abstención/17 referencias de intención; 12 propuestas/tres subconjuntos/32 párrafos y tres conjuntos/86 casos/diez grupos sin etiquetas técnicas.

Conservación: **44/52 tablas y nueve secuencias idénticas**. Sólo dos cabeceras de fuentes con revisión 1→3 (reconstrucción/habilitación), dos versiones 65→67,99 fragmentos 2380→2479 y99 vectores 2379→2478, un job 5→6/cinco auditorías 19→24, dos contextos 84→86 y dos índices 6→8. Las filas anteriores de las siete tablas de anexos conservan su huella exacta: 5 jobs/2.380 fragmentos/84 contextos/2.379 vectores/19 auditorías/65 versiones/seis índices. Informes, fotos, documentos, corpus original/páginas, vocabularios, clasificación, propuestas, conjuntos y entregas intactos. Sesiones de acceso idénticas tras retirar QA. No se recalcularon diagnósticos ni se usó Reserva.

Respaldo `.local/backups/delivery-20261025-131007` restaurado con 52 tablas/nueve secuencias idénticas, SHA-256 `b063f8d86df560a8b8227d0abab5ce91be63fdcd7de7c32507c71d0deba01e52`; BD final igual. Temporales propios/restore-db/test-db retirados. API/worker `0c91626ab942489422812f36845d08cb49b08e0f63df50fa8f490f0de0a322aa`, web `434bab17fc02c299a86563c759116405bc615f4a6f48691e7788518aaadc4bc6`; vectorizador conservado, sólo local. Sin ERROR/FATAL/Unhandled/Traceback observados en 20 minutos de logs API/worker/web. Consulta manual de lectura por columna heading inexistente corregida tras inspeccionar el esquema; Python sin fitz se sustituyó por Poppler disponible. Aviso Symbol en rasterización, páginas cotejadas visualmente; no errores de producto atribuidos a estas herramientas. Sin fusión/despliegue externo, datos/secretos/evidencia/respaldos privados fuera de Git/Docker.
