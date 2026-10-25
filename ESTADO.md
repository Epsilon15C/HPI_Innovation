# Estado HPI · flujo local

## Objetivo

Pedido vigente: 19-10-2026, America/Lima. Crear clon y rama de desarrollo; analizar y conservar TypeScript/PostgreSQL; usar SDD (desarrollo guiado por especificación) y TDD (pruebas antes del código); levantar con Docker el flujo azul del diagrama. Poblar datos iniciales desde informes reales y guardar detalles verdes en JSON para evaluación futura de modelos.

## Pendientes

Último pedido: relleno con clics, orientación por defecto para ocupar más área, controles debajo de las imágenes y Finalizado en guardados con edición bloqueada hasta Volver a editar. R44–R47 detallan el frente vigente.

- [x] R44/R46: giro manual, ampliación hasta 300% y automático por defecto según área máxima. Guardar dimensiones, giro y modo automático/manual sin reescribir imágenes. Carga nueva vertical gira a 90° sin pulsar Acomodar; elección manual 0° persiste al recargar. Controles fuera de las 24 fotos, sin franja blanca superpuesta. [Captura](.local/validation/fotos-controles-fuera.jpg) y [visor](.local/validation/giro-fotografia-ampliada.jpg).
- [x] R45: biblioteca desde corpus PostgreSQL para comentarios, recomendaciones, trabajos y conclusiones, con búsqueda, clic y Deshacer. Texto manual conservado, duplicados bloqueados y cuatro campos probados. Separar secciones/títulos/firmas, conservar negaciones y cifras negativas. Sin IA ni diagnóstico automático. [Prueba UI](.local/validation/quick-text-ui-check.json).
- [x] R47: Finalizar/Volver a editar con una confirmación Aceptar/Cancelar, versión esperada e historial. Backend rechaza PUT 423 sobre Finalizado; reapertura explícita permite editar. Cancelar cierre conserva Borrador; Escape al reabrir conserva lector cerrado. Abrir desde Evaluaciones también respeta lectura, sin campos ni Guardar. [Prueba UI](.local/validation/finalization-ui-check.json), [listado](.local/validation/guardados-finalizado.jpg). Verificación final del ancho: tabla de 666 px sin desplazamiento horizontal, identificación y acciones visibles; [medidas](.local/validation/saved-layout-check.json).
- [x] EV-2326: caso visual cerrado en versión 7, con 24 fotos de 24 informes, 11 giros de 90°, tres hojas de ocho y trece hojas totales. Descargar desde Finalizado conserva formato/orientación; tres hojas fotográficas renderizadas e inspeccionadas. SQL de sólo lectura confirmó versiones 1–7, cierre/reapertura y que las imágenes guardadas conservan exactamente los datos de versión 1. [Métricas finales](.local/validation/final-images-ui-check.json) y [PDF comprobado](.local/validation/varied-report-photos/final-pdf-check.json). EV-2324/EV-2325 siguen Borrador; sin aprobación técnica ni emisión.
- [x] SDD/TDD: fallos previos en `photo-quick-text-red.txt`, `photo-default-red.txt`, `text-sections-red.txt` y `report-finalization-red.txt`; ejecución final limpia en hpi_test: **61 pruebas aprobadas, 0 fallidas**. Ambas entradas frontend y backend compilan en Docker. [Evidencia consolidada](.local/validation/final-flow-green.txt).
- [x] R43: aviso superior de conexión retirado, junto con su sondeo visual periódico. Compilación de ambas entradas y ausencia en navegador verificadas.
- [x] Nuevas pruebas desde cero en EV-2326: seleccionar OT existente, identificar como prueba visual, subir por selector 24 fotos de 24 informes distintos (6 verticales, 6 casi cuadradas, 6 panorámicas, 6 horizontales). Casos UI de 2/8/9/24 fotos producen 2, 8, 8+1 y 8+8+8 por hojas fotográficas. Datos, máximos de marco y pie comprobados en [casos](.local/validation/varied-report-photos/ui-cases.json); fuentes/hashes en [selección](.local/validation/varied-report-photos/selected.json). Guardado confirmado; PDF de trece hojas descargado y renderizado, una hoja mixta inspeccionada. Borrador visual sin diagnóstico técnico; resto de secciones no rellenadas. Ese fue el estado anterior al giro/cierre; la validación final R44–R47 figura arriba.

Pedido vigente posterior a las 19:44: sustituir el cierre de validación/revisión por un botón Ver reporte completo al final de la parte 4, sin quinta sección; guardar informes para edición/descarga y probar proporción/paginación con más imágenes. Cotejar el cuadro de repuestos con el original, donde es compacto.

Última precisión: limitar a ocho fotos por hoja, recuadros horizontales con tamaño máximo y distribución estética de proporciones distintas. R42 sustituye el tamaño grande y el reparto de seis usados en la primera prueba R41.

- [x] R42: retícula de dos columnas/cuatro filas, recuadros de 250 × 140 puntos como máximo, márgenes uniformes e imagen completa centrada sin recorte/deformación/giro. Pocas fotos no crecen. Prueba de 1/2/4/8/9/12/17 fotos conserva orden, no modifica datos y no invade el pie. La regresión falló primero en `eight-photos-red.txt`; en aquel momento pasaron **54 pruebas**; resultado actual de 61 en `final-flow-green.txt`.
- [x] UI: copia EV-2325 con catorce fotos en el grupo de distribución, ocho más seis; añade panorámica y casi cuadrada del mismo informe, etiquetadas sólo para composición, sin asociarlas técnicamente a camisa. Veintidós fotos de piezas más llegada, diez hojas. Guardado con revisión 2 confirmado en la app. [Retícula](.local/validation/eight-photos-ui-metrics.json) y [procedencia](.local/validation/mixed-size-photos/provenance.json). La distribución previa de doce fotos/once hojas se conserva como antecedente.

- [x] R39: cuatro secciones y acción Ver reporte completo tras la parte 4, sin quinta validación ni envío a revisión. Guardar/ver/descargar borradores incompletos conserva avisos y no aprueba. Lector con Guardar informe, Descargar PDF, Volver a editar e Informes guardados.
- [x] R40: ficha y fotos guardadas explícitamente en PostgreSQL, versión esperada, hash, idempotencia y versiones anteriores. Recuperación mediante listado desde BD y edición comprobadas tras recarga. EV-2324 conserva trece fotos/nueve hojas y COT-000001; copia EV-2325 guarda identificación editada y COT-000002. [Listado](.local/validation/informes-guardados.jpg).
- [x] R41: cuadro de repuestos compacto, altura según filas (87,7 puntos para dos filas), tabla centrada de 408 puntos y continuación para muchas filas. EV-2325: doce fotos de camisa, dos hojas de seis y comentarios en continuación; veinte fotos de piezas más una de llegada, once hojas. Ocho fotos cargadas por selector son repeticiones declaradas para distribución, sin evidencia técnica nueva. [Métricas](.local/validation/more-photos-ui-metrics.json), [captura](.local/validation/doce-fotos-reporte-completo.jpg) y [cuadro](.local/validation/repuestos-cuadro-compacto.jpg).
- [x] Descargar desde la app los dos PDF y reabrir/verificar: nueve y once páginas A4, fotos proporcionales, texto de comentarios a 12 puntos, cuadro compacto y formato coincidente con el preview. [Comprobación PDF](.local/validation/saved-flow-pdf-check.json). Salida rasterizada, datos editables en la ficha; DOCX heredado pendiente.

Frente vigente 19-10-2026, America/Lima: formato original dentro del preview, todas las secciones desplegables con Siguiente manual y mini resumen, control dimensional dinámico, selector OT desde BD, datos reales de clientes y cotización correlativa. Repetir desde Nueva evaluación con datos/fotos de OT 2321. Esta precisión sustituye las pruebas simuladas y el avance automático al salir del campo.

Precisión vigente del mismo frente: Bryan se refiere a ocultar la **barra lateral izquierda**, con el botón dentro de esa barra y su recuperación arriba a la izquierda. Control independiente del preview derecho; retirar botón flotante inferior derecho. Continuar la prueba real y añadir diccionario de valores repetidos desde las OT.

Última precisión, 19:44: revisar vacíos y letra pequeña. Comentarios y recomendaciones deben verse más grandes y mantener ese tamaño cuando haya varios párrafos; no resolver sólo con zoom.

- [x] R37: lector amplio al 100% de A4, Hoja completa/Ancho/zoom hasta 200%, desplazamiento interno y cierre accesible. Al cambiar página vuelve al inicio. Medidas a 8,04 puntos cotejados en la fuente, sin reducción a 5,25; un literal largo pasa completo a continuación con *. Aviso de conclusiones vacías fuera de la hoja. [Auditoría](.local/validation/source-font-audit.json).
- [x] R38: comentarios y recomendaciones a 12 puntos e interlineado 16, con ajuste de líneas y continuación en nuevas hojas sin achicar. Regresión con 180 párrafos de comentario y 90 de recomendación conserva cada carácter, orden, fotos y límite de pie. Caso real mantiene nueve hojas/13 fotos. [Captura final](.local/validation/comentarios-recomendaciones-12pt.jpg) y [validación](.local/validation/readability-test.json). Datos del informe conservados durante este ajuste.

- [x] R35: ocultar por completo la barra izquierda y recuperarla; foco accesible y estado conservado al cambiar sección/página. Preview independiente; editor de 1.039 px con ambos ocultos, sin desbordamiento. [Captura](.local/validation/barra-izquierda-oculta.jpg).
- [x] R36: diccionario PostgreSQL de 118 entradas iniciales desde 43 OT: 15 marcas, 31 modelos de componente, 32 de máquina, 24 descripciones y 16 aplicaciones. Búsqueda, escritura libre, alta explícita y modelos filtrados por marca/tipo. Conservar procedencia/frecuencia; sin equiparar alias técnicos por suposición. [Captura](.local/validation/diccionario-y-barra-izquierda.jpg).
- [x] Continuar EV-2324: selección CATERPILLAR/CAT D8T, cierre del desplegable, Siguiente manual, 30 lecturas, dos repuestos/cinco trabajos y bloqueo por conclusión vacía. Guardar/recargar conserva 13 fotos/nueve hojas, fecha y cotización. Corregir ampliación para que su botón de cierre quede sobre las barras y devuelva el foco. [Evidencia](.local/validation/catalog-sidebar-test.json).

- [x] Implementar R20–R23/R26: hojas originales, paginación TypeScript, fotos sin máximo de seis, control dimensional editable y botones Mostrar/Ocultar/Ampliar.
- [x] Tabla maestra PostgreSQL con 43 OT: selector con búsqueda, OT/nombre y cliente/equipo, autocompletado de cabecera y Deshacer sin modal.
- [x] Completar desde las fuentes: 43 cabeceras con cliente, 40 contactos, 37 guías y 22 referencias. Conservar offsets de página 1; no usar pie HPI como dato del cliente.
- [x] Cotización local correlativa PostgreSQL, reserva idempotente por borrador y concurrencia comprobada. Referencia externa separada.
- [x] JSON RAG privado de 43 documentos/286 páginas y 476 bloques literales; dataset de imágenes con JSON/CSV, procedencia, copias y candidatos multilabel pendientes de verificación visual.
- [x] Repetir desde Nueva evaluación: EV-2324 / OT 2321, 13 fotos subidas por selector, cuatro piezas, 30 casillas dimensionales literales (20 numéricas, sin unidades inferidas), dos repuestos y cinco trabajos. Guardar y recargar conserva datos, fotos y COT-000001. [Evidencia de UI](.local/validation/manual-real-ot2321.json).
- [x] Corregir pérdida de fotos al escribir durante la carga: actualizaciones funcionales sobre el estado más reciente. Regresión de dominio y repetición de la carga simultánea aprobadas.
- [x] Quitar «Editable» de títulos; apartado Sugerencias IA vacío, preparado para aplicar/deshacer por campo, con Gemini desactivado.
- [x] R34: retirar referencias visibles a CONTEXTO 1.md, puntos de documentos, códigos D-HPI y etiqueta Bloque 3 Oficial. Usar instrucciones breves; conservar código del formato y avisos funcionales. Compilación de ambas entradas aprobada y ficha EV-2324 comprobada en navegador, sin referencias internas. [Captura](.local/validation/textos-sin-referencias-internas.jpg). Actualizado este ajuste: 19-10-2026 19:15, America/Lima (UTC−05:00).
- [x] Compactar campos/textos cortos: dos columnas con preview y tres al ocultarlo, medidas a 1134 px sin desbordamiento. [Captura](.local/validation/ot2321-final-compact.jpg).
- [x] Calendario de clics R32 y regla temporal R33: Perú UTC−05:00 / America/Lima. Mes actual, Hoy, cambio de mes, selección explícita, actualización del preview y elección OT sin sustituir la fecha verificados en UI. PostgreSQL y Node reportan America/Lima. [Captura](.local/validation/ot2321-calendar-peru.jpg).

- [x] Clon independiente desde f90e498, sin enlaces físicos, rama `codex/flujo-informes-local` y remoto original.
- [x] [SDD](specs/001-flujo-local.md), [contrato JSON](specs/report-content.schema.json), decisiones y pruebas trazables.
- [x] Migración y carga idempotente: 43 fuentes, 286 páginas, 1.837 recursos de imagen y 471 bloques literales. 989 imágenes preseleccionadas por tamaño, sin clasificación técnica.
- [x] Prototipo en `/local.html`: importación JSON mapeada, alta manual, componentes, fotos, lecturas, formato/gráfico, guardado con revisión y exportación HTML/JSON pendiente de aprobación.
- [x] Corpus verde privado `.local/data/corpus-green-v1.json`, sin IA ni embeddings.
- [x] Docker activo y pruebas contra `hpi_test`; respaldo PostgreSQL restaurado en otra base y conteos iguales.
- [x] Cinco skills locales instaladas en `.agents/skills/`, con logo/paleta en `brand/`; validador oficial de skills aprobado.
- [x] Guardar y cotejar por SHA-256 la [imagen original de Bryan](specs/references/flujo-azul-verde.png); [mapa de bloques](specs/references/flujo-azul-verde.md) enlazado desde skills.
- [x] Desactivar Gemini, ignorar claves heredadas y devolver `AI_DISABLED` en rutas IA antiguas. El modo local no las registra.
- [x] Recuperar primero la interfaz original en `/`, con Sidebar, Topbar y App conservados; después añadir sólo preview de hojas y colores en su ficha. Captura de restauración en `.local/validation/interfaz-original-restaurada.jpg`.
- [x] Añadir hojas a la derecha, ampliación, checks y estados rojo/amarillo/verde. Una edición invalida su check. Sin lecturas conserva amarillo salvo No aplica explícito. Esta revisión visual se guarda en el almacenamiento original del navegador, sin equivaler a aprobación.
- [x] Añadir nombre de OT sugerido y editable en ambas fichas; maestro OT PostgreSQL disponible desde el selector. La corrección del nombre en la ficha pertenece al informe.
- [x] Documentar ventanas flotantes Aceptar/Cancelar para aprobaciones/transiciones en R19, con pruebas de aceptación.
- [x] Persistencia integral explícita de informes/fotos en PostgreSQL desde `/`, mediante Guardar avance o Guardar informe. El navegador conserva avances sin guardar; la base conserva cada versión completa en JSONB con fotos incrustadas. `/local.html` mantiene su API propia. Normalización de archivos separada para otro frente.
- [ ] Completar jerarquía OT → tareas → informes y vínculo transaccional de la ficha. El maestro OT existe y permite varios informes; las tareas aún no están implementadas.
- [ ] Completar R19 sólo para futuras aprobaciones técnicas/emisión heredadas. R47 ya implementa ventana, persistencia e historial para cierre/reapertura de edición. El recorrido R39 no incluye validación/envío a revisión; ver, guardar y descargar no requieren confirmaciones.
- [ ] Revisar mediciones/tablas y clasificación fotográfica contra PDF, acordar formato final y contrato real ERP. La importación de archivo no verifica integración ERP.

## Último avance

Clon principal separado de `../HPI_Innovation`, donde siguen abiertos EDA y formato documental. Base inicial f90e498; rama local `codex/flujo-informes-local`; sin push. Se mantiene el stack React/Vite/TypeScript y Fastify/pg, con PostgreSQL 17 aislado. El modo local exporta HTML autónomo con logo/fotos y JSON con hash real; no integra todavía el generador DOCX heredado.

