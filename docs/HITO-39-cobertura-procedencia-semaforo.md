# Hito 39 · Cobertura y procedencia del semáforo

Contrato R145 de `specs/030-madurez-asistencia-segura.md`. Rama `codex/flujo-informes-local`. Trabajo local; objetivo completo de UX, RAG/generación, calibración, seguridad y análisis/3D todavía activo.

## Uso

Resumen → Semáforo abre una vista opcional de decisiones guardadas. Piezas y puntos tienen alcances separados; no sumar sus cantidades como piezas físicas distintas. Buscar por INF/OT/cliente/título/pieza, filtrar estado/origen/nivel y paginar de ocho en ocho. Los contadores describen el tipo y búsqueda actuales, antes de los filtros de estado/origen/nivel; la lista muestra su propio total filtrado. Cambiar búsqueda o filtro vuelve a la primera página.

Cobertura vigente = objetivos con decisión persistida y no obsoleta / objetivos del tipo y búsqueda seleccionados. Es cobertura de captura, no precisión del modelo, probabilidad de fallo, reparación completada ni aprobación técnica. Sin objetivos se muestra guion/null. Los niveles vigentes son grupos exclusivos: Buen estado, Trabajo menor, Requiere trabajo o Menor + trabajo. Una mezcla cuenta una vez.

Origen distingue Manual explícito, Clasificación vinculada, color antiguo Sin procedencia y Sin decisión. Una ejecución de clasificación puede haber dejado un objetivo sin clasificar: tener origen no garantiza tener un nivel. Por actualizar excluye esa decisión de los niveles vigentes. El formato legado de runId por informe se interpreta como lo hace el visor, sin reescribirlo.

Un punto con decisión propia o independencia explícita no hereda. En otro caso usa la decisión de su pieza; Heredada de la pieza sólo se indica si existe valor o procedencia que heredar. La ausencia de decisión de la pieza no se presenta como una decisión heredada. Los identificadores de componente/parte/punto conservan la instancia, no sólo su nombre.

Una fila abre evidencia de la última versión canónica. Una fila de punto abre directamente su pieza/punto 3D, sólo consulta. Si el punto ya no aparece en esa versión, se informa y no se selecciona otro por coincidencia. Ver procedencia consulta la ejecución existente; configuración/identificador/motor quedan accesibles. Un histórico sin diagnóstico por cláusula lo indica y no fabrica ese detalle ni pide reclasificar desde la consulta. Editar sigue el recorrido existente con cierre/conflictos.

## Implementación

- `GET /api/local/overview/assessments`, protegido por sesión de trabajador y `no-store`. Una sentencia coherente proyecta metadatos de PostgreSQL; sin bytes de fotos, textos completos, recetas ni fuentes privadas. El agregador puro no ejecuta modelos ni infiere de observaciones.
- Resumen usa lista blanca de metadatos y conserva su contrato ligero: la proyección extendida de puntos/procedencia no se filtra a sus recientes/pendientes. Última versión por UUID; misma OT puede contener varios informes. Sin mezclar navegador, entregas o versiones históricas.
- El rótulo compacto compartido en Resumen/detalle/visor elimina repeticiones/alias literales y conserva etapas/posiciones diferentes. No altera nombres almacenados, números ni fotos.
- Carga/reintento/sesión vencida y respuesta inválida en español. Control de respuestas antiguas, foco de paginación, Escape propio y diseño móvil. Seleccionar un estado pendiente quita el nivel incompatible; seleccionar nivel quita el estado incompatible. La vista que no está abierta no hace su consulta.
- Sin tablas/migraciones, escrituras, nuevas clasificaciones, exportaciones ni entregas. Los semáforos de la lista son decisiones de pieza/punto; el color agregado de una pieza en 3D también puede combinar sus puntos, conforme al visor existente. No se afirma evolución mecánica sin identidad confirmada de equipo/instancia.

## Pruebas y límites

