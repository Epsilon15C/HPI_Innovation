# Hito 41 · Recuperación fuera del documento de origen

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R147](../specs/030-madurez-asistencia-segura.md). El objetivo completo de madurez sigue activo.

## Uso

En **Administración → Probar búsqueda → Desde informe**, buscar por INF/OT y elegir una ficha, pieza y sección. **Probar recuperación** usa los textos de esa versión y muestra referencias con fuente, página y similitud. **Textos de V…** permite consultar la entrada. No aplica, genera, guarda ni finaliza el informe; no cambia colores o entregas.

**Consultas recientes** conserva las diez últimas de la ficha. Reabrir una consulta lee su contexto guardado y no repite el embedding. Su identidad muestra la versión y pieza consultadas, aunque después cambie el informe. Texto libre conserva la búsqueda anterior. Si la búsqueda no devuelve fichas, limpia la selección anterior; no elige otra automáticamente. El índice limita a cincuenta coincidencias y pide delimitar por INF/OT si hay más.

Las respuestas del selector incluyen sólo metadatos y textos proyectados. No descargan fotos, recetas, encabezados completos de clientes ni snapshots enteros. La prueba exige sesión de trabajador y clave administrativa, resuelve el contenido en servidor y verifica la revisión esperada al iniciar. Una edición posterior no convierte el resultado en una evaluación de la versión nueva.

El panel identifica **Documento de origen excluido** cuando conoce su vínculo. Si falta, indica que sólo excluye el informe guardado. No deduce identidad documental por OT/nombre de archivo. Una sección sin observación suficiente no provoca una búsqueda fallida: muestra el motivo y deja elegir otra sección. Conclusiones puede usar la recomendación cuando no hay observación. El servidor conserva los límites y rechazos, sin truncar una ficha para hacerla pasar.

## Control de procedencia

La inspección inicial encontró dos referencias del documento original entre veintiún contextos históricos. El filtro anterior sólo excluía el ID guardado. Ahora el servidor resuelve el documento desde `sourceId` de la ficha y el `documentSourceId` del borrador cuando se declara. Excluye el hash original, referencias con ese hash y textos vinculados mediante copias guardadas. Comprueba también la versión inmutable indicada por el fragmento y su hash de snapshot si existe: cambiar el origen actual de una copia no vuelve elegible su texto indexado anterior.

El filtro se aplica antes de ordenar y limitar candidatos. Se reutiliza en búsqueda directa vinculada a un informe, contexto, preparación/resolución de propuestas y aplicación literal vinculada al contexto. Resolver un literal comprueba ID/versión/modelo, huella del paquete, texto, origen y alcance actuales. La resolución heredada sin contexto sigue disponible para las búsquedas libres anteriores; no se le atribuye la procedencia nueva.

El contexto inmutable conserva alcance, documentos/huellas resueltos y vínculos ausentes. El paquete y el proveedor reciben sólo la huella del alcance. Cambiar el origen del borrador invalida solicitudes/selecciones pendientes. Se conservan los contextos y procedencias anteriores. No se reescribió corpus, fuente, aprendizaje ni informe, ni se habilitó un proveedor externo. Sin migración o tabla nueva.

## Evidencia