Pruebas TDD: fallos iniciales registrados antes del código de dominio, Gemini, UX, importación, páginas, maestro OT, numeración, avance manual, conservación de fecha, zona Perú y diccionario. Última ejecución completa: **61 pruebas aprobadas, 0 fallidas** en `.local/validation/integration.txt` y `final-flow-green.txt`; incluye diez fotos por componente, textos largos, carga de fotos con edición simultánea, cotización concurrente/idempotente, varias evaluaciones por OT y cambio de día a las 05:00 UTC. R36 falló primero con 404 en `catalog-red.txt`; ahora cubre alta idempotente, recarga que conserva manuales, marcadores vacíos y filtros marca/tipo sin fusionar CAT/CATERPILLAR. R37/R38 fallaron primero en `readability-red.txt` y `comments-size-red.txt`; ahora pasan con lecturas largas y letra fija para varios párrafos. R39–R41 registran fallo previo en `saved-flow-red.txt`; pasan cuatro secciones, tabla compacta/continuaciones y guardado de ficha/fotos con idempotencia, conflicto y recuperación. Compilación final de ambas interfaces comprobada en Docker. JSON/dataset: 16 pruebas aprobadas. Auditoría de maestro OT: **539 referencias literales de cabecera** verificadas contra páginas fuente, en `.local/data/work-orders-validation.json`.

Navegador real: interfaz original y sus barras recuperadas; en prototipo, abrir imagen → texto literal de p.1 de OT 2321 → preview → guardar revisión 3 → exportar → recargar conservando snapshot `13177b10-ca9c-42b1-8718-ab56951be745`. El texto usado fue «Componente llega a HPI.», presente en el original; no se inventó diagnóstico. En la ficha original se comprobó nombre sugerido, ampliación de hojas, amarillo → No aplica explícito/verde → amarillo al retirar No aplica, obligatorio rojo/check bloqueado y guardado local. A 1135 px, sin desbordamiento del documento y con Sidebar/Topbar presentes. [Captura final](.local/validation/preview-paginas-original.jpg). El DOCX heredado sigue separado; el PDF del lector actual usa la misma composición del preview.

Sin conexión ERP, inferencias, publicación, compra, reparación, mensajes ni aprobación industrial. El estado de los datos iniciales y los bloques verdes es pendiente de revisión. Los PDF y todas sus imágenes permanecen privados en `.local/`, fuera de Git y de capas Docker.

Corrección vigente del preview: Bryan aclaró que quiere el formato original **dentro de la app y actualizado al editar**. Implementado con geometría SVG/TypeScript y recursos privados extraídos de la OT 2321. Se conserva cabecera, barras, tablas, esquemas y pie; cada pieza/sección comienza en hoja nueva. La copia manual produce nueve hojas con 13 fotos, frente a seis páginas agrupadas del original. El PDF original conserva SHA-256 `04522dececd2d4eb7202c3e3a71261627b14f6af1679a6a615e560da508fd7a8`. La entrega aislada del PDF de las 17:57 queda como antecedente; no cumple por sí sola el pedido aclarado. La composición aún no está integrada con el generador DOCX/PDF heredado.

Validación actual: EV-2324 y EV-2325 quedan en Borrador. La clasificación inicial «Cilindro hidráulico simple» se conserva sin confirmación técnica. La conclusión sigue vacía, con aviso fuera de la hoja; ya no bloquea ver/guardar/descargar según R39. El bloqueo de envío a revisión registrado a las 19:34 queda como antecedente sustituido por este recorrido. Se conserva el modelo de componente escrito por el usuario, `CAT D8Tel in`, sin corregirlo por suposición. Se verificaron búsqueda por cliente/OT, Deshacer sin modal, Siguiente manual con resumen, preview por bloque, Mostrar/Ocultar y recuperación desde BD. No se aprobaron ni emitieron informes. Se conservan las fichas anteriores.

## Siguiente paso

Bryan puede revisar EV-2326 como Finalizado y usar Volver a editar para reabrirlo. EV-2324 sigue como informe real de trabajo, sin cierre ni cambios técnicos durante estas pruebas. El caso visual mezcla fotos de otras OT sólo para distribución y no es un diagnóstico. Fuera de este frente siguen tareas, futuras aprobaciones técnicas R19, contrato ERP y DOCX heredado. Estado único en esta raíz principal, comprobada con `git worktree list --porcelain`. Actualizado: 19-10-2026 20:42, America/Lima (UTC-05:00).

## Frente PR · hito 01

Pedido vigente: 19-10-2026, America/Lima. Guardar el avance en un PR desde `codex/flujo-informes-local`, con un MD detallado y las diferencias pendientes de la barra lateral original.