Rojo previo de endpoint/funciones ausentes y lector analítico. Casos aislados cubren mezcla exclusiva, manual/legado/clasificación, obsolescencia, herencia/independencia/runId legado, cero objetivos/null, filtros antes de páginas, lista blanca, 401/400, rótulos sin mutación y conservación de snapshots. HTTP de prueba comprueba respuesta vacía, cobertura inconsistente y error HTML sin red.

La prueba nativa detectó tres etiquetas de herencia sin decisión de origen; se reprodujo en rojo (`true !== false`) y se corrigió sin modificar los informes ni sus niveles. Verde final **245/245**, cero fallos en PostgreSQL `hpi_test` tmpfs nuevo/retirado; API/tres entradas web compiladas. No interpretar los fixtures como diagnósticos o informes reales adicionales.

## Validación local final · 25-10-2026

- Entrada nueva y vista global: 29/63 piezas con decisión vigente (17 menor, 6 requiere trabajo, 6 combinado) y 15/21 puntos (5 menor, 4 requiere trabajo, 6 combinado). Sin clasificar: 34 piezas y 6 puntos. Buen estado/Por actualizar/Manual/Sin procedencia registran cero en este conjunto actual; sus comportamientos positivos se prueban con fixtures aislados, sin fabricar datos reales. Procedencia de piezas: 34 clasificación/29 sin decisión; puntos: 18 clasificación/3 sin decisión. Tener origen de clasificación no implica disponer de nivel.
- OT 2323 y 2328: 4/4 decisiones de pieza vigentes en cada búsqueda. OT 2328 con dos puntos vigentes; clic en Tapa principal · Punto 2 abre sólo esa pieza/punto, niveles amarillo/rojo y su foto, sin edición. Se comprobó procedencia histórica de Vástago con configuración 2, identificador/motor guardados y ausencia de detalle por cláusula; ninguna acción de aplicar/reemplazar en consulta.
- Página 2/8 de piezas con ocho filas y foco en Siguiente. Filtros de nivel/estado incompatibles se limpian; conjunto sin coincidencias muestra guion y 0/0. Las tres etiquetas incorrectas de herencia desaparecen en la entrada final y conservan Sin clasificar/Sin decisión. Actividad mantiene 15 informes, 8 borradores/7 finalizados y 36 piezas por completar.
- Escritorio y viewport móvil 391 px sin desborde: análisis 344/344 con barra del navegador; durante diálogo 359/359 y escena 330/330. Punto 2 correctamente seleccionado también en móvil. Escape deja el diálogo padre y devuelve foco a su Cerrar cuando se abrió el 3D automáticamente desde la fila. Consola final sin errores/advertencias; sesiones/pestañas QA cerradas y viewport restablecido.
- **47 tablas y 7 secuencias exactamente iguales** al inicio y al respaldo `delivery-20261025-040420`, restaurado previamente; dump revalidado SHA-256 `9b688866ef675a096579fb308bdd32db9d336c9a706bb4831d0712dd7c0943d2`. No se creó copia redundante para una consulta sin mutación. Informes, versiones, colores, puntos, fotos/recetas, corpus, archivos y entregas intactos; no se volvieron a exportar Word/PDF cuyo contenido no cambió.
- API/rag-worker `39669d5cc52b`, web `edefb8d52485` activos en Docker local. db/api/vectorizer saludables; web/worker sin healthcheck propio. Sin ERROR/FATAL/panic observados en logs desde 04:42 America/Lima, sin afirmar revisión histórica o carga de producción. Datos/evidencia/credenciales/respaldos permanecen fuera de Git; detalles en `.local/validation/assessment-*`.

La vista describe decisiones persistidas, no validación industrial. Siguen abiertos Jev/OpenAI real, revisión/calibración humana, otras secciones de generación/RAG, cotejo de formato y operación. Siguiente: revisar recuperación/sugerencias de recomendaciones/conclusiones con citas y contexto acotado dentro del objetivo completo.