- SDD previo y rojo de cuatro candidatos del mismo origen/copia, API administrativa ausente, resolución literal no vinculada y copia que cambió de origen después de indexarse. **252/252 pruebas** en PostgreSQL `hpi_test` nuevo, tmpfs y retirado. API y tres entradas web compiladas en Docker. Compatibilidad histórica, 401/404/409, adulteración, origen inexistente antes de embeddings, proyección sin fotos, ambas secciones y reapertura sin nuevo embedding comprobados.
- Lote real: **28 combinaciones** en catorce piezas de OT 2325/2333/2349. Dos recomendaciones carecen de observación suficiente; se registran como entrada insuficiente. Las otras **26 consultas** devuelven **78 referencias**, ninguna del hash de origen, y se reabren exactamente. Un perfil local; máximo **3.353/6.000 bytes** por paquete. Sin etiquetas técnicas revisadas, la exactitud permanece `null`.
- Proyecciones de INF-000030 V14, INF-000023 V6 e INF-000022 V6: **1.252, 1.687 y 1.712 bytes** de JSON, respectivamente, sin fotos. Latencia HTTP local del POST en las veintiséis consultas: mediana **108 ms** y p95 por rango más próximo **164 ms**, antes del GET de reapertura. Muestra pequeña con modelo ya preparado, sin concurrencia ni prueba de capacidad/SLA; no extrapolar a nube.
- UI real: OT 2333 recomendaciones, OT 2349 conclusiones, remonte del panel/reapertura del contexto, búsqueda sin coincidencias y ficha sin origen vinculado con aviso correcto. Escritorio y 391 px: documento 376 px y resultado 316/316, sin desbordamiento horizontal. Texto libre conserva cinco resultados con los filtros probados. Versión final bloquea la recomendación sin observación de Tapa en OT 2325 y permite consultar sus conclusiones desde la recomendación existente.
- Ficha del trabajador: búsqueda contextual nueva, aplicación literal con `contextId` y Deshacer comprobados. No se guardó la prueba. Se recuperó V14 desde Guardados, conservando una copia local previa para restaurar también los estados derivados; la ficha vuelve a su texto/estado anterior. Sesiones/pestañas QA cerradas, viewport restablecido y consola final sin errores/advertencias observados.
- Auditoría agregada: **56 contextos**, veintiuno legados y treinta y cinco nuevos con alcance; treinta y cuatro tienen documento vinculado y uno sólo exclusión de informe. **105 referencias** nuevas, cero coincidencias actuales de origen y cero fuentes actualmente no disponibles. Se conservan las consultas exploratorias y el intento inicial del lote que llegó a una pieza vacía. Los dos emparejamientos históricos permanecen como antecedente, sin reescritura.
- **46/47 tablas** y las **siete secuencias** mantienen sus huellas. Sólo `rag_contexts` pasa 21→56; la huella de las veintiuna filas anteriores coincide exactamente con el respaldo previo restaurado. Informes/versiones, fotos, estados, puntos, recetas, archivos Word/PDF, entregas, corpus, modelos, vectores y muestras de aprendizaje permanecen iguales. No se exportaron documentos nuevos en este incremento.
- Respaldo `delivery-20261025-063212` restaurado en tmpfs: **47 tablas/7 secuencias idénticas**, dump SHA-256 `abd26ebdec335bd9d4ebbef5c71b6b152f32237fc533efce249ca82039c54dfb`. API/worker `1bc2eb37856e`, web `46ae80eccdae` activos localmente. Sin ERROR/FATAL observados desde la activación final. Una consulta diagnóstica inicial de esta sesión usó un cast incorrecto y se corrigió; no fue una escritura ni un fallo del flujo de la app.

Evidencia privada en `.local/validation/rag-origin-*` y respaldos en `.local/backups/`, fuera de Git. [Auditoría genérica de lectura](../harness/audit-rag-origins.sql), sin IDs ni reglas por OT:

```powershell
Get-Content harness/audit-rag-origins.sql -Raw | docker compose exec -T db psql -X -qAt -v ON_ERROR_STOP=1 -U hpi_local -d hpi_local
```

## Límites y continuación

Excluir el origen no demuestra pertinencia técnica ni independencia estadística. Otros documentos pueden repetir el mismo texto o contener afirmaciones que no corresponden a la pieza. La similitud no es probabilidad de acierto; no hay nuevas etiquetas técnicas, calibración o comparación real Jev/OpenAI. Las fuentes siguen pendientes de revisión. El índice y los criterios pueden cambiar después de una consulta; su contexto conserva la evidencia devuelta, sin prometer reproducir todo el orden contra un corpus futuro.

La prueba del trabajador dejó una fricción concreta: Deshacer revierte el texto, pero las propuestas de semáforo invalidadas por esa edición siguen pendientes. La QA recuperó el snapshot guardado para dejar el borrador limpio. Siguiente mejora: conservar/restaurar con guardas el estado derivado previo cuando se recupere exactamente la misma entrada, sin recalcular ni restaurar si hubo cambios posteriores. Después, facilitar juicios de pertinencia sobre contextos guardados para medir recuperación antes de automatizar más aplicación.

La guarda local v2 y sus omisiones conocidas permanecen sin reajuste. La exclusión documental es otro control de calidad, no un detector infalible de instrucciones. Continúan otras secciones RAG/generación, uso de tokens y proveedores reales, cotejo auxiliar, operación y análisis/3D del objetivo completo. Sin fusión ni despliegue externo.
