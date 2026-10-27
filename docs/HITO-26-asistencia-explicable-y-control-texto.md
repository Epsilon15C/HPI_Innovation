# Hito 26 · Asistencia explicable y primera capa de control de texto

24-10-2026, America/Lima. Primer incremento del [objetivo completo de madurez](../specs/030-madurez-asistencia-segura.md), R129–R130. Objetivo general activo: no se considera terminado el producto por este incremento.

## Implementado y activado localmente

- Revisar propuesta junto al semáforo del visor y junto a las recomendaciones de cada componente. Consulta bajo demanda la ejecución guardada, muestra cada cláusula y diferencia referencia insuficiente de margen insuficiente. Ver referencia abre cita, documento/página, similitud y separación. No son probabilidades ni aprobación técnica.
- Diagnósticos por cláusula en PostgreSQL con candidato/alternativa, motivo, perfil y configuración. Formato nuevo `semantic-local-v1.audit-v1`; conserva el cálculo semántico y la configuración 2 de 50 ejemplos. Ejecuciones históricas sin detalle permanecen inmutables; se informa que requieren una ejecución nueva para tenerlo.
- Caché por entrada/configuración/formato/perfil exactos antes de vectorizar. Estado del modelo comprobado antes de reutilizar. Vectores de ejemplos compartidos por instancia del adaptador/perfil/textos con un máximo de cuatro entradas; errores/perfiles cambiados no se cachean. Modificar texto oculta inmediatamente un detalle antiguo. Corregir niveles manualmente no puede conservar atribución falsa a la ejecución: API rechaza esa combinación.
- Detector `text-guard-v1`: señales conocidas de cambio de rol, ignorar instrucciones, exfiltrar secretos, ejecutar comandos y forzar clasificaciones. Normaliza Unicode e invisibles; limita entrada. Una señal abstiene el objetivo y sus puntos antes de enviar el texto al vectorizador. La observación también se revisa aunque exista una recomendación normal; ejemplos contaminados se rechazan.
- RAG: importación contaminada queda deshabilitada/en cuarentena; búsqueda y resolución revalidan texto/metadatos para cubrir datos previos al detector. Una consulta con señales se rechaza para revisión. Se conserva el original: no se borran ni ejecutan instrucciones encontradas en documentos.

No se conectó un modelo generativo ni un proveedor de decisiones externo. Jev y OpenAI Decisions están investigados, no comparados mediante llamadas reales. No hay claves configuradas para esos servicios en este entorno. Los formatos, umbrales y etiquetas industriales siguen pendientes de evaluación de calidad; no se afirma protección universal contra inyecciones.

## Evidencia

TDD con tres fallos de comportamiento iniciales (detalle ausente, ataque clasificado y fuente contaminada considerada válida) → **175/175 aprobadas**, base `test-db` nueva en tmpfs y separada de trabajo. Se corrigió una fixture de empate: coseno 0,707 representaba baja similitud, no margen insuficiente. La fixture final usa dos clases próximas y supera el mínimo de similitud para probar la abstención por margen.

Incluye consulta protegida, detalle persistido, caché sin nuevas llamadas de embedding, reutilización de ejemplos entre informes, modelo caído/cambiado, integridad de niveles vinculados, guardas de observación/recomendación/puntos, Unicode, entradas mecánicas permitidas, cuarentena y bloqueo de recuperación/resolución heredadas. Pruebas negativas sólo en la BD efímera. API y las tres entradas web compilan en Docker. API y rag-worker activos con la misma imagen SHA-256 `2df26a3d8a022cc9b172956f2519f7102328e6d3ed0d0bea4f14ca048c156513`.

Prueba real en copia de OT 2325, **INF-000030 V1**, guardada Borrador con ejecución/vínculo propios. Camisa continúa pendiente por «Planear asiento de toma y cara de contacto.»; visor muestra candidato/alternativa próximos, referencia de OT 2189 página 3 y margen aproximado 0,005 frente a 0,025. Vástago mixto y tapa/pistón amarillos conservados. No se modificaron entregas previas. El origen de la cita corresponde a la configuración exacta de esa ejecución.

Por UI: editar temporalmente una recomendación ocultó la propuesta antigua y mostró un mensaje accionable; restaurar el texto recuperó su referencia. Guardar y volver desde Guardados recuperó el detalle sin nueva clasificación. Vista de componente y visor comprobados; 391 px: apartado de 332 px, sin desbordamiento (scrollWidth/clientWidth 330/330), diálogo 391/391. Vista del cliente recargada sin sesión de trabajador: cero controles internos Revisar propuesta. Se restableció el viewport y se cerró la sesión de prueba.

Prueba de ejecución local: misma entrada devuelve mismo ID con `reused=true`; control adversario devuelve `unsafe_text`, niveles vacíos y perfil `no-text` (texto sin vectorizar). Un ejemplo QA explícito de instrucciones queda en cuarentena y deshabilitado en el panel administrativo. Revisión local de 1.892 fragmentos recuperables: una señal, correspondiente a ese control manual; cero fragmentos del corpus técnico marcados. Esto no mide una tasa de detección frente a ataques desconocidos ni demuestra ausencia de falsos negativos.

Docker Desktop estaba cerrado al iniciar las pruebas. Se comprobó ausencia de proceso/pipe y se inició la instalación existente; motor operativo y servicios saludables antes de ejecutar la base desechable. No se borraron volúmenes ni bases de trabajo.

Respaldos previo `delivery-20261024-230707` y final `delivery-20261024-231600`, restaurados en base efímera: 40 tablas/7 secuencias idénticas a cada origen. Evidencias privadas `.local/validation/maturity-*`: rojo/verde/build, consulta real, control/cuarentena, corpus, captura y prueba móvil. El dump incluye diagnósticos, referencias, copia y fuente QA deshabilitada. No hubo cambio de composición PDF/Word y no se repitió un cotejo completo de exportaciones.

## Próximos frentes del objetivo

Jev 1.14 y OpenAI Decisions beta están identificados en sus fuentes oficiales, enlazadas en el SDD. Evaluar con el mismo conjunto versionado y etiquetas revisadas: categorías/probabilidades/abstención, guardas, latencia y consumo real. Jev/Decisions sirven para decisiones acotadas; Responses con salida estructurada para redacción; PDF/Word siguen componiéndose localmente con la plantilla. Preparar contexto mínimo por sección, deduplicación, presupuestos y registro de tokens antes de activar generación.

Continuar revisión humana/correcciones, análisis operativo enlazado con piezas/fotos/3D, perfiles de acceso y despliegue replicable. Observación de UX pendiente de investigar: Crear copia mostró EV-2332, también presente en otro guardado; los UUID/INF son distintos y no hubo sobrescritura. Revisar la identificación visible al unificar borradores y guardados, sin renumerar históricos silenciosamente.