- [x] Comparar contra `origin/main`: Documentos fue sustituido por Informes guardados; Revisión y aprobación está oculto. Conservar la decisión de cuatro secciones; registrar recuperación como pantalla independiente y contratos R19 pendientes.
- [x] Crear [detalle del hito](docs/HITO-01-flujo-informes-local.md) con alcance, comprobaciones, arranque y límites. Corregir README desactualizado sobre PostgreSQL en la app principal.
- [x] Hito guardado en commit `100451a`; rama publicada y [PR #2](https://github.com/Epsilon15C/HPI_Innovation/pull/2) abierto en borrador contra main y adjuntado al chat. Sin fusión. Suite repetida: 61 aprobadas, 0 fallidas.

Siguiente paso de este frente: revisar el PR #2 y continuar los pendientes explícitos de navegación cuando se retomen. Actualizado: 19-10-2026 20:49, America/Lima (UTC-05:00). Código/datos de trabajo separados: `.local`, `.env` y volumen PostgreSQL no se publican.
## Frente comparación e integración de main · 21-10-2026

Pedido vigente: evaluar qué cambios de main se pueden integrar sin afectar el trabajo actual. Alcance realizado: comparación y ensayo aislado, sin incorporar cambios funcionales a la rama ni actualizar el PR.

- [x] Consultar remoto: nuestra rama sigue en `37b8a19`; main avanzó a `cc9cc05`, con 11 commits entrantes (incluidos merges) y 37 rutas modificadas.
- [x] Crear respaldo local `respaldo/hito01-antes-main-2026-10-21` en el mismo commit y ensayar merge sin commit en worktree separado. Resultado: 13 conflictos. Evidencias en `.local/validation/merge-main-2026-10-21.json` y `merge-main-2026-10-21-conflicts.patch`.
- [x] Revisar incompatibilidades de comportamiento: Word limita cada grupo a seis fotos; main añade quinto paso y elimina HistoryView; guardado/fechas/ventanas requieren adaptación al contrato PostgreSQL/Perú. Las rutas sin conflicto textual tampoco se consideran validadas.
- [x] Abortar ensayo, retirar sólo el worktree temporal y verificar que HEAD y respaldo conservan `37b8a19`. Código, base, fotos y contenedores intactos. El candidato con conflictos no se compiló ni se sometió a pruebas; las 61 del hito anterior no validan este merge.
- [x] Preparar [análisis detallado y orden recomendado](docs/ANALISIS-MERGE-MAIN-2026-10-21.md). GitHub informó PR #2 abierto en borrador con conflictos.

Siguiente acción propuesta: si se retoma la implementación, crear rama candidata desde nuestro hito, resolver manifiestos/tipos/importaciones y adaptar por bloques sin perder cuatro secciones, preview/PDF, OT/BD y Finalizado. Esta propuesta no se registra como implementación ya iniciada. Actualizado: 21-10-2026, America/Lima (UTC-05:00). Sólo el MD de análisis y este estado cambian en la carpeta de trabajo; sin commit/push de este frente.
## Frente adaptación main, Word y maestro comercial · 21-10-2026

Pedido vigente: implementar la integración analizada, incluyendo Word, OT/cotizaciones y ficha mínima de clientes. Confirmación compartida por Bryan: ERP sólo aporta nombre del cliente; los contactos/RUC se gestionan como complemento local. Validar JSON de Darwin en Descargas como frente RAG.

- [x] Integrar main cc9cc05 en candidata codex/integracion-main-ot-clientes: 13 conflictos resueltos, cuatro secciones, preview/PDF, PostgreSQL y Finalizado conservados. Alta/clonado, aviso al salir y ventana de versiones adaptados; no quinto paso.
- [x] Word desde el lector, también cerrado, sin pérdida de fotos ni giro. Plantilla/cabecera/tablas de identificación conservadas, nombres/firmas heredados vaciados. Descargas reales EV-2324 (13 fotos/nueve páginas) y EV-2326 (24 fotos/trece páginas, ocho por hoja), renderizadas e inspeccionadas. Lecturas/unidades editables; cotejo final de esquemas/geometría dimensional Word pendiente, sin cambiar PDF/preview.
- [x] Clientes/contactos mínimos, RUC opcional por formato y correo validado, CAS y snapshots. OT manual con varios boletines; vinculación cotización/cliente/contacto sin cambiar número ni snapshot al reabrir. UI guardó OT 002288 / boletín 9276 del 08-09-2026; EV-2327 v2 / COT-000004 ligado a cliente y OT, clasificación técnica pendiente. Sin inventar RUC, contactos ni atribuir planner al cliente. Fuente privada .local/references/boletin-9276-ot-002288.png.
- [x] Subagente RAG validó docs.zip de Descargas: seis JSON, 372 entradas, 284 enlaces sin huérfanos; ejemplo con códigos incompatibles y sin procedencia por registro. 742 coincidencias literales comprobadas no equivalen a aprobación. [Informe de validación](docs/VALIDACION-JSON-DARWIN-2026-10-21.md). Sin importación de diagnósticos ni activación de Gemini.
- [x] Pruebas aisladas y compilación: 64 aprobadas/0 fallidas; backend y ambas entradas frontend. UI de cliente/OT, calendario, guardado/cancelación, historial y Word. Sin desbordamiento a 1265 y 391 px. EV-2324 v1 Borrador y EV-2326 v7 Finalizado conservados según SQL. [Detalle del hito 02](docs/HITO-02-main-ot-clientes-word.md).
- [x] Merge de main cc9cc05 guardado como c4c3662, incorporado por avance rápido a codex/flujo-informes-local y publicado. [PR #2](https://github.com/Epsilon15C/HPI_Innovation/pull/2) actualizado y adjuntado, con hito 02 y validación de JSON. Sigue en borrador, sin fusión a main.

Siguiente paso de este frente: revisión de Bryan sobre la app y el PR; cuando se retomen, cotejo de esquemas dimensionales Word y corrección de los ejemplos/procedencia JSON antes de RAG. No iniciar aprobación técnica ni conexión ERP por este cierre. Evidencias privadas: integracion-main-clientes.txt, merge-web-final.txt, merge-persisted.jsonl, ot-clientes-ui.json, ot-clientes-mobile.json y word-merge/. Sin conexión ERP ni aprobación/emisión. Fecha de seguimiento 21-10-2026, America/Lima (UTC-05:00).
## Frente navegación y altas contextuales · 21-10-2026

Pedido vigente: un único botón de hamburguesa para abrir/cerrar la barra izquierda. Registrar en SDD y aplicar alta en ventana flotante y Otro / Sin especificar en todos los selectores de datos de negocio, conservando la captura proveniente de la OT.

- [x] R53: un solo botón, aria-expanded y foco, disponible en ambos estados; navegación móvil cierra la barra. Preview independiente. Cuatro alternancias en escritorio y cuatro en móvil con un único control, sin pérdida de datos ni desbordamiento.
- [x] R54: altas contextuales de OT, cliente, contacto, siete campos de diccionario, arquitectura y piezas; también disponibles en maestros. Cancelación/Escape sin mutación y retorno de foco. Corregida reapertura del catálogo al devolver el foco, comprobando siete ventanas consecutivas sin cambiar valores. Otro / Sin especificar conserva obligatorios pendientes; contacto retirado limpia Atención. Datos no registrados conservan su nombre literal con Sin ficha, sin inventar vínculo.
- [x] Contrato en [SDD de altas](specs/003-altas-contextuales.md); R35, PLAN, skill UX y [detalle del hito 02](docs/HITO-02-main-ot-clientes-word.md) sincronizados. Los controles de página/zoom/filtros/estados no son altas de entidades; no existe un maestro de usuarios implementado.
- [x] Red observable antes del código; 64 pruebas existentes aprobadas/0 fallidas en hpi_test y ambas entradas frontend compiladas. UI: cliente mínimo/contacto reales desde cabecera, correo inválido, OT duplicada sin alta, usar valor sólo en el informe, opcionales/obligatorios ausentes, cancelar, guardar/recargar y ventanas a 391 px. Evidencias .local/validation/selectores-hamburguesa-red.json, selectores-hamburguesa-green.json, selectores-integration.txt, selectores-web-final.txt y alta-cliente-final.jpg.
- [x] EV-2328 como captura separada de validación, OT 2321 y COT-000005, con ficha/contacto reales y sin RUC/correo/teléfono inventados. SQL conserva EV-2324 v1 con modelo literal CAT D8Tel in, EV-2326 v7 Finalizado y EV-2327 v2. Fuentes, fotos y datos privados permanecen fuera de Git. No se repite exportación Word/PDF por este ajuste de captura.
- [x] Ajuste publicado como 6db7996 en codex/flujo-informes-local; PR #2 adjuntado al chat y remoto confirmado por push. El PR sigue abierto en borrador; sin fusión a main.

Siguiente acción de este frente: revisión de Bryan sobre la app y el PR #2; el ajuste solicitado está implementado y validado localmente. La creación de entidades necesita PostgreSQL/API local; el uso sólo en el informe no registra un maestro ni depende del ERP. No conectar modelos/ERP ni cambiar aprobaciones técnicas. Actualizado: 21-10-2026 12:15, America/Lima (UTC-05:00).

## Frente gestión, archivos y Word · 21-10-2026

Pedido vigente: completar la pantalla de gestión de clientes/equipos para personalizar datos, probar el Word editable e identificar los archivos guardados. Contrato en specs/004-gestion-archivos-word.md (R55–R57).

- [x] Identificar rama y estado actuales; respaldo PostgreSQL completo con restauración independiente antes de cambios aditivos. Evidencia .local/validation/gestion-backup.txt.
- [x] Gestión con listados/búsqueda y ventanas para clientes/contactos, equipos máquina/componente, OT/boletines y diccionarios. Notas y campos adicionales opcionales en clientes/equipos; CAS y conservación de snapshots. UI creó EQ-000001 desde cabecera real OT 2321 y guardó campo adicional del cliente; EV-2328 V0004 conserva COT-000005 y selección del equipo al recargar. Sin datos de contacto inventados.
- [x] INF estable, V guardada y ARC inmutable para Word/PDF; nombres completos, SHA-256 y recuperación exacta desde Archivos. Descarga SIN-GUARDAR comprobada sin crear versión; guardar explícitamente pasó EV-2328 de V0003 a V0004. ARC-000001/2 Word y ARC-000003 PDF archivados. Finalizado de EV-2326 conservado.
- [x] TDD: nuevos contratos fallaron primero; 66 pruebas aprobadas/0 fallidas y compilación backend/ambas entradas frontend. UI real, cancelación, ventanas anidadas, persistencia y sin desbordamiento a 1280/391 px. Word real: 13 fotos/nueve páginas; caso visual: 24 fotos/trece páginas/ocho por hoja. Copia de QA editada en texto/celda y guardada/reabierta con LibreOffice: cambios y 13 fotos conservados. No hubo sesión de Microsoft Word de escritorio; cotejo de esquemas dimensionales sigue pendiente. [Detalle del hito 03](docs/HITO-03-gestion-archivos-word.md).
- [x] EV-2324/2325/2326/2327 conservan hash, contenido, versión y estado del respaldo previo. Respaldo final .local/backups/hpi-20261021-175358.dump restaurado en hpi_restore_check; huellas de filas y bytes de archivos idénticas. Copia final de Word real en entregables/validacion-word-2026-10-21/, excluida de Git/Docker.
- [x] Código/SDD/MD del hito publicados como 018198e en codex/flujo-informes-local. PR #2 actualizado y adjuntado al chat, abierto en borrador; sin fusión a main. Los Word, base y evidencias no se suben al PR.
- [x] Corrección vigente de Bryan: nombres de descarga sencillos como los DOCX anteriores, `Informe_OT-2321_EV-2324_V1.docx`; INF/ARC quedan en la app. Versiones V sin ceros y variantes (2) sólo si hay otros bytes de la misma versión. Archivos antiguos reciben alias sin modificar registro ni contenido. Sin guardar usa `Informe_OT-2321_EV-2324_sin-guardar.docx`. SDD/PLAN/README/skill UX/hito sincronizados. Fallo previo de nombre largo y 67 pruebas verdes; HTTP real de Word/PDF antiguos confirmó nombre/cabecera y SHA-256 original. Copia de entrega renombrada conservando bytes. Evidencia nombres-simples-{red,green}.txt, nombres-build.txt y nombres-descarga.json. El control del navegador bloqueó la página interna de error tras el reinicio; la comprobación final de descarga se hizo por HTTP, sin afirmar una nueva prueba UI.

Corrección de nombres publicada como 5c4cdf1 en la misma rama y PR #2 actualizado/adjuntado, sin fusión a main. Siguiente acción de este frente: Bryan puede recargar la pestaña, revisar Gestión de datos/Archivos y abrir entregables/validacion-word-2026-10-21/Informe_OT-2321_EV-2324_V1.docx. Cotejo de esquemas dimensionales Word y prueba en Word de escritorio siguen pendientes del hito anterior. Sin conexión ERP/modelos ni cambios de aprobación. Actualizado: 21-10-2026 13:12, America/Lima (UTC-05:00).

## Frente valores para aprendizaje posterior · 21-10-2026

Pedido vigente: registrar automáticamente en PostgreSQL los valores de informes nuevos para analizarlos después. Contrato R58 en specs/005-aprendizaje-informes.md; distinguir generación de archivo, cierre de edición y estado reportado de emisión.

- [x] R58: report_learning_samples (valores JSONB/versión/procedencia) y report_learning_events (acción/archivo) creadas con triggers transaccionales. Fuente/muestras/eventos inmutables, fotos referenciadas con ruta y hash del data URL, valores literales/campos adicionales conservados. Revisión pendiente y training_eligible=false; no clasificar ni entrenar automáticamente.
- [x] Guardar/finalizar/reabrir/Word/PDF integrados; estado literal Emitida produce emision_reportada al guardar la versión. API de lectura acotada por OT/informe/versión, sin payload en listado. Captura de archivo previo mediante nueva acción explícita idempotente; migración sin backfill. Backend compilado y activo en Docker; frontend/flujo técnico de emisión sin cambios.
- [x] Red por 404 antes de implementar; 69 pruebas aprobadas/0 fallidas en hpi_test. Valores, ceros/null/vacíos, referencias recuperables, estados, conflictos, inmutabilidad y rollback de guardado/cierre/archivo cubiertos. HTTP real con EV-2324 V1: una muestra y dos eventos Word/PDF; repetir Word no duplica. Informe, maestros, versiones y archivos conservan huellas anteriores. Reaplicar migración conserva una muestra/dos eventos.
- [x] Respaldo final .local/backups/hpi-20261021-182343.dump restaurado independientemente; huellas de muestras/eventos y demás tablas idénticas. [Detalle del hito 04](docs/HITO-04-valores-informes.md), SDD/PLAN/README/skill Docker sincronizados. Evidencia aprendizaje-{red,green}.txt, aprendizaje-http-real.json, aprendizaje-conservacion.json, aprendizaje-migracion.json y aprendizaje-backup-final.txt, dentro de .local/validation/.
- [x] Código, SDD y hito 04 publicados como 32c8676 en codex/flujo-informes-local. PR #2 actualizado/adjuntado y abierto en borrador, sin fusión a main. Base, muestras y evidencia permanecen privadas locales.

Siguiente acción de este frente: Bryan puede continuar guardando/generando informes; sus nuevas versiones/archivos registrarán automáticamente valores y procedencia. La captura opera localmente y el PR #2 está listo para revisión. El entrenamiento, la revisión de muestras y la emisión técnica oficial permanecen separados de esta función. Actualizado: 21-10-2026 13:27, America/Lima (UTC-05:00).

## Frente RAG, vectorización y panel admin · 21-10-2026

Pedido vigente: vectorizar ejemplos existentes con pipeline y panel de administración. Contrato R59–R62 en specs/006-rag-admin.md. Autoriza embeddings locales; Gemini y proveedores externos permanecen desactivados.

- [x] SDD R59–R62 y red observable antes de implementar; 76 pruebas aprobadas/0 fallidas en hpi_test. Ingesta/idempotencia, datos malformados, citas, credenciales/CAS/cuarentena, cola/cancelación/reintentos/lease, filtros/vectores obsoletos y aplicación/deshacer conservando edición. Encabezado TAPA N° PARTE separado tras prueba roja. Backend/vectorizer y ambas entradas frontend compilados.
- [x] Pipeline local activo en Docker, PostgreSQL 17.10/Alpine conservado con pgvector 0.8.2 y modelo multilingual-e5-small ONNX q8/revisión fija. Admin con clave privada, fuentes/fragmentos, trabajos, modelo, búsqueda y ejemplos manuales. Editor integra antecedentes citados y aplicación manual con revalidación/Deshacer; Gemini y generación libre siguen desactivados. [Detalle del hito 05](docs/HITO-05-rag-pipeline-admin.md).
- [x] Modelo real: 384 dimensiones finitas/norma 1.000000307452699; cuatro consultas con coincidencia esperada en top 5 y citas resueltas. Índice: 51 fuentes, 1.891 fragmentos/vectores actuales (1.506 históricos, 372 catálogos/reglas y 13 R58); 43 fuentes habilitadas y cuatro en cuarentena. Repetición final: cero cambios/cero pendientes. Las fuentes nuevas/R58/catálogos requieren selección, no son aprobación técnica. Evidencias rag-*.json/txt privadas en .local/validation/.
- [x] Respaldo final .local/backups/hpi-20261021-191648.dump restaurado en hpi_restore_check; siete tablas RAG y tablas previas iguales. Ocho huellas anteriores de maestros/informes/versiones/archivos/R58 idénticas al respaldo anterior. Worker reiniciado y servicios saludables. Datos, pesos, credenciales y QA fuera de Git.
- [x] Tras recarga manual de Bryan, UI real comprobada: clave errónea/correcta, cierre/reingreso y sesión retirada al recargar, fuentes/fragmentos con citas, cuarentena sin habilitación, alta cancelada y pipeline terminado sin duplicar. Panel a 1280/391 px sin desbordamiento global, ventana móvil legible y viewport temporal retirado al terminar. EV-2325 de QA: aplicar añade sin borrar texto, preview actualizado, Deshacer restaura y edición posterior protege su contenido. Nota/antecedente retirados; sin guardar ni finalizar informe. Capturas rag-ui-{desktop,mobile,aplicado,panel-final}.png privadas.
- [x] Ajuste por evidencia UI: búsqueda de vástago prioriza coincidencias de palabras además del coseno; prueba roja por desempate UUID y 76 pruebas verdes en hpi_test, compilación backend/ambas entradas frontend y cuatro consultas reales aprobadas. Horas de jobs corregidas a h23 y barra completa cuando no hay pendientes. Nuevo respaldo .local/backups/hpi-20261021-203203.dump restaurado, siete tablas RAG coinciden y ocho huellas anteriores siguen idénticas; worker activo. Evidencias rag-ui-ranking-{red,green}.txt, rag-ui-build.txt, rag-ui-conservacion.json y rag-ui-backup.txt.
- [x] Código/SDD/hito publicados como 44db6c3 en codex/flujo-informes-local. PR #2 actualizado/adjuntado, abierto en borrador; remoto confirmado y sin fusión a main.
- [x] Ajuste de ranking/horas y validación visual publicados como f2b17d0 en la misma rama. PR #2 actualizado/adjuntado, remoto confirmado, abierto en borrador y sin fusión a main.

Siguiente acción: revisión de Bryan en el panel RAG, que quedó disponible en la app. Validación visual completada; el pipeline se ejecuta por acción admin y guardar R58 no lanza indexación automática. No conectar ERP, LLM ni diagnóstico visual. Actualizado: 21-10-2026 15:36, America/Lima (UTC-05:00).

## Frente investigación de visor 3D · 21-10-2026

Pedido vigente: buscar cómo visualizar piezas, áreas, capas/cortes y distancias; primero comprobar el PR del avance existente y después investigar el 3D.

- [x] PR #2 verificado/adjuntado antes de investigar: abierto en borrador, codex/flujo-informes-local → main, último commit 40f7a5c coincidente con remoto y árbol limpio. No se fusionó ni se creó un PR duplicado.
- [x] React 19/TypeScript y control dimensional inspeccionados; cuatro esquemas originales vistos. A1–A4 son referencias de diámetros en estaciones; no hay coordenadas axiales numéricas en esos dibujos. Búsqueda de CAD en clon/fuentes, incluyendo .local, sin STEP/STL/GLB/glTF/OBJ encontrados.
- [x] Fuentes oficiales consultadas: R3F/Drei/Three.js para selección, rótulos, cortes y carga GLB; Khronos para unidades; Parker/Bosch Rexroth para CAD de fabricante. Sin CAD exacto CAT D8T verificado, cuentas, descargas ni envío de datos privados.
- [x] [Investigación y SDD propuesto R63–R66](specs/007-visor-3d-propuesta.md): despiece/corte/zonas/cotas, procedencia/escala, captura manual, anclajes por pieza y aceptación TDD. No implementado, sin cambios en app/BD/modelos ni pruebas de render 3D ejecutadas.
- [x] Investigación publicada como 6faefa3 en codex/flujo-informes-local; PR #2 actualizado/adjuntado, abierto en borrador y sin fusionar. La descripción separa el RAG implementado del visor 3D propuesto.

Siguiente acción de este frente: usar el diseño para una primera implementación esquemática, conservando las lecturas originales y separando medidas verificadas de posiciones ilustrativas. Investigación terminada; el visor sigue como propuesta. Actualizado: 21-10-2026 16:29, America/Lima (UTC-05:00).

## Frente implementación del visor 3D · 21-10-2026

Pedido vigente: implementar visor esquemático con piezas separadas, cortes, selección de zonas y cotas existentes. Alcance concreto de consulta en specs/007-visor-3d-propuesta.md; sin CAD calibrado ni cambios de medidas/BD.

- [x] TDD: tres contratos de negocio rojos antes del código; cinco pruebas del dominio verdes (lecturas literales, claves adicionales/cero/unidades ausentes, familias, perfiles/cortes cerrados y estaciones/zonas). Suite completa: 81 aprobadas/0 fallos en hpi_test. Evidencias visor3d-{red,green,green-domain}.txt privadas.
- [x] Visor local de sólo lectura bajo demanda desde Componentes/Control dimensional. Camisa/vástago/tapa/pistón, Montado/Separado, despiece ajustable, cortes longitudinal/transversal cerrados, giro/zoom/restablecer, ocultar/aislar/transparencia, selección por geometría/lista, zonas/cotas y esquema original 2D. Referencias sin anclaje pendientes; datos/fotos por ID. Three/R3F/Drei fijados, sin recursos remotos ni IA.
- [x] Compilación TypeScript y ambas entradas frontend, web Docker local actualizado. UI real EV-2325: clic sobre vástago, A2 literal sin unidad inventada, B1 conservada, corte transversal 35/80 %, montaje, giro/zoom, aislamiento, 2D, acceso desde componente con sus cuatro fotos, Escape/foco. 26 entradas de camisa idénticas después de cerrar. Escritorio 1280 y móvil 391 px sin desbordamiento; encuadre móvil corregido y viewport retirado. Sin errores de consola final. Pérdida real de GPU no forzada.
- [x] Huellas de las 15 tablas de maestros/informes/versiones/archivos/R58/RAG idénticas al respaldo previo hpi-20261021-203203.dump. Sin guardar/finalizar informes. Evidencias privadas visor3d-db-conservacion.json y visor3d-ui-conservacion.json; capturas visor3d-{desktop,mobile,transversal,2d}.png. [Hito 06](docs/HITO-06-visor-3d.md), SDD/PLAN/README y skill UX actualizados.
- [x] Implementación publicada como 5539213 en codex/flujo-informes-local; PR #2 actualizado/adjuntado con visor, evidencia y límites. Confirmado abierto en borrador, destino main y sin fusión. API/BD/vectorizer saludables; web y worker activos.

Siguiente acción: revisión de Bryan desde Ver pieza en 3D; visor disponible localmente y PR #2 conserva el hito. Sin bloqueo. Geometría sin escala, sin anotaciones persistidas, medición CAD ni cambios del Word. La investigación anterior queda como antecedente de esta implementación. Fecha: 21-10-2026 20:10, America/Lima (UTC-05:00).

## Frente visor compacto y fase 2 · 21-10-2026

Pedido vigente: dejar el 3D como opción pequeña de consulta de cotas y movimiento; proponer diez mejoras y empezar la fase 2 conforme al plan. La prioridad del PLAN padre es informes, después cotizaciones/proveedores/siguientes acciones.

- [x] Visor compacto: botón pequeño Vista 3D, ventana hasta 840 px, una pieza encuadrada, cotas literales, giro/zoom/restablecer y 2D. Sin controles avanzados visibles. UI escritorio/móvil comprobada (391 px, modal 368 px), Escape/foco y 26 entradas de camisa sin cambios. Evidencias visor3d-compact-* privadas; precisión propagada a SDD/PLAN/README/skill.
- [x] [Diez mejoras propuestas](docs/FASE-2-MEJORAS.md) y contrato [R67/R68](specs/008-fase2-requerimientos.md), alineados con informes → cotizaciones/proveedores → siguientes acciones. Separados del precio/plazo del piloto y de accesos externos.
- [x] Cotizaciones: requerimientos internos SOL desde informe guardado/versionado o entrada manual; filas independientes, cantidades literales, origen/hash inmutables por API, edición CAS, historial inmutable y guardado idempotente. No envíos/compras/ERP. Migración aditiva 130 y backup ampliado a dos tablas nuevas.
- [x] TDD tres contratos rojos previos; 85 pruebas aprobadas/0 fallos desde hpi_test vacía, incluidas reversión completa de creación/edición ante fallo inducido al archivar. Backend y ambas entradas frontend compilados; Docker local actualizado, API/BD/vectorizer saludables y web/worker activos.
- [x] UI real SOL-000001 de QA, origen EV-2325 V2: dos repuestos reales copiados, cancelación sin persistencia, edición V2 e historial V1 con cantidad original. Alta manual cancelada. Escritorio 1280 y móvil 391 px sin desbordamiento global; tabla con desplazamiento propio. Viewport retirado. Sin guardar/finalizar informes.
- [x] Respaldo previo hpi-20261022-015554.dump y final hpi-20261022-020041.dump restaurados. 17 huellas original/restauración iguales; las 15 tablas previas idénticas entre respaldos. Evidencias purchase-{red,green,conservacion,desktop,mobile} privadas. [Hito 07](docs/HITO-07-fase2-requerimientos.md) documenta alcance, comprobaciones y límites.
- [x] Incremento publicado como a67e832 en codex/flujo-informes-local; PR #2 actualizado/adjuntado, abierto en borrador, destino main, sin fusión. Árbol limpio al confirmar.

Siguiente acción: proveedores/contactos y ofertas por requerimiento/ítem, seguidos de comparación/revisión técnica y próximas acciones. Sólo el primer módulo de requerimientos está construido y validado; el PR #2 conserva el hito y la app queda en Cotizaciones. Sin bloqueo. Fecha: 21-10-2026 21:04, America/Lima (UTC-05:00).

## Frente proveedores y ofertas por ítem · 22-10-2026

Pedido: continuar con datos reales de los informes y SDD/TDD; preparar además una carpeta para pegar textos y copiar imágenes. Contrato R69–R71 en specs/009-proveedores-ofertas.md. No confundir necesidad del informe con oferta comercial ni usar los precios ficticios de la demo.

- [x] Fuentes: búsqueda de términos comerciales en texto de 43 fuentes/286 páginas sin coincidencias; cotejo visual OT 2321 páginas 4–6. Página 6 respalda dos repuestos/cantidades, sin proveedor/precio. SOL-000002 V1 desde EV-2324 V1 conserva datos reales. Ferreyros registrado como referencia pública corroborada, Por consultar y sin precio; no como oferta recibida. Auditoría privada offers-source-audit.json.
- [x] SDD previo y cuatro contratos rojos; 89 pruebas aprobadas/0 fallos desde hpi_test recreada. Proveedores/contactos versionados, duplicados/CAS, ofertas por SOL/versión/ID de fila, varios proveedores, null/cero/decimal exacto, origen obsoleto/ajeno, snapshots e historial inmutable y rollback. Migración aditiva 140; cuatro tablas nuevas.
- [x] Tres pestañas de Cotizaciones, alta anidada/Escape/foco, bloqueo de Cotizado sin datos, guardado Por consultar, separación por ítem, historia con hora Perú, búsqueda, edición cancelada y persistencia tras recarga comprobados en navegador. Escritorio 1280 y móvil 391, modal/fechas sin desbordamiento global; viewport retirado. Backend/ambas entradas frontend compilados; Docker local actualizado. Capturas offers-{desktop,mobile,mobile-editor}.png privadas.
- [x] Respaldo previo hpi-20261022-161337.dump y final hpi-20261022-162150.dump restaurados; 21 huellas original/restauración coinciden. Las quince tablas anteriores y SOL-000001/versiones siguen idénticas al respaldo previo. Datos del informe original intactos; evidencia offers-conservacion.json y offers-final-backup.json.
- [x] Carpeta entrada-proveedores/OT-2321 con Textos/Imagenes/Documentos, plantilla vacía y guía; comando prepare-supplier-inbox.ps1 conserva archivos existentes. Contenido privado excluido de Git/Docker, sin importación ni adjuntos automáticos. Documentados SDD/PLAN/README y [hito 08](docs/HITO-08-proveedores-ofertas.md).
- [x] Hito publicado como 179f363 en codex/flujo-informes-local; PR #2 actualizado/adjuntado, abierto en borrador, destino main y sin fusión. Datos/fotos de entrada privados fuera del commit.
- [x] Precisión posterior de Bryan registrada como R72 en specs/001-flujo-local.md y vinculada desde R71: evitar etiquetas/descripciones secundarias redundantes y dejar que el diseño explique el flujo. Contrato documentado; la revisión visual de todas las pantallas no se presenta como realizada.

Siguiente acción: Bryan puede pegar respuestas/fotos en la carpeta preparada y registrar ofertas por ítem. Aplicar R72 al revisar interfaces; comparación, adjuntos gestionados y revisión técnica siguen pendientes. Sin bloqueo local. Fecha: 22-10-2026 11:26, America/Lima (UTC-05:00).

## Frente limpieza visual y OT en ofertas · 22-10-2026

Pedido vigente: aplicar R72 en Proveedores/Ofertas y añadir panel pequeño para crear OT o enlazarla. Contrato R73 en specs/009-proveedores-ofertas.md; conservar informe y versiones anteriores.

- [x] SDD R73 previo y tres contratos rojos por ruta ausente; 92 pruebas aprobadas/0 fallos desde hpi_test vacía. Enlace/desvinculación versionados, origen/ítems conservados, CAS de OT/SOL, idempotencia, código literal/ceros, snapshot protegido, origen incompatible/inexistente, edición regular e historial/rollback. Sin migración ni backfill.
- [x] R72 aplicado a Proveedores/Ofertas y textos redundantes del listado de requerimientos. Tarjetas con proveedor/estado/precio y datos ofrecidos presentes; Detalle conserva procedencia/notas/versiones. Panel OT con búsqueda, alta mínima anidada y Otro / Sin especificar; creación y enlace separados. Sin alterar ERP ni informes.
- [x] Backend/ambas entradas frontend compilados y Docker local actualizado. UI: búsqueda vacía, duplicado de OT sin crear registro, cancelación/Escape/foco, enlace OT real 2321 en SOL-000002 V2, oferta Por consultar revisada a V2 sin precios nuevos, V1 intacta y persistencia tras recarga. OT incompatible rechazada y Actualizar recupera el requerimiento sin mutación. Alta nueva comprobada en hpi_test; en la base de trabajo no se crearon OT ficticias.
- [x] Escritorio 1280/móvil 391 comprobados sin desbordamiento global; tabla de proveedores con desplazamiento propio. Viewport retirado. Capturas clean-ot-* y clean-suppliers-desktop.png privadas. [Hito 09](docs/HITO-09-interfaz-limpia-ot.md), SDD/PLAN/README actualizados.
- [x] Respaldos hpi-20261022-163512.dump y hpi-20261022-163903.dump restaurados; 21 huellas coinciden. Diecisiete tablas no afectadas, versiones originales SOL/ofertas y SOL-000001 conservadas. Evidencias clean-ot-{conservacion,final-backup}.json; sólo SOL-000002 y oferta añaden V2.
- [x] Hito publicado como 431a731 en codex/flujo-informes-local; remoto confirmado y PR #2 actualizado/adjuntado, abierto en borrador con destino main, sin fusión. Fuentes, capturas y respaldos privados fuera de Git.
- [x] Sincronización del head del PR: tras la diferencia anterior (rama d8e2641 frente a PR e491f26), el 22-10-2026 a las 14:33 se verifican rama remota y headRefOid del PR #2 iguales en ea75dd1, incluyendo este hito. Resuelto sin cerrar/reabrir, duplicar ni fusionar el PR.

Siguiente acción: revisión de Bryan en Proveedores/Ofertas con OT 2321 enlazada y pantallas limpias; comprobar la sincronización del head del PR antes de revisar/fusionar su diff. Sin bloqueo local. Comparación, adjuntos gestionados y homologación siguen pendientes del plan previo. Fecha: 22-10-2026 11:45, America/Lima (UTC-05:00).

## Frente Otro en línea y Administración · 22-10-2026

Pedido vigente: Otro con casilla, corregir Failed to fetch y quitar RAG del nombre visible de Administración. Añadir fotos reales a la carpeta y revisar bloqueo al cargarlas desde allí. [SDD R74–R77](specs/010-campos-manuales-administracion.md), [hito 10](docs/HITO-10-campos-carga-imagenes.md). Conservar corpus/índice y autenticación.

- [x] Otro primero y casilla con foco en siete campos del informe, editor de equipos y tipo de cilindro. Entrada literal sin alta automática; retorno al catálogo y preset desconocido bloqueado. Auditoría de los demás selectores documentada. UI escritorio/391 px, sin desbordamiento global; override retirado.
- [x] Administración sin RAG en navegación/título, timeout/mensajes de conexión y refresco que limpia aviso obsoleto sin repetir escrituras. Consulta autenticada/Actualizar comprobados; 51 fuentes/1.891 vectores conservados. Corte inicial sin causa confirmada.
- [x] Preview omite datos que no utiliza y reutiliza referencia original. Edición temporal visible/restaurada; 14 fotos de camisa mantienen 8+6 y 10 hojas en copia QA.
- [x] 13 JPG reales copiados a entrada-proveedores/OT-2321/Imagenes con índices/origen/SHA-256; bytes originales conservados y material privado fuera de Git/Docker. Bandeja y carga directa comprobadas con esos archivos.
- [x] Regresión de carga pendiente por excepción de compresión reproducida en rojo y corregida. Aborto/error/timeout de 20 s liberan carga; lotes secuenciales y error/progreso en app, sin alertas nativas. UI: imagen dañada devuelve error, selector habilitado y reintento con 13 JPG termina; se retiran las fotos añadidas, sin guardar/finalizar QA.
- [x] Backend/ambas entradas frontend compilados; 98 pruebas aprobadas/0 fallos desde hpi_test recreada. Web corregida activa en localhost. Evidencias image-upload-*, manual-admin-* y preview-bounded-* privadas. Código/SDD/hito conservados en codex/flujo-informes-local.
- [x] Respaldo final hpi-20261022-193144.dump restaurado; 21 huellas coinciden. Respecto al previo, 17 tablas y las 16 versiones anteriores intactas. Apareció EV-0004 V1/OT 2045 durante la sesión y sus muestras/eventos; se conserva y no se atribuye a las pruebas automatizadas. Capturas/pruebas sólo sobre copia EV-2325 sin persistir cambios.
- [x] Checkpoint ea75dd1 publicado en codex/flujo-informes-local, remoto y PR #2 coincidentes. PR adjuntado, abierto en borrador con destino main, sin fusión. Se resuelve la diferencia del head registrada en el frente anterior.
- [ ] Si persiste el bloqueo reportado, capturar su punto exacto en el diálogo nativo/lector de archivos: las 13 muestras cargaron en la prueba automatizada; no se confirmó la causa específica del caso de Bryan.

Siguiente acción: probar la versión corregida al cargar desde Imagenes; se deja pestaña nueva con el código vigente. La pestaña antigua de Administración conservaba el bundle/aviso anterior y su recarga automatizada no cambió de versión; no se declara actualizada. Sin bloqueo de compilación/servicios; diagnóstico nativo exacto pendiente de reproducción. PR #2 sincronizado y disponible para revisión; sin merge. Fecha: 22-10-2026 14:33, America/Lima (UTC-05:00).

## Frente paginación y diagnóstico de logs · 22-10-2026

Pedido: mejorar paginación y revisar errores de BD/logs. Contrato R78/R79 en specs/011-paginacion-logs.md.

- [x] PageNavigator compartido: contador, flechas, título/continuación, selector y foco; listado con página activa/filas por página. UI primera/última hoja, continuación, lector individual y listado 2/2 comprobados; exportación conserva diez hojas. Móvil 391 px sin desbordamiento global; viewport retirado. Web compilada/activa, sin cambios de composición ni guardado.
- [x] test-db en perfil test, tmpfs sin volumen/puerto de trabajo, runner API efímero dirigido a hpi_test. Harness conserva logs antes de retirar sólo test-db. Suite limpia: 98 aprobadas/0 fallos; veinte negativos identificados db=hpi_test app=hpi-tests y cero ERROR nuevos en db/API/worker durante la misma ventana.
- [x] 21 huellas iguales al respaldo del hito 10; hpi_local sin funciones QA. SDD/PLAN/README/skill actualizados y [hito 11](docs/HITO-11-paginacion-logs.md). Evidencias pagination-* privadas. Sin reiniciar ni alterar db/API/worker/volumen pgdata.

Hallazgo: 60 ERROR recientes coinciden con tres suites negativas compartiendo db; el recorte histórico de 6.000 líneas muestra 320 mensajes de esas mismas familias, sin otras familias ERROR/FATAL/PANIC. Se conservan históricos y protecciones. Siguiente acción: revisar la paginación en la pestaña nueva; futuras suites usan test-db y sus logs privados. Investigar cualquier error operativo nuevo por su servicio/fecha, sin atribuirlo automáticamente a QA. Sin fallo operativo reproducido en esta ventana. Fecha: 22-10-2026 14:59, America/Lima (UTC-05:00).

## Frente control dimensional y vista 2D · 22-10-2026

Pedido vigente: continuar desde el resumen, terminar/probar R80/R81, corregir textos y añadir cuerpo intermedio opcional desde PLANTILLA.docx de Descargas. [R82](specs/014-cuerpo-intermedio-textos.md), [hito 12](docs/HITO-12-cotas-2d-cuerpo-intermedio.md). La pausa anterior queda superada.

- [x] R80: cotas A1–A4 en fila, nombres/Ø, imágenes originales proporcionales, selección, zoom/ampliación y visor compacto integrado. Cuatro piezas, escritorio/391 px, preview visible/oculto y Escape/foco comprobados; viewport retirado. B/B1 independientes; Ø de vástago aclarado por la nueva plantilla sin cambiar valores históricos.
- [x] R81: Cotizaciones fuera de navegación/montaje de pantallas y sin asignación automática de correlativo desde formulario. Registros/versiones conservados; repuestos técnicos y flujo OT/clientes/equipos/informes disponibles. Plataforma comercial futura separada.
- [x] R82: tablas opcionales/repetibles de cuerpo intermedio, esquema A–E y campos sin letra desde fuente con hash. Hojas propias en preview/PDF y Word editable; cancelación de borrado conserva lecturas. Nombres/textos de captura corregidos. Fuente y dibujo privados; extractor reproducible en harness.
- [x] Rojo previo de contratos y regresión de continuación, compilación API/ambas entradas frontend y suite final: 104 aprobadas/0 fallos en test-db efímero. Veinte negativos SQL aislados; cero errores operativos nuevos en el recorte db/API/worker. Web/API finales activas en local.
- [x] QA EV-2325: cuatro piezas y dos cuerpos independientes, cero/unidad sola, preview actualizado, Word/PDF descargados sin guardar con 12 páginas y 23 fotos. Word sin protección/13 tablas nativas; celda editada en copia y re-renderizada con LibreOffice, segundo cuerpo y original intactos. Sin prueba en Microsoft Word de escritorio. Se retiran ambas tablas QA; todas las lecturas/unidades originales de las cuatro piezas coinciden con la captura previa.
- [x] Respaldos previo hpi-20261022-232439.dump/final hpi-20261022-233704.dump restaurados: 21 huellas iguales; quotation_numbers idéntica al respaldo previo. Sin guardar/finalizar informes originales. Evidencias dimension2d-* privadas, plan/SDD/README/skill UX actualizados.
- [x] Checkpoint funcional 05f1095 publicado en codex/flujo-informes-local; PR #2 actualizado/adjuntado y head coincidente, abierto en borrador con destino main, sin fusión. Fuentes y evidencias privadas fuera del commit; el seguimiento de publicación se conserva en un commit documental posterior.

Siguiente acción: revisión de Bryan en http://127.0.0.1:5183/; mantener Cotizaciones fuera de esta app. El cuerpo intermedio usa 2D original, sin 3D inventado ni CAD calibrado. Sin bloqueo local. Ruta principal/rama: HPI_Innovation_local, codex/flujo-informes-local. Actualizado: 22-10-2026 18:38, America/Lima (UTC-05:00).

## Frente cuerpo intermedio por etapas · 23-10-2026

Pedido vigente: mostrar cuerpo intermedio sólo en cilindro multietapa y permitir tablas según número de etapas. R83 en specs/014-cuerpo-intermedio-textos.md; convención N − 1 del preset existente.

- [x] Contrato previo, regresión roja y dominio verde: 19/19. Suite en test-db: 106 aprobadas/0 fallos.
- [x] Política común de visibilidad/capacidad para editor y composición: altas limitadas, número libre y tablas fuera de alcance ocultas sin borrar valores/unidades. Selector de etapas de 2 a 8.
- [x] Compilación API/ambas entradas web y activación local. UI: simple sin botón/tablas; dos etapas permite una tabla, tres permite dos y bloquea nuevas altas. Reducir/restablecer etapas y cambiar a simple/multietapa conserva la lectura 101.60; número de etapas por desplegable. Datos de tablas temporales retirados al terminar, sin guardar/finalizar informes.
- [x] Descargas sin guardar: multietapa de tres etapas con dos tablas Word/doce páginas PDF; simple con cero tablas/diez páginas PDF. Ambas conservan 23 fotos y ZIP/XML válido. Política compartida en preview/Word/PDF; sin cambiar geometría de las tablas.
- [x] Veintidós huellas de maestros/informes/versiones/archivos/comercial/RAG iguales antes/después. Evidencias intermedio-etapas-* privadas; sin migración ni modificación de datos guardados.

Siguiente acción: revisión funcional de Bryan en localhost con la opción multietapa. R83 implementado y validado localmente en codex/flujo-informes-local; PR #2 existente, abierto en borrador y sin fusión. Sin bloqueo local. Fecha: 23-10-2026 09:01, America/Lima (UTC-05:00).

## Frente captura y calendario · 23-10-2026

Pedido vigente: OTRO en Marca/Modelo, llegada en Datos generales, Componentes evaluados separado, textos frecuentes de un clic, preview 100 %/rueda y calendario sin recorte. Contrato previo R84–R87 en specs/015-captura-calendario-zoom.md.

- [x] Cinco pestañas y obligatorios propios comprobados; llegada en generales y OTRO/manual en Marca/Modelo.
- [x] Textos visibles de un clic/Deshacer, preview 100 %/rueda en panel y reporte completo; calendario flotante completo en escritorio/391 px, ajuste de altura y Escape sin cerrar el alta de OT.
- [x] API/ambas entradas web compiladas, 108 pruebas aprobadas en test-db; 22 huellas de datos iguales y consola sin errores. Diez páginas/23 fotos en lector; sin guardar originales. Evidencias captura-* privadas.

Siguiente acción: continuar el nuevo pedido de cotas sobre el dibujo y unidades. Rama codex/flujo-informes-local. Fecha: 23-10-2026 09:47, America/Lima (UTC−05:00).

## Frente cotas sobre el dibujo y unidades · 23-10-2026

Pedido vigente: lecturas visibles en el esquema 2D, sin repetir su tabla, y mm por defecto con selección de pulg/otras unidades. Contrato previo R88/R89 en specs/016-cotas-sobre-dibujo-unidades.md.

- [x] Cotas enlazadas al recorte original con clave/símbolo/valor/unidad y llamadas sin solapamiento; sin tabla duplicada en modo 2D. Cuatro piezas, ampliación y Escape comprobados; sin inventar posiciones ausentes ni transformar fuentes.
- [x] mm para lecturas nuevas; pulg/cm/m/µm/°/HRC/HB, Sin especificar y OTRO libre. UI: cero conservado al pasar de mm a pulg/bar; lectura QA retirada y A1 original restaurada. Sin conversión ni relleno histórico.
- [x] Rojo previo y dominio verde, API/ambas entradas web compiladas, suite test-db: 110 aprobadas/0 fallos. UI en 1280/391 px, sin desbordamiento global y desplazamiento propio del esquema; viewport retirado. Veintidós huellas iguales y cero ERROR/FATAL/PANIC operativos en la ventana revisada. Evidencias cotas-anotadas-* privadas; sin guardar/finalizar originales.

Siguiente acción: revisión de Bryan en localhost. Implementado/validado localmente en codex/flujo-informes-local; conservar los campos sin anclaje en la tabla y no inferir escala. Checkpoint funcional 78c3758 publicado y head del PR #2 coincidente en la comprobación; abierto en borrador, sin fusión. Sin bloqueo local. Fecha: 23-10-2026 09:56, America/Lima (UTC−05:00).

## Frente cotas junto a las líneas · 23-10-2026

Pedido vigente: quitar cuadros separados y poner valores junto a las líneas del dibujo, actualizados al editar la tabla. R90 sustituye las llamadas exteriores de R88; contrato en specs/016-cotas-sobre-dibujo-unidades.md.

- [x] Lecturas junto a las líneas del recorte, orientadas como la cota; sin cuadros, puntos ni conectores añadidos ni bandas externas. Referencias desalineadas ajustadas desde los píxeles originales.
- [x] UI: A1 4.503 se refleja en dibujo, ampliación y preview; restaurado a 4.501. Cero/pulg comprobados y valores restaurados. Cuatro piezas, selección y Escape; móvil 391 px con Ajustar sin desbordar y zoom 200 % con desplazamiento propio. Viewport retirado; 22 huellas guardadas idénticas.
- [x] Dos regresiones rojas previas, ocho pruebas de referencia verdes y suite final 111 aprobadas/0 fallos en test-db. API/ambas entradas web compiladas y activas; consola sin errores. Evidencias cotas-directas-* privadas y R90 en SDD/PLAN/README/skill UX. Sin guardar ni finalizar originales. Checkpoint funcional 9bca21f publicado y head del PR #2 coincidente en la comprobación; PR abierto en borrador, sin fusión.

Siguiente acción: revisión de Bryan en localhost con cotas directas. Implementado/validado localmente en codex/flujo-informes-local; sin bloqueo. Sin cambio del informe exportado ni de datos guardados. Fecha: 23-10-2026 10:17, America/Lima (UTC−05:00).


## Frente coherencia de cotas, textos y cierre · 23-10-2026

Pedido vigente R91–R94: unidades/errores lógicos sin tolerancias; opciones al costado y varias selecciones; quitar Antecedentes y sugerencias; textos largos adaptativos; maquinados/conclusiones juntos hasta media página y explicar almacenamiento de fotos. [Contrato previo](specs/017-coherencia-cotas-textos.md).

- [x] Regresiones rojas reproducidas; 30 pruebas focales verdes para cotas, paginación y plan Word. Código implementado en la rama codex/flujo-informes-local.
- [x] API/ambas entradas web compiladas y activas; suite final test-db: 117 aprobadas/0 fallos. UI: dos textos, selección/Deshacer, búsqueda/Escape, campos adaptativos de 128 a 528 px; bloque retirado. Escritorio/391 px, sin desbordamiento global y viewport restablecido.
- [x] UI de geometría: A1/C rojas ante contradicción, corrección inmediata, conversión mm/pulg sólo para comparar y ausencia de unidad pendiente. Lecturas originales restauradas y textos temporales retirados sin guardar/finalizar informes.
- [x] Caso compartido: nueve páginas PDF/Word; maquinados mayor a media página: diez y conclusiones separadas. Word renderizado con LibreOffice sin red; 23 fotos/11 tablas, texto nativo, sin protección ni palabras fuera de página. No probado en Microsoft Word de escritorio.
- [x] Veintidós huellas SQL intactas; consola sin errores y sin ERROR/FATAL/PANIC nuevos en el recorte operativo. Evidencias privadas coherencia-textos-*, textos-laterales-* y cierre-textos/.
- [x] Verificado el recorrido Guardados: fotos dataUrl dentro de content JSONB de saved_evaluations/saved_evaluation_versions; archivos Word/PDF en report_files.bytes. Importación documental conserva originales/recortes privados aparte. Subir a formulario no equivale a guardar en PostgreSQL.

Siguiente acción: revisión de Bryan en http://127.0.0.1:5183/. Implementado y validado localmente en codex/flujo-informes-local; sin despliegue externo ni bloqueo local. Checkpoint funcional a667d37 publicado; head del PR #2 coincidente al comprobar, abierto en borrador, actualizado y adjuntado, sin fusión. Fecha: 23-10-2026 10:46, America/Lima (UTC−05:00).


## Frente aplicación, encabezado y bandeja · 23-10-2026

Pedido vigente: desplegar Aplicación del componente, editar fecha/código del encabezado y ocultar temporalmente bandeja WhatsApp. Contrato previo R95–R97 en specs/018-aplicacion-encabezado-bandeja.md.

- [x] Reproducido: lista montada pero recortada por overflow:hidden. Código/fecha/revisión rastreados al PDF original y encabezado nativo de Word: HPI-OP-F004, 04/07/2024, 01.
- [x] Dos regresiones rojas y veinte pruebas focales verdes. Catálogo en portal, código opcional versionado, fecha del formato separada por decisión posterior de Bryan, en todas las hojas y encabezado Word; bandeja sin montar, fotos existentes conservadas.
- [x] Regresión adicional de fechas separadas roja/verde; API/ambas entradas web compiladas y activas, suite test-db 119 aprobadas/0 fallos. UI escritorio/391 px: catálogo sin recorte, selección, OTRO/manual, teclado/Escape, sin desbordamiento y viewport retirado.
- [x] Código/fecha del formato temporales en las nueve hojas, fecha del informe independiente. PDF/Word descargados sin guardar: nueve páginas/23 fotos; encabezado Word nativo correcto en todas las hojas, sin protección ni palabras fuera de página en LibreOffice. Portada PDF inspeccionada; sin prueba en Microsoft Word de escritorio. Valores originales restaurados y preview al 100 %.
- [x] Bandeja/carga masiva ausentes; carga por componente presente. Veintidós huellas SQL idénticas; consola y recorte operativo sin errores nuevos. Evidencia privada encabezado-* y aplicacion-*; fuentes/fotos fuera de Git.

Siguiente acción: revisión de Bryan en http://127.0.0.1:5183/ tras recargar su pestaña. Código y Fecha del formato independientes y editables; valor por defecto del formato 04/07/2024 conservado. Implementado/validado localmente en codex/flujo-informes-local, sin bloqueo ni despliegue externo. Checkpoint funcional 3f3f198 publicado, PR #2 actualizado/adjuntado y head coincidente al verificar; abierto en borrador y sin fusión. Fecha: 23-10-2026 15:21, America/Lima (UTC−05:00).


## Frente portal de clientes y hallazgos 3D · 24-10-2026

Pedido: investigar desarrollo replicable con panel trabajadores/clientes, reunir 3D y entregar enlace interactivo + historial/PDF. Precisión: clic en puntos de fallo abre sus fotografías. Bryan pidió un subagente para casos visuales y enlaces.

- [x] Código actual revisado: R3F/Drei/Three, geometrías esquemáticas de cuatro familias, controles de conjunto existentes pero UI compacta; cuerpo intermedio 2D. Sin CAD exacto encontrado en .local. Versiones/archivos reutilizables; sin autenticación general de portal ni autorización de cliente en las rutas locales actuales.
- [x] Fuentes primarias investigadas para visor, anclajes, OIDC, RLS, archivos privados y Compose. [SDD R98–R104](specs/019-portal-clientes-informes-interactivos.md): roles, entrega fija, aislamiento, instancias/anclajes, casos TDD y cuatro incrementos. Sin fechas/costos comprometidos.
- [x] Subagente completó seis [referencias visuales](docs/REFERENCIAS-inspeccion-3d-2026-10-24.md). Demo Nira probada sin cuenta: punto → fotografía marcada/ficha/carrusel. Capturas revisadas y privadas en .local/validation/portal-research/. Agisoft/PIX4D/Flyability/Bentley documentales; demo Open3DInspection 404, sin ejecutar código.
- [x] Primer incremento local implementado y validado en el frente siguiente: instancias, puntos manuales y fotos propias; ver docs/HITO-13-conjunto-hallazgos-realce.md.
- [ ] Después: identidad/roles y acceso por cliente; entregas inmutables/mini panel; instalación y restore en segundo entorno antes de piloto externo.

Resultado de este turno: investigación y SDD, no implementación del portal ni del nuevo anclaje. No se reiniciaron servicios, ejecutaron migraciones ni modificaron datos; tampoco se crearon cuentas, subieron archivos a terceros o enviaron mensajes. No se ejecutó la suite funcional porque cambió sólo documentación. Siguiente acción: incremento local R101/R102 antes de abrir acceso externo; cerrar modalidad de acceso y responsables de entrega para el piloto. Rama codex/flujo-informes-local. Fecha: 24-10-2026 09:26, America/Lima (UTC−05:00).

## Frente conjunto local y realce fotográfico · 24-10-2026

Pedido vigente: modelo básico de 4–5 piezas, una/varias visibles, puntos manuales con fotos/observaciones propias; original junto al detalle realzado y herramientas reutilizables para un agente posterior. SDD/TDD local, sin CAD real ni acceso de clientes aún.

- [x] Contratos previos R105–R107 en specs/020-conjunto-3d-local-hallazgos.md y R108 en specs/021-realce-fotografias.md. Dominio 3D: rojo 3/3 y verde 3/3. Rechazo backend sin guardia: rojo esperado400/recibido200 en test-db separado. Subagente realce: rojo 7/8 y verde 8/8, sin BD ni red.
- [x] Implementación de instancias/anclajes y vínculo propio, vista original/realce con región manual, herramientas tipadas/receta JSON y PNG aparte. Integrados en el visor y en Ampliar fotografía del formulario. Copia orientada y filtros en worker, con cancelación e invalidación de respuestas.
- [x] API/ambas entradas web compiladas y activas; suite final test-db efímera: 131 aprobadas/0 fallos, guardado/recarga, historial, 409 y cierre 423. Composición PDF/Word excluye assemblyView, nueve páginas conservadas en lector. Sin repetir apertura de Word de escritorio.
- [x] UI real EV-2325/OT2321: una/varias piezas, quinta forma, separación, giro, punto con dos fotos propias, galería, cierre/reapertura/recarga del borrador; reporte completo sólo consulta. Original 648×449 → región/PNG 200×209 y JSON coincidentes; varios filtros, cierre durante cambio y Escape propio. 391 px sin desbordamiento, viewport retirado y consola sin errores.
- [x] Veintidós huellas SQL idénticas, sin guardar/finalizar informes existentes; cero errores nuevos en la ventana operativa revisada. Evidencia privada assembly-* y photo-inspection-*; detalle en docs/HITO-13-conjunto-hallazgos-realce.md. 2D comprobado con su control; sin forzar pérdida de GPU.
- [x] Checkpoint funcional a71f4d0 publicado en nuestra rama; PR #2 actualizado y adjuntado, abierto en borrador, sin fusión. Head coincidente comprobado al publicar.

Siguiente paso: revisión de Bryan en http://127.0.0.1:5183/. Implementado y validado localmente; portal/roles siguen pendientes en el frente anterior. Puntos de QA sólo en borrador del navegador hasta Guardar informe. Sin bloqueo local. Rama codex/flujo-informes-local. Fecha: 24-10-2026 09:58, America/Lima (UTC−05:00).

## Frente vistas por punto y bordes de color · 24-10-2026

Pedido vigente: conservar zona/filtros con cada punto y foto para reabrir original/detalle, más bordes de color y fondo ajustable. Contrato previo R109–R110 en specs/022-vistas-fotograficas-por-punto.md.

- [x] SDD previo R109–R110; rojo 7 fallos nuevos/8 aprobadas y verde focal 15/15. Dominio conserva recetas separadas y copias, fuentes/ROI/estilo válidos, vistas retenidas al editar y compatibilidad anterior.
- [x] API/ambas entradas web compiladas y activas; suite test-db efímera 139/139. Recetas completas recuperadas por punto/foto, historial inmutable, rechazo antes de coerción, conflicto 409 y bloqueo 423. Sin migración ni escritura de informes existentes.
- [x] UI real EV-2325/OT2321: región 200×209, colores/fondo/umbral al cerrar/reabrir, sesión nueva y después de editar punto. Segunda foto independiente; dos puntos independientes comprobados en dominio/BD. Consulta no conserva cambios temporales. PNG/JSON coincidentes (#ffcc00/#152238/0.25), muestras de un clic y selector personalizado. 391 px sin desbordamiento, override retirado, consola sin errores.
- [x] Veintidós huellas SQL iguales y sin errores nuevos en la ventana operativa. Fotos originales y composición PDF/Word independientes; no se reabrió Word de escritorio. Evidencia privada point-views-* y detalle en docs/HITO-14-vistas-por-punto-bordes.md.
- [x] Checkpoint funcional 40c4551 publicado; PR #2 actualizado y adjuntado, abierto en borrador y sin fusión. Coincidencia del head comprobada tras publicar.

Siguiente paso: revisión de Bryan en http://127.0.0.1:5183/. Cerrar comparación conserva el borrador del punto; Guardar avance/informe persiste en PostgreSQL. QA visual sin guardar informes existentes; persistencia comprobada en test-db. Sin bloqueo local ni portal externo. Rama codex/flujo-informes-local. Fecha: 24-10-2026 10:27, America/Lima (UTC−05:00).

## Frente inspección específica y prueba desde guardados · 24-10-2026

Pedido: probar un informe real con varios puntos, guardar y reabrir desde Informes guardados; corrección posterior: el borde genérico muestra demasiada textura y no distingue el defecto concreto.

- [x] R111 previo y TDD rojo/verde: contraste local, marcas oscuras, rayas direccionales y contorno que conserva interior. JPEG/PNG pequeños sin recompresión tras comprobar la pérdida previa; fotos nativas extraídas del PDF, fuente intacta. API/ambas entradas web compiladas; suite test-db 146 aprobadas/0 fallos.
- [x] Copia desde Guardados de EV-2324/OT2321; QA EV-2329 guardada desde Guardar avance como INF-000008/V0001. Tres puntos, dos piezas, cuatro vistas; dos puntos comparten foto con recetas distintas. Pestaña nueva → Guardados → Ver y descargar; tres puntos y ocho páginas recuperados desde PostgreSQL.
- [x] Cuatro recetas idénticas antes/después y a PostgreSQL; cuatro PNG con SHA-256 idéntico. JPEG nativos iguales a los extraídos, resolución conservada. Snapshot V0001 coincide. Veintidós huellas previas conservadas al excluir sólo la nueva copia y filas derivadas; no se modificaron informes originales.
- [x] 391 px sin desbordamiento, override retirado, consola sin errores y logs operativos revisados. Evidencia privada damage-*; detalle en docs/HITO-15-inspeccion-localizada-prueba-real.md. Herramientas de rasgos, sin precisión de diagnóstico demostrada; no se reabrió Word de escritorio.
- [x] Checkpoint funcional 1d98af2 publicado; PR #2 actualizado y adjuntado, abierto en borrador, sin fusión. Head coincidente comprobado.

Siguiente paso: revisión de Bryan en Guardados → EV-2329 (INF-000008/V0001), estado Borrador. Implementado y comprobado de extremo a extremo local; sin bloqueo ni despliegue externo. Rama codex/flujo-informes-local. Fecha: 24-10-2026 11:08, America/Lima (UTC−05:00).

## Frente pool de casos fotográficos · 24-10-2026

Pedido vigente: trabajar más imágenes reales para reunir casos de inspección localizada. Contrato previo R112 en specs/024-pool-casos-fotograficos.md.

- [x] Raíz/rama y corpus comprobados: 43 informes, 1837 recursos de imagen; fuentes privadas conservadas. Skills locales SDD/TDD/marca revisadas.
- [x] Revisadas 156 candidatas y seleccionadas 30 fotos distintas de 10 informes. Cinco grupos de rasgos, zonas/giro manuales, original intacto, zona y detalle del motor TypeScript compartido. Procedencia/SHA-256, contexto literal de página separado y revisión técnica pendiente.
- [x] Galería local de lectura con filtros/comparación/descargas; JSON/CSV/JSONL privados. Dos ejecuciones independientes: 184/184 archivos idénticos, 180 huellas de recursos verificadas, 30 originales coincidentes; sin diagnóstico automático.
- [x] TDD rojo/verde: rutas, hashes/duplicación/región y cabecera de descarga. Suite PostgreSQL aislada final 148/148 y Python 5/5. API compilada/activa, UI escritorio/391 px, filtros y descargas JSON/PNG/original/CSV coincidentes; override retirado y consola sin errores. 22 huellas SQL antes/después iguales; informes existentes conservados.
- [x] Checkpoint funcional cb323fe publicado; PR #2 actualizado/adjuntado, abierto en borrador y sin fusión. Head del PR coincidente con la rama remota al verificar.

Siguiente acción: revisión de Bryan en http://127.0.0.1:5183/api/local/inspection-cases/gallery; confirmar etiquetas técnicas antes de evaluar un detector. Datos en .local/data/inspection-cases/v1, fuera de Git; reproducción y límites en docs/HITO-16-pool-casos-fotograficos.md. Implementado/validado localmente, sin bloqueo ni despliegue externo. Rama codex/flujo-informes-local. Fecha: 24-10-2026 11:30, America/Lima (UTC−05:00).

## Frente sugerencias de filtros desde el pool · 24-10-2026

Pedido vigente: sugerir filtros para cada foto del informe usando el pool y probarlos con un clic, original al costado. Contrato previo R113 en specs/025-sugerencias-filtros-pool.md.

- [x] Estado/rama/worktree y componentes actuales revisados. PhotoInspection ya procesa en worker y conserva recetas por punto; el pool contiene 30 fotos de 10 informes. Sin cambios ajenos en la rama.
- [x] Índice de 30 casos, ranking matemático local y transferencia sólo de filtros con Deshacer. Conserva fuente, orientación y zona propias; sin diagnóstico automático. Pipeline completo en Docker.
- [x] UI real en dos fotos de la copia EV-2330: sugerir/aplicar/deshacer/guardar/reabrir; recetas y PNG coincidentes. Comparación escritorio/391 px. TDD y suite compartida final 158/158, Python Docker 5/5.

Siguiente acción: revisión de Bryan del incremento; confirmar técnicamente los casos antes de automatizar diagnóstico. Implementado/validado localmente, sin bloqueo. Evidencia en docs/HITO-17-filtros-pool-portal-cliente.md; corpus y originales conservados, sólo nueva copia QA. Rama codex/flujo-informes-local. Fecha: 24-10-2026 13:58, America/Lima (UTC−05:00).

## Frente panel cliente y acceso protegido · 24-10-2026

Pedido ampliado: trabajador crea informe y comparte enlace; cliente tiene otra entrada de sólo lectura con entrega completa. Todo Docker para instancia posterior; proteger datos/backend y explicar el límite real de ingeniería inversa. R114–R116 en specs/026-entrega-cliente-protegida.md; no confundir la pantalla actual de trabajadores con la del cliente.

- [x] SDD R98–R104 ampliado por R114–R116 y fuentes OWASP. Modalidad de enlace temporal por informe; cuentas invitadas e historial por cliente permanecen posteriores.
- [x] Login local scrypt y sesiones por hash; cliente con bundle propio, proyección permitida, PDF/revisión fijos, cookie por entrega, vencimiento/revocación y bloqueo de acceso interno. Source maps ausentes y cabeceras aplicadas. Límite de ingeniería inversa documentado.
- [x] Todo el runtime y herramientas del pool en Docker. Cliente real probado sin sesión del trabajador: EV-2330/INF-000009 V2 Finalizado, 15 fotos, 3 puntos, 8 páginas; PDF descargado idéntico al archivado. Segundo enlace revocado, primero activo. Escritorio/391 px y giro/puntos 3D verificados; sin errores de aplicación, una advertencia Three.Clock obsoleto.
- [x] 158 pruebas aisladas aprobadas; 22 tablas originales con huellas iguales excluyendo sólo nueva QA y derivados. Respaldo actual posterior a migración aditiva restaurado en tmpfs: 33 tablas/6 secuencias idénticas. Datos/credenciales fuera de Git; sin despliegue externo.
- [x] Checkpoint funcional 1a8d2c4 publicado en la rama; PR #2 privado actualizado/adjuntado, abierto en borrador y sin fusión. Head remoto y PR coincidentes al verificar.

Siguiente acción: revisión de Bryan del enlace activo privado en .local/validation/client-live-link.txt; vence el 31-10-2026 13:24, America/Lima. Detalle y recuperación en docs/HITO-17-filtros-pool-portal-cliente.md. Implementado/validado localmente, sin bloqueo; dominio/HTTPS y despliegue en instancia pendientes de otra intervención. Rama codex/flujo-informes-local. Fecha: 24-10-2026 14:03, America/Lima (UTC−05:00).

## Frente panel del cliente con sus entregas · 24-10-2026

Pedido vigente: listado de todos los informes entregados al cliente, búsqueda por OT, lector 3D/fotos y PDF por entrega. Contrato previo R117–R119 en specs/027-panel-cliente-entregas.md.

- [x] Raíz/rama/estado revisados; ficha customerId disponible y entregas inmutables. Definido vínculo explícito por UUID y acceso de panel separado del enlace individual.
- [x] TDD rojo (asociación 404) → verde final 159/159 en PostgreSQL efímero. 14 entradas aisladas/dos páginas, varias OT/versiones, duplicados, nombres iguales, vínculo inmutable/conflicto, sesiones cruzadas/caducidad/revocación y PDF exacto. No se cargó esa prueba sintética en la BD de trabajo.
- [x] Panel por ficha UUID y enlace revocable, búsqueda por OT, tarjetas/paginación, lector existente/3D/puntos/fotos/PDF y vuelta con búsqueda conservada. Worker en Compartir permite alta/vínculo y acceso del panel. API/web activados en Docker.
- [x] UI real San Martin/OT 2321/INF-000009 V2, única entrega vinculada: búsqueda vacía/existente, 3D/punto 1/Image50 original/detalle, vuelta y PDF de 8 páginas idéntico. Sigue funcionando tras cerrar sesión del trabajador; 391 px sin desbordamiento.
- [x] Respaldo previo a migración 160 restaurado 33 tablas/6 secuencias idénticas. Después de migrar/vincular, las 33 tablas anteriores y secuencias conservaron huellas; sólo 4 tablas nuevas. Logout posterior elimina su sesión de trabajador como corresponde. Hito docs/HITO-18-panel-cliente-entregas.md.
- [x] Build final API/trabajador/prototipo/cliente y Nginx/Compose aprobados. UI final recargada, búsqueda repetible y controles redundantes retirados; 0 errores y 1 advertencia heredada Three.Clock en consola observada. Enlace de panel local abierto para Bryan.
- [x] Checkpoint funcional 850654d publicado; PR #2 privado actualizado/adjuntado, en borrador y sin fusión. Head del PR y rama remota coincidentes al verificar.

Siguiente acción: revisión de Bryan del panel cuyo enlace privado está en .local/validation/customer-panel-live-link.txt. Implementado/validado localmente; sin bloqueo ni despliegue externo. Cuentas con contraseña/invitaciones siguen fuera del incremento. Rama codex/flujo-informes-local. Fecha: 24-10-2026 14:43, America/Lima (UTC−05:00).

## Frente prueba real del panel con varias OT · 24-10-2026

Pedido vigente: probar informes reales del mismo cliente y distintas OT, búsqueda, abrir cada 3D y descargar cada PDF. Se usarán San Martin / OT 2321 existente y copias de verificación de fuentes OT 2323 y 2328, sin modificar originales ni considerar Finalizado una aprobación técnica.

- [x] Repositorio/estado/plan/corpus revisados. Confirmadas cabeceras reales y cliente; respaldo previo con restauración aislada terminado.
- [x] Copias reales OT 2323 (INF-000010/EV-2331, 12 fotos) y OT 2328 (INF-000011/EV-2332, 15 fotos), guardadas y finalizadas V2 desde UI; PDF/entregas añadidos al mismo panel de San Martin. Fuentes y 27 fotos cotejadas por SHA-256, sin asignar unidades/conclusiones ausentes ni coordenadas 3D inventadas.
- [x] Cliente sin sesión del trabajador: búsqueda exacta de cada OT, parcial 232 con tres resultados y 999999 sin resultados; giro en los tres 3D, fotos propias y selección aislada de vástago 2328. Cada PDF descargado coincide con su archivo: 2321/8 páginas, 2323/8 y 2328/10. Móvil con tres tarjetas sin desbordamiento; 0 errores y 3 avisos Three.Clock.
- [x] Detectada/corregida caché del HTML de acceso: prueba roja por falta de no-store, verde HTTP en raíz/ingreso y login UI sin recarga posterior. Docker web compilado/activado; R115 y harness/test-login-cache.ps1 actualizados.
- [x] Respaldo previo y final restaurados, 37 tablas/6 secuencias idénticas. Las filas previas de 37 tablas conservan huellas excluyendo sólo dos copias/derivados; avanzan únicamente contadores de informe y archivo. Evidencia y límites en docs/HITO-19-prueba-real-panel-varias-ot.md.
- [x] Checkpoint funcional 3da5eac publicado; PR #2 privado actualizado/adjuntado, en borrador y sin fusión. Revisión remota/PR coincidente al verificar.

Siguiente acción: revisión de Bryan del mismo panel, ahora con tres OT reales. Prueba funcional terminada localmente, sin bloqueo ni despliegue externo. OT 2323 sin foto de llegada y fuentes nuevas sin conclusiones; se conserva el apartado vacío de la plantilla, incluida página separada en 2328. No equivale a aprobación técnica. Rama codex/flujo-informes-local. Fecha: 24-10-2026 15:08, America/Lima (UTC−05:00).

## Frente apartados vacíos, flechas 3D y semáforo · 24-10-2026

Pedido vigente: omitir llegada sin foto y conclusiones vacías, volver a probar PDF; abrir 3D siempre con separación mínima y flechas aproximadas que permitan consultar fotos/observaciones. Añadir semáforo verde/buen estado, amarillo/trabajo menor, rojo/requiere trabajo y documentar su uso; neutro sin evaluación y asignación manual. R120–R122 en specs/028-apartados-vacios-referencias-3d.md.

- [x] Raíz/estado/plan y render/layout/visor revisados. El fondo de portada contiene llegada impresa; se debe ocultar sin cubrir máquina/pie. Puntos previos conservados; las nuevas referencias por pieza serán de consulta y no diagnósticos/coordenadas inventados.
- [x] TDD rojo/verde de secciones, referencias y semáforo. Final 165/165 en PostgreSQL efímero nuevo, incluida persistencia/reapertura/limpieza y rechazo de estados inválidos. Compilaciones API/trabajador/prototipo/cliente aprobadas.
- [x] Docker activado; visor abre/restablece en 0, flechas siguen giro, clic/teclado muestran evidencia propia. Referencias por pieza sin inventar puntos guardados; punto 1 de OT 2321 conserva Image50 y su detalle/receta. Móvil 391 px: cinco etiquetas dentro del área, sin solapamiento ni desbordamiento.
- [x] Semáforo manual por pieza/punto, herencia y proyección permitida; colores/etiquetas en modelo/flechas/evidencia y leyenda. Cliente sólo lectura; histórico no clasificado permanece neutro. Uso explícito en SDD R122; no equivale a aprobación técnica.
- [x] PDF nuevos archivados y descargados desde panel sin sesión del trabajador: OT 2321/8, 2323/8 y 2328/9 páginas (antes 10). SHA-256 iguales al archivo; portada 2323 sin llegada y última página 2328 sin conclusión vacía revisadas. Misma versión V2, anteriores intactos.
- [x] Filas previas de 37 tablas conservadas; sólo +3 archivos, +3 entregas, +3 eventos y +3 asociaciones. Respaldo previo y final restaurados: 37 tablas/6 secuencias idénticas. Evidencia en docs/HITO-20-apartados-vacios-flechas-semaforo.md.
- [x] Checkpoint funcional d0df321 publicado; PR #2 privado actualizado/adjuntado, en borrador y sin fusión. Head del PR y rama remota coincidentes al verificar.

Siguiente acción: revisión de Bryan de los PDF y visor actualizados. Implementado/validado localmente, sin bloqueo ni despliegue externo. Clasificación manual disponible, sin diagnosticar por palabras. Rama codex/flujo-informes-local. Fecha: 24-10-2026 15:44, America/Lima (UTC−05:00).

## Frente comprobación real de semáforo · 24-10-2026

Pedido vigente: asignar colores a piezas/puntos de un informe real, guardar y reabrir desde el panel del cliente. Corrección: Sin clasificar sustituye el neutro confuso Sin evaluar; observaciones/recomendaciones conservadas.

- [x] INF-000009/EV-2330/OT 2321: revisión de comprobación real identificada en el nombre, reapertura V3, guardado V4 y cierre V5. V1–V5 y entregas anteriores conservadas. Asignaciones visuales de prueba, sin aprobación técnica.
- [x] Cuatro piezas clasificadas por UI; punto 1 amarillo + rojo, punto 2 amarillo y punto 3 rojo. Guardados reabiertos y nueva entrega V5 consultada/recargada desde el panel, con trabajador desconectado. Modelo/flechas/lista/evidencia con semáforo, franjas y selección reforzada; Mostrar todas las piezas visible. Neutro Sin clasificar.
- [x] TDD rojo → 166/166 aisladas; compilación API/trabajador/prototipo/cliente y Docker local. PostgreSQL conserva contenido V2/V5 salvo nombre y clasificaciones: 15 fotos, 3 puntos y 4 recetas. Móvil 391 px con 5 flechas sin solaparse/desbordar; 0 errores en consola observada. PDF V5 descargado con SHA-256 idéntico al archivo. Respaldos previo/final restaurados, 37 tablas/6 secuencias iguales. [Hito 21](docs/HITO-21-semaforo-guardado-cliente.md).

Siguiente acción: revisión de Bryan de la entrega V5 en el panel del cliente. Implementado y validado localmente; sin bloqueo ni despliegue externo. Rama codex/flujo-informes-local. Fecha: 24-10-2026 16:02, America/Lima (UTC−05:00).

## Frente jerarquía y clasificación semántica · 24-10-2026

Pedido vigente: pieza única con puntos debajo, sin nombres duplicados; clasificación semántica de texto persistida/configurada en PostgreSQL y replicable en nuevos informes. Adaptador futuro de visión/LLM documentado, sin conexión externa actual. Contrato specs/029-clasificacion-semantica.md.

- [x] Pieza única con sus puntos debajo; etiquetas sin duplicados, un clic enfoca y filtra evidencia, sin lista global ajena ni Sólo esta pieza. Mostrar todas y casillas conservados. UI real tapa/camisa/punto y 391 px sin desbordamiento; datos históricos intactos.
- [x] R125 implementado con e5-small q8 local: criterios/umbrales versionados, ejecuciones con entrada/hash/perfil/evidencias y vínculo a revisión en tres tablas PostgreSQL. Clasificar texto aplica al borrador; Guardar persiste; bajo margen o ambigüedad queda pendiente. Corrección manual disponible. TDD rojo real → 168/168 aisladas, incluido cambio de configuración/perfil y texto obsoleto. Builds API/tres entradas web aprobados.
- [x] OT 2321/INF-000009 V8 semántica: camisa/tapa/pistón amarillo y vástago rojo; tres puntos, 15 fotos y cuatro recetas conservados. Réplica nueva INF-000014 V1 con ejecución/vínculo propios y resultados iguales; queda Borrador sin entrega. Cliente V8 reabierto/recargado sin sesión trabajador, PDF idéntico al archivo y conservación V2/V8 salvo metadatos/clasificaciones comprobada. Respaldos previo 37 tablas/6 secuencias y final 40/7 restaurados. [Hito 22](docs/HITO-22-jerarquia-clasificacion-semantica.md).

Siguiente acción: revisión de Bryan de la jerarquía y propuestas semánticas de V8. Visión/LLM futuro documentado; OpenAI texto/imagen/JSON verificado, sin API externa activada. Implementado/validado localmente, sin bloqueo ni despliegue externo. Rama codex/flujo-informes-local. Fecha: 24-10-2026 16:26, America/Lima (UTC−05:00).

## Frente prueba semántica con otras OT · 24-10-2026

Pedido vigente: clasificar otros informes reales con textos distintos, guardar y reabrir desde panel cliente; comprobar colores y puntos por pieza. Casos seleccionados OT 2323/INF-000010 y OT 2328/INF-000011, mismo cliente y textos reales conservados. Sin cambios de configuración para forzar colores.

- [x] Respaldos previo 173434 y final 174932 restaurados: 40 tablas/7 secuencias idénticas. Revisiones/entregas anteriores conservadas; textos/lecturas y 27 fotos mantienen sus bytes. Se documentaron metadatos añadidos de giro auto/snapshot de cliente, sin afirmar igualdad literal de JSON.
- [x] OT 2323/INF-000010 V7: referencias camisa/vástago; OT 2328/INF-000011 V5: camisa/tapa. Ejecutado modelo local real con configuración 1 sin cambios, guardado y vínculo comprobados. Los 8 componentes y 4 puntos quedaron Sin clasificar por cobertura insuficiente de cláusulas. No se forzaron colores.
- [x] Entregas nuevas abiertas desde panel, búsqueda por OT, puntos/fotos/observaciones propios e iguales después de recargar. PDF descargados con SHA-256 idéntico al archivo. Control anterior OT 2321 V8 conserva rojo y amarillo; cliente sin errores observados y 7 avisos Three.Clock.
- [x] Corregido fallo R126 de anclaje retirado al crear punto: rojo real → 169/169 aisladas; API/tres builds web Docker y creación/guardado UI comprobados. [Hito 23](docs/HITO-23-prueba-semantica-otras-ot.md).
- [x] Ampliación y repetición autorizadas después: configuración 2 y prueba documentadas en el frente R127 siguiente. Revisión técnica de etiquetas continúa pendiente.

Siguiente acción: revisar los criterios semánticos y ampliar ejemplos validados antes de repetir la evaluación de cobertura. Prueba de conservación/cliente terminada localmente; sin bloqueo técnico, sin API externa ni despliegue externo. Rama codex/flujo-informes-local. Fecha: 24-10-2026 17:52, America/Lima (UTC−05:00).

## Frente ampliación de ejemplos reales · R127 · 24-10-2026

Pedido vigente: ampliar ejemplos documentales, repetir OT 2323/2328, conservar configuración/resultados en PostgreSQL sin colores por OT. Mismo motor/modelo/umbrales para comparar el efecto de los ejemplos.

- [x] Configuración 2 activa: 40 citas nuevas de 19 documentos, más 10 referencias previas intactas. Documento/SHA/página/texto verificados en PostgreSQL. Fuentes de contraste 2323/2328 excluidas de la selección. Etiquetas propuestas pendientes de revisión; no entrenamiento ni precisión industrial validada.
- [x] Importador Docker reproducible: cita falsa/hash incorrecto/umbral cambiado/versión obsoleta rechazados; activación transaccional y versión previa conservada. SDD R127, rojo real → 170/170 aisladas y API compilada/activada. Web sin cambios.
- [x] OT 2323 V10: camisa/vástago amarillo+rojo, tapa/pistón amarillo, dos puntos mixtos. OT 2328 V8: camisa/tapa mixtos, vástago rojo, pistón amarillo, dos puntos mixtos. 8 piezas/4 puntos completos frente a todos pendientes antes; 23 cláusulas aceptadas. Seis frases comunes a ejemplos de otros documentos: cobertura, no exactitud.
- [x] Ejecuciones, vínculos y niveles aplicados iguales en PostgreSQL. Cliente sin sesión trabajador: búsqueda, ambos puntos de cada OT, fotos propias y recarga conservados. Igualdad completa del resto del JSON al retirar sólo tres campos de clasificación; 27 fotos, textos, cotas, posiciones y recetas intactos. PDF V10/V8 descargados con hash/bytes idénticos al archivo. Consola sin errores observados, cuatro avisos Three.Clock.
- [x] Respaldos previo 182229 y final 182814 restaurados: 40 tablas/7 secuencias idénticas. Fuentes, configuración JSON y evidencia fuera de Git. [Hito 24](docs/HITO-24-ejemplos-reales-clasificacion.md).
- [ ] Revisión técnica de niveles propuestos y evaluación de precisión con etiquetas independientes antes de usarlo como criterio industrial.

Siguiente acción: revisión de Bryan de ambas entregas y de los criterios propuestos; no hay bloqueo técnico. Implementado/validado localmente, sin API externa ni despliegue externo. Rama codex/flujo-informes-local, único worktree en esta raíz. Fecha: 24-10-2026 18:30, America/Lima (UTC−05:00).

## Frente contraste con documentos nuevos y ambiguos · R128 · 24-10-2026

Pedido vigente: probar otros informes no usados en los ejemplos, revisar ambigüedades, guardar y reabrir en el panel del cliente verificando colores/puntos.

- [x] OT 2325/2333/2349 fijadas antes de inferir; sus documentos no aportaron citas a la configuración 2. Modelo/motor/50 ejemplos/umbrales idénticos antes/después; sin nuevas reglas ni textos añadidos a ejemplos durante esta prueba.
- [x] Copias INF-000021/22/23 V6 con textos/fotos reales y fuente/hash. 10/14 componentes y 4/6 puntos clasificados; cuatro componentes y dos puntos pendientes conservados. 22 cláusulas: 18 aceptadas y cuatro con margen insuficiente; seis frases comunes a ejemplos. Cobertura/abstención, no exactitud industrial.
- [x] Auditoría de márgenes por cláusula y revisión documental: planear, rehusar, pulido ya realizado y sellos usados/sin garantía pendientes. Discrepancia de OT 2349 entre pulido realizado y fabricar vástago registrada sin alterar fuente. Cinco notas privadas en PostgreSQL; no aprobación experta ni detección automática de contradicciones.
- [x] Seis puntos aproximados creados por UI; fotos propias de acercamiento seleccionadas y posiciones conservadas. Entregas V6 en San Martin, Gestión Minera Integral y UNIMAQ por UUID correcto. Trabajador desconectado; búsqueda/apertura de ambos puntos/recarga con estado, foto y observación idénticos en los tres paneles. Capturas WebGL y consola sin errores observados; avisos heredados Three.Clock.
- [x] Aserciones Docker: 40 fotos conservan bytes/hash, textos/listas iguales a la preparación documental y niveles iguales entre ejecución, vínculo, informe y proyección. Metadatos privados excluidos del cliente. Fuentes/páginas/evidencias/informes originales/corpus/configuraciones con huellas iguales.
- [x] Respaldos previo 190220 y final 191332 restaurados: 40 tablas/7 secuencias idénticas a cada origen. [Hito 25](docs/HITO-25-documentos-nuevos-y-ambiguedades.md). Sin cambio de TypeScript/esquema; verificación focal de datos/UI, no repetición de suite general. Cotas no transcritas en estas copias de clasificación; originales íntegros, sin cotejo completo PDF/Word.
- [ ] Revisión técnica del responsable de las cuatro cláusulas pendientes y de la discrepancia de 2349 antes de modificar ejemplos o criterios.

Siguiente acción: revisar con Bryan los casos pendientes documentados; prueba solicitada de clasificación/conservación/cliente terminada, sin bloqueo técnico. Todo local/Docker, sin enviar enlaces ni documentos fuera del equipo y sin despliegue externo. Rama codex/flujo-informes-local, único worktree en esta raíz. Fecha: 24-10-2026 19:15, America/Lima (UTC−05:00).

## Objetivo activo · Madurez de producto · 24-10-2026

Pedido vigente: UX/UI más sencilla, automatización, RAG y generación eficientes, seguridad y análisis modernos/3D en todo el sistema. Precisión recibida: Jev de TypeSafe (clasificación por puntuaciones), evaluación de la alternativa OpenAI y filtro contra prompt injection. [Objetivo completo, frentes y aceptación](specs/030-madurez-asistencia-segura.md).

- [x] Estado real confirmado: único worktree, rama codex/flujo-informes-local, HEAD 1a759e5 limpio al iniciar. Modelos actuales locales y corpus privado.
- [x] Investigación oficial: Jev 1.14 anunciado y OpenAI Decisions beta con gpt-6-luna; distinguir probabilidad, similitud y aprobación técnica. Sin llamadas externas ni consumo de API activados.
- [x] R129: diagnóstico por cláusula y GET protegido, Revisar propuesta en componente/visor, cita del ejemplo/configuración exacta y error accionable al editar texto. Caché de ejecución antes de inferir y vectores de ejemplos acotados; modelo caído/perfil distinto no se reutiliza. Corrección manual no puede atribuir niveles cambiados a la ejecución anterior.
- [x] R130: primera capa versionada de señales conocidas, Unicode y límites; observación/recomendación/puntos contaminados quedan pendientes sin vectorizar su texto. RAG pone fuente nueva en cuarentena y revalida búsqueda/resolución heredadas. No es protección universal ni se evaluó aún un clasificador externo de inyección.
- [x] TDD rojo de tres comportamientos → 175/175 aisladas, API/tres entradas web Docker. Copia real INF-000030 V1 (OT 2325): propuesta/cita guardadas y reabiertas; cambio temporal de texto invalida la antigua, restaurar recupera. 391 px sin desbordar; cliente sin controles/datos internos, con sesión trabajador cerrada. API y rag-worker usan la misma imagen nueva. [Hito 26](docs/HITO-26-asistencia-explicable-y-control-texto.md).
- [x] Control de ejecución real: reutilización por mismo ID, entrada adversaria `unsafe_text` con perfil `no-text`, ejemplo QA de inyección en cuarentena/deshabilitado. 1.892 fragmentos revisados por señales: sólo el control QA marcado; no equivale a tasa de detección/calidad industrial. Respaldos previo 230707 y final 231600 restaurados: 40 tablas/7 secuencias iguales a cada origen.
- [x] R131: contexto por sección, tres referencias literales/6.000 bytes UTF-8, deduplicación y exclusión de frases ya escritas, metadatos permitidos y política/huellas inmutables en PostgreSQL. Textos similares junto a recomendaciones con aplicación/Deshacer, fuente revalidada y firma contra respuestas obsoletas. No hay API generativa activada ni medición real de tokens.
- [x] TDD rojo → 181/181, API/tres entradas web Docker; seis búsquedas reales OT 2323/2325/2328 de 3.027–3.540 bytes, recuperadas iguales. INF-000030 V3 guarda texto/contextId y se reabre; V4 restaura textos/fotos/listas/ejecución originales, manteniendo historial. Bloque nuevo de 306 px sin desbordar en viewport 391 con preview/sidebar plegados. Sesión QA cerrada. [Hito 27](docs/HITO-27-contexto-por-seccion.md).
- [x] Respaldos previo 232818 (40 tablas/7 secuencias) y final 233737 (41/7) restaurados idénticos a cada origen. 34 tablas anteriores conservadas; seis cambian por guardado/aprendizaje/clasificación QA, única tabla nueva rag_contexts. Corpus/originales/entregas sin cambios.
- [ ] Continuar los cinco frentes del objetivo: evaluación comparativa etiquetada, generación/RAG con contexto y tokens acotados, controles operativos y análisis/3D. Este incremento no demuestra madurez completa.
- [x] R135: INF principal en Resumen/Evaluaciones/captura/lector/diálogos; EV histórico conservado, correspondencia por UUID desde índice protegido, búsqueda por INF y nombre de OT. Borradores Sin guardar y referencia adicional ante EV repetido; sin renumerar ni adelantar revisión. Cotejados 15 informes, incluidos tres EV-2332 con sus INF distintos. Estado Finalizado confirmado prevalece en fila/filtro/Resumen; abrir sigue comprobando el servidor.
- [x] R132: procedencia por componente/punto y vínculos inmutables en PostgreSQL, históricos globales conservados. Editar sólo deja pendientes las propuestas dependientes, sin color heredado; permite guardar sin inferir. Actualizar semáforo desde captura y mismo control en visor. Manual conservado y retorno explícito a automático; respuesta atrasada no pisa texto/decisión posterior ni un cierre.
- [x] TDD rojo → 186/186 aisladas y API/tres entradas web Docker. INF-000030 V5 conserva vástago/punto pendientes tras guardar/reabrir; V6/V7 verifican Manual conservado al actualizar; V8 vuelve expresamente a propuestas. Textos/fotos/listas/posiciones/recetas/colores originales cotejados; ejecución original reutilizada, seis asociaciones actuales y guardado idéntico sin nueva versión. Control móvil dentro de 391 px. [Hito 28](docs/HITO-28-clasificacion-al-editar.md).
- [x] Respaldos previo 234826 (41 tablas/7 secuencias) y final 20261025-000030 (42/7) restaurados idénticos. 37 tablas anteriores intactas; cambian sólo guardados/versiones y aprendizaje QA, nueva tabla de asociaciones. Sesión QA cerrada, datos/entregas anteriores preservados.
- [x] R133: borradores/fotos en IndexedDB nativo con migración atómica, claves anteriores intactas, estado/error visible y descarga JSON. Sólo escribe informes con cambios efectivos, evita revisión al abrir sin editar, no borra registros ajenos ni inventa demos. Conservar en navegador y salir espera la transacción y permanece si falla; Guardados disponible aun sin registros locales.
- [x] Rojo inicial y regresión adicional de apertura sin cambios → 194/194 aisladas; API y tres entradas web compiladas/activadas en Docker, API/rag-worker con la misma imagen. Navegador migró 16 registros, recuperó una edición sin guardar en servidor y foto tras recarga; dos pestañas rechazaron sobrescritura, permitieron descarga y conservaron la primera edición. Restaurado campo temporal; V8/13 fotos/textos/puntos/recetas/colores cotejados. Las 42 tablas/7 secuencias conservan sus huellas, sesiones QA cerradas y dos consolas finales sin errores observados. [Hito 29](docs/HITO-29-borradores-con-fotos.md). Cuota/denegación/interrupción simuladas, sin garantizar retención nativa ni importación automática del JSON.
- [x] R134: pliegue de preview/barra al cruzar 900/780 px, retorno de foco, reapertura manual y columnas sin mínimo que desborde. Prueba real 1280/901/391/410 px conserva texto y pestaña, sin superposición automática ni desborde en ese recorrido. Volver a escritorio no reabre paneles; no cerrar un panel manual por cada resize.
- [x] R134–R135 rojo de identidad/estado obsoleto → 197/197 aisladas, API/tres entradas web Docker y misma imagen API/rag-worker. Búsqueda/apertura INF-000030/OT 2325, INF-000010/OT 2323 en sólo lectura y diálogo INF-000011/OT 2328 cancelado. Campo temporal restaurado, V8 intacta, 42 tablas/7 secuencias con huellas idénticas y consola final sin errores observados. Sesión QA cerrada. [Hito 30](docs/HITO-30-captura-adaptable-identidad.md). Índice no es suscripción en tiempo real ni contenido unificado de toda la BD; sigue pendiente evaluar el producto completo.

- [x] R136: adaptadores local/Jev/OpenAI con contrato común, cláusulas y varios niveles, guardas previas a red, HTTP fijo/acotado sin redirecciones/reintentos automáticos y salidas/uso validados. Modelo fijado y configuración privada opcional; externos ausentes/corruptos/deshabilitados no llaman ni caen silenciosamente en otro proveedor. Similitud local distinta de probabilidad remota; uso desconocido null.
- [x] Administración → Clasificadores: versión/pieza resuelta por UUID, lectura SQL sólo de campos necesarios, evaluación explícita e historial de las últimas 30. Entrada/configuración/política completa/modelos/uso conservados en tabla inmutable, sin modificar el informe ni aplicar colores. Respuestas antiguas protegidas; resultado recibe foco al abrir. Política vigente v1.1 revisa pieza y ejemplos en la pregunta de seguridad; las dos trazas iniciales locales v1 conservan su política y sus resultados.
- [x] Rojo de operación ausente → 204/204 aisladas y API/tres entradas web Docker. Fixtures remotos y servidor HTTP de prueba verifican formato, varios niveles, abstención, guardas, cambio de modelo, tamaño, 429, timeout y redirección; no API real. Dos casos locales OT 2325/V8 combinado y OT 2333/V6 pendiente por bajo margen reproducidos exactamente y reabiertos tras recarga/entrada nueva. 391 px sin desborde, consola sin errores observados y sesiones QA cerradas. [Hito 31](docs/HITO-31-evaluacion-clasificadores.md).
- [x] Respaldos previo 005511 (42 tablas/7 secuencias) y final 010418 (43/7) restaurados idénticos a sus orígenes. Las 42 tablas previas intactas, única tabla nueva decision_evaluations con dos registros; informes/versiones/entregas sin cambios. Fuentes y claves siguen fuera de Git. Archivo de configuración externa ausente, Jev/OpenAI sin llamadas ni consumo medido.
- [ ] Comparación con APIs reales, conjunto etiquetado independiente y calibración/calidad de guardas; generación tipada con contexto y consumo real, RAG y análisis/3D. El incremento de adaptadores no demuestra el objetivo completo ni exactitud industrial.

- [x] R137: conjunto administrativo inmutable por configuración/versiones de informe, separación documento/hash/OT y texto/cláusulas normalizados, fuentes/OT desconocidas o discordantes excluidas y duplicados detectados. Criterios iniciales sin fuente verificados exactamente contra la migración conservada; cualquier otro ejemplo sin procedencia cierra la selección independiente. Configuración 2 intacta. Revisiones de etiquetas separadas, con revisor declarado/motivo, CAS y retirada; evaluación local explícita con configuración congelada.
- [x] Administración → Clasificadores → Revisar casos: conjunto real de 63 piezas, 10 disponibles de cinco informes/OT y 53 excluidas, cero revisiones técnicas inventadas. Reapertura tras recarga/entrada nueva, casillas que no se arrastran al cambiar de pieza y 391 px sin desborde. Texto cotejado con versiones inmutables y selección reproducida exactamente. Una evaluación histórica compatible, con abstención; exactitud null, sin confundir cobertura con aciertos. [Hito 32](docs/HITO-32-conjunto-evaluacion-independiente.md).
- [x] Rojo de operación ausente → 207/207 aisladas; API/tres entradas web Docker. Autorización, exclusiones/procedencia, 409, retirada, inmutabilidad, versión/configuración congeladas y métricas con etiquetas/no disponibles/abstención/modelos separados. Consola del recorrido sin errores ni advertencias observados y sesiones QA cerradas.
- [x] Respaldos previo 012712 (43 tablas/7 secuencias) y final 013642 (45/7) restaurados idénticos. Las 43 tablas anteriores y secuencias intactas: sólo se añaden decision_datasets (un conjunto) y decision_dataset_reviews (cero filas reales). Informes, versiones, fotos, colores, puntos y entregas sin cambios; Jev/OpenAI sin configuración ni llamadas externas.
- [ ] Revisar técnicamente las diez piezas disponibles y ampliar etiquetas/documentos/puntos; comparar calidad y calibración antes de afirmar exactitud. Generación tipada con contexto/uso medido y los demás frentes completos continúan pendientes.

- [x] R138: propuestas de recomendaciones desde contexto RAG, selección literal local y adaptador OpenAI Responses separado de Jev/Decisions. Salida estructurada/citas/números/guardas, abstención, presupuesto de tamaño/salida/tiempo, proveedor fijo y configuración privada independiente deshabilitada por defecto. Caché y bloqueo no bloqueante de solicitudes idénticas; tokens desconocidos null. Trazas inmutables en rag_proposals y pertenencia/texto/procedencia validados al guardar. Copias retiran vínculo de propuesta ajeno.
- [x] Textos similares → Unir referencias → selección explícita → Aplicar, con citas/uso en detalle, ancho completo y sin duplicar la lista original. Ninguna casilla marcada por defecto; Deshacer exacto, respuestas obsoletas protegidas y fuentes revalidadas. Redactar con IA sólo aparece con configuración válida; no se presenta selección literal como LLM.
- [x] Rojo 404 → 212/212 aisladas; API/tres entradas web Docker. Incluye contratos remotos simulados, guardas/citas/números, rechazo/incompleto/uso/modelo/tamaño/429/timeout simulado, dos solicitudes simultáneas con una sola llamada al transporte, CAS/procedencia/rollback/inmutabilidad/copia y fuentes deshabilitadas. UI real 391 px sin desborde observado; consola sin errores/advertencias del recorrido y sesión QA cerrada. [Hito 33](docs/HITO-33-propuestas-con-evidencia.md).
- [x] INF-000030/OT 2325: tres contextos nuevos y una propuesta literal reutilizada, cero llamadas externas. Aplicación/Deshacer, guardado V9 y reapertura con procedencia; PDF ARC-000023 y Word ARC-000024 archivados. Ocho páginas por formato; Word con 133 nodos editables y 14 medios, párrafo conservado sin recorte en su página. Render offline con skill Documents y verificador Docker propio repetido, sin instalar LibreOffice en Windows.
- [x] V10 restaura íntegros contenido/hash V8, 13 fotos, colores, puntos y recetas, confirmado en navegador. V9/archivos quedan identificados en historial QA; ninguna entrega al cliente. 38 tablas previas intactas; las siete con acciones QA reproducen sus filas anteriores al excluir sólo los registros nuevos/restaurar la fila original de esa copia. Sólo secuencias guardados 37→39 y archivos 22→24 cambian, sin renumerar informes. Respaldos previo 014716 (45/7) y final 020359 (46/7) restaurados idénticos; privados fuera de Git.
- [x] R139: corregida la hoja Word sin lecturas mediante cuatro esquemas originales y 32 cotas base editables, unidades explícitas, continuación y multietapa; comprobación detallada en el frente R139 siguiente y [Hito 34](docs/HITO-34-control-dimensional-word.md). No se declara equivalencia completa Word/PDF ni prueba en Microsoft Word de escritorio.
- [ ] Continúan revisión técnica de diez casos, comparación/calibración reales y calidad de guardas, generación de otras secciones/consumo real, controles operativos y análisis/3D del objetivo completo. APIs siguen sin acceso configurado; hay trabajo local independiente.

Siguiente acción: R139, reproducir en TDD y corregir el control dimensional Word usando el formato y los esquemas existentes; renderizar Word/PDF y preservar el informe original. Después continuar los cinco frentes completos, sin reducirlos a propuestas locales ni confundir fixtures con calidad remota. La pregunta sobre acceso API sigue pendiente, sin pedir claves por chat; no es bloqueo del trabajo local. Objetivo activo, sin bloqueo técnico y sin despliegue externo. Fecha: 25-10-2026 02:10, America/Lima (UTC−05:00).

### Aclaración de Jev y revisión de alternativas · 25-10-2026

- [x] Respuesta de Bryan incorporada: Jev de TypeSafe para decisiones/probabilidades y filtro de instrucciones maliciosas. Fuentes oficiales de Jev 1.14.0, probabilidad/confianza y OpenAI Decisions reconsultadas; precisiones añadidas al SDD 030 sin cambiar la política ni los umbrales. Clasificación mecánica y revisión de inyección permanecen separadas.
- [x] Verificado código de adaptadores existentes y ausencia del archivo privado de activación. Repetición focal en Docker sin red externa, sin volúmenes ni BD de trabajo: 6/6 contratos aprobados, incluidas incertidumbre, señales previas a red, respuestas inválidas, timeout y redirección. Evidencia: `.local/validation/jev-clarification-contracts.log`. Son pruebas simuladas; no miden calidad, coste ni disponibilidad de cuentas.
- [ ] Comparación real local/Jev/OpenAI con etiquetas independientes revisadas y calibración, además de evasiones/falsos positivos del filtro. No se enviaron informes a proveedores ni se cambiaron colores o datos guardados. R139 se valida después en su frente propio; la aclaración de modelos no activa APIs.

Siguiente acción del frente: conservar R139 como trabajo local en curso; para la evaluación remota, comprobar acceso/modelos y configuración privada antes de ejecutar una comparación explícita. Objetivo general activo. Fecha: 25-10-2026 02:21, America/Lima (UTC−05:00).

## Frente control dimensional editable en Word · R139 · 25-10-2026

- [x] SDD previo, rojo de hoja sin bloques → implementación con cuatro dibujos originales separados y 32 cotas base en texto Word editable. A1–A4 en fila, nombres/símbolos compartidos, unidades sólo explícitas, valores largos completos en continuación y cuerpos por etapas/capacidad; exportar no modifica la entrada. [Hito 34](docs/HITO-34-control-dimensional-word.md).
- [x] Render detectó salto de tapa/pistón y nueve páginas; cuadrícula/interlineado corregidos. Verificador offline falla sobre el archivo defectuoso y aprueba ocho páginas/cuatro bloques en una hoja. Otro rojo reprodujo medidas cortas enviadas innecesariamente a continuación; ancho de celda Word corregido y caso real final con A4 125,3 mm y F 1/2 pulg visibles. Verde final 216/216 en PostgreSQL efímero nuevo y API/tres entradas web Docker.
- [x] INF-000030/OT 2325 V10: Word ARC-000027 y PDF ARC-000026, ocho páginas; Word con 201 nodos editables/18 medios, cuatro esquemas en página 6. Caso temporal de captura con medidas/unidades y dos cuerpos intermedios: once páginas Word/PDF, 289 nodos/20 medios, literal largo/XML completo. Son entradas QA, no mediciones de campo; no se guardaron en PostgreSQL ni se entregaron. Renderer Documents y verificador Docker offline, hojas completas inspeccionadas. Las 13 fotos derivadas del Word son idénticas por hash al Word anterior.
- [x] V10/fila/contenido/hash/fotos/colores/puntos/recetas intactos. Se retiraron tablas/lecturas QA del navegador; queda borrador sin lecturas con claves vacías, no restauración byte a byte. Guardados vuelve a V10/ocho páginas. Consola final sin errores/advertencias observados y sesión QA cerrada. ARC-000025 conserva el primer Word de diagnóstico, sin sobrescribirlo.
- [x] 44 tablas con huellas iguales; las otras dos conservan todas sus filas previas al excluir sólo tres archivos/eventos nuevos. Sólo secuencia de archivos 24→27, otras seis iguales. Respaldos previo 022302 y final 023753 restaurados: 46 tablas/7 secuencias idénticas; último SHA-256 7589d9b3fb43848989bca074a6443d6fbf8fa4a51850d602e6839de40cacb330. Fuentes/evidencias privadas fuera de Git. API y worker activos desde 4a1c310f3705, web f216ff4075f6; verificador c332b7ed5af9.
- [x] Checkpoint funcional e3f4050 publicado en la rama; PR #2 actualizado/adjuntado, abierto en borrador y sin fusión. Revisión local, rama remota y head del PR coincidentes al comprobar. Detalle de R139 en Hito 34; sin despliegue externo.
- [ ] Siguiente frente de UX comprobado: Editar desde Guardados conserva siempre el borrador local; falta recuperar explícitamente la versión del servidor conservando la copia anterior. Cotejar además casillas auxiliares del formato y corregir el texto de automatización que presupone recomendaciones aprobadas. La hoja Word base reconstruye las 32 referencias canónicas; no se declara equivalencia pixel a pixel de todo el formato.

Siguiente acción: continuar con recuperación del guardado frente al borrador local, mediante SDD/TDD y conservación de datos. Revisión técnica de etiquetas, evaluación real/calibración Jev/OpenAI y guardas, otras secciones de generación, operación y análisis/3D mantienen el objetivo completo activo. Sin bloqueo técnico ni APIs externas activadas; sin despliegue externo. Fecha: 25-10-2026 02:40, America/Lima (UTC−05:00).

## Frente recuperación y paginación de llegada · R140/R141 · 25-10-2026

Pedido vigente: continuar la madurez del producto con recuperación segura, UX sencilla, reportes y evaluación de clasificación. Precisión recibida: Jev de TypeSafe, entrada de texto/probabilidades, alternativa de OpenAI y protección ante prompt injection. Fuentes oficiales reconsultadas: catálogo `jev-1.14.0`, OpenAI Decisions `gpt-6-luna`; acceso propio y calidad remota sin comprobar. No se activaron proveedores ni se transfirió el corpus.

- [x] R140: Continuar cambios/Recuperar guardado cuando hay cambios locales; copias atómicas IndexedDB con hash, revisión/contenido esperados, cola con autosave, listado ligero/descarga/recuperación. Cancelar/fallo/cuota/conflicto no reemplaza. Una copia antigua conserva su revisión base; finalizados siguen bloqueados. Sin nueva tabla ni ID de informe.
- [x] QA nativa real INF-000030/OT 2325 V10: cancelar, continuar, recuperar guardado y copia, recargar, entrada desde Evaluaciones y entrada limpia sin diálogo. Tres copias conservadas; recuperación final V10 con **53 campos exactos**, componentes/clasificaciones, llegada y `assemblyView` iguales al JSON original. Escritorio/391 px sin desborde y Escape/foco comprobados. Informe finalizado consultado en lectura. Sesión/pestaña QA cerradas; recorrido final tras recarga sin errores/advertencias de consola. Una lectura falló al recrear web y se recuperó con Reintentar, sin pérdida.
- [x] R141: ancho del comentario de llegada 450 puntos, continuación completa sólo si supera ese espacio, etiqueta humana y portada Ver continuación; sin foto se omiten comentario/encabezado de llegada en la salida. Navegación sin etiqueta repetida. La ficha conserva los datos ocultos.
- [x] TDD rojo de operaciones/paginación → **223/223** en PostgreSQL efímero recreado y retirado; API/tres entradas web Docker. Seis descargas reales sin guardar: Word/PDF corto **8 páginas**, largo **9**, sin llegada **8**, con 201/204/199 nodos editables y 18/18/17 medios. **13/13/12 fotos** idénticas por hash al Word anterior; literal largo una vez y negaciones intactas. Renderer Documents/verificador Docker offline y todas las hojas inspeccionadas; no prueba con Microsoft Word ni equivalencia visual integral. [Hito 35](docs/HITO-35-recuperacion-y-comentario-llegada.md).
- [x] Conservación exacta de fila V10, **46 tablas/7 secuencias** y coincidencia con respaldo `delivery-20261025-023753` ya restaurado, SHA-256 `7589d9b3fb43848989bca074a6443d6fbf8fa4a51850d602e6839de40cacb330`. Ninguna versión/entrega/archivo archivado nuevo. Evidencias/copias/fotos privadas fuera de Git. API/rag-worker misma imagen, db/api/vectorizer saludables; web y rag-worker en ejecución sin healthcheck propio. Sin despliegue externo.
- [ ] Corregir el algoritmo heredado de Trabajos y conclusiones: la inspección encontró inferencia por palabras con riesgo de perder negaciones, reemplazo de conclusiones manuales y frases genéricas sobre tolerancias/presión/procedimiento sin fuente. Sólo se simplificó el texto visible; la corrección funcional **R142** requiere SDD/TDD, selección literal/revisión/Deshacer y conservación manual. No se ejecutó durante esta QA.
- [ ] Mantener revisión técnica independiente/calibración Jev/OpenAI y guardas, otras secciones de generación, campos auxiliares del formato, operación y análisis/3D dentro del objetivo completo. Porcentajes del proveedor, similitud coseno y aciertos medidos siguen separados; filtro de inyección no infalible.

- [x] Checkpoint funcional **818c61d** publicado en `codex/flujo-informes-local`; revisión local, rama remota y head del PR #2 coincidentes al consultar. Descripción actualizada con R140/R141 y límites, abierto en borrador y sin fusión. API/rag-worker `5f2fc08ddd7c`, web `e1db7c4983e7`, activos localmente. Esta anotación posterior sólo actualiza el seguimiento.

Siguiente acción: consolidación segura R142 antes de ampliar automatización; después continuar los demás frentes vigentes. Implementado y validado localmente R140/R141, checkpoint funcional publicado. Objetivo completo activo, sin bloqueo técnico. Rama codex/flujo-informes-local. Fecha: 25-10-2026 03:16, America/Lima (UTC−05:00).
