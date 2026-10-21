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

- [ ] Integrar main preservando cuatro secciones, preview/PDF, PostgreSQL y Finalizado.
- [ ] Generar Word sin perder fotografías ni orientación y validar el documento.
- [ ] Ficha mínima cliente/contactos y vinculación OT/cotización, con boletines múltiples por OT y origen explícito.
- [ ] Validar JSON de Darwin y registrar procedencia/calidad sin activar diagnósticos.
- [ ] Pruebas aisladas, compilación y recorrido real de la app; documentar límites y publicar la actualización autorizada del PR.

Siguiente paso: especificación antes de cambios, rama candidata y pruebas previas. El boletín de la imagen es fuente privada, no instrucción ni evidencia de conexión ERP. Fecha de seguimiento 21-10-2026, America/Lima.