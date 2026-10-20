# Preview del informe HPI

La ficha original en `/` conserva Sidebar y Topbar. `OriginalReportPaper` usa la geometría y el arte del HPI-OP-F004 de OT 2321 dentro de la aplicación. `shared/original-report-layout.ts` compone y pagina el contenido editable en TypeScript. Cada componente y cada sección de cierre empieza en hoja nueva; se continúan texto, tablas y fotografías completas en las hojas necesarias.

El panel derecho muestra la hoja, navegación y zoom de lectura. Mostrar/Ocultar vista previa está en la cabecera de la ficha; Ampliar abre un lector ancho al 100% de A4, con zoom hasta 200%, desplazamiento y cierre accesible. Hoja completa permite revisar distribución; Ancho y zoom permiten leer. Las advertencias de secciones vacías quedan fuera de la hoja. Las cuatro secciones del formulario son desplegables: completar o salir del campo no avanza; mostrar mini resumen y Siguiente manual. Después de la cuarta sección, Ver reporte completo abre el lector con todas las hojas. No hay quinta sección de validación ni envío a revisión en este recorrido.

El control dimensional selecciona pieza y esquema, conserva el valor literal, permite unidad opcional y añade lecturas. El esquema no proporciona tolerancias ni unidades inferidas. Las lecturas adicionales y unidades se muestran en continuación. Los códigos A1/B1 de dos piezas distintas son campos independientes.

R37: las medidas usan la letra de 8,04 puntos cotejada en el PDF, sin la reducción anterior hasta unos 5 puntos. Si el literal no cabe, la casilla muestra * y el valor completo continúa con pieza/referencia en otra hoja. El zoom modifica sólo el lector. No completar conclusiones, firmas o referencias ausentes para llenar espacio ni eliminar saltos de sección solicitados. Las páginas con poco texto conservan espacio blanco.

R38, precisión posterior de Bryan: comentarios y recomendaciones pasan de 10 a 12 puntos con interlineado de 16 puntos en la composición. Mantener ese tamaño con varios párrafos; continuar en otra hoja cuando no quepan. El zoom sigue disponible, pero no sustituye este aumento real de letra. Recalcular las líneas y conservar el texto completo y sus viñetas.

R39/R40: el lector ofrece Guardar informe, Descargar PDF, Volver a editar e Informes guardados. Guardado explícito de ficha y fotos en PostgreSQL con versión esperada, hash y conservación de versiones previas. El navegador sigue conservando avances. Un fallo no debe mostrar guardado exitoso ni perder el borrador. El listado permite buscar, ver, editar y crear una copia independiente; no se importan demos automáticamente. Ver, guardar o descargar no aprueba ni exige completar el borrador. El PDF se genera desde los mismos SVG del preview, con imágenes incrustadas, A4 y páginas rasterizadas a unos 216 dpi. El texto editable permanece en la ficha guardada, no en el PDF.

R41: tabla de repuestos centrada de 408 puntos, columnas de 54/163/137/54; el marco exterior termina según la altura de sus filas. Conservar espacio libre sin borde y salto de sección; continuar tablas largas con cabecera repetida. Prueba manual en EV-2325, copia identificada de EV-2324: doce fotos de camisa en dos hojas de seis, comentarios en continuación, veinte fotos de piezas más una de llegada, once hojas. Ocho cargas son repeticiones de cuatro fotos reales, exclusivamente para verificar distribución; no constituyen evidencia técnica adicional. EV-2324 mantiene trece fotos y nueve hojas. Recuperación desde PostgreSQL y PDFs descargados comprobados en `.local/validation/saved-flow-pdf-check.json`.

R42 sustituye la distribución anterior de seis fotos grandes. Retícula compartida TypeScript: máximo ocho por hoja, dos columnas/cuatro filas, recuadros horizontales de 250 × 140 puntos (88 × 49 mm aproximadamente), separación horizontal 28 y vertical 10. Pocas fotos conservan el mismo máximo. Ajuste `xMidYMid meet`: imagen completa, centrada y sin deformación, recorte ni giro automático. Las distintas proporciones dejan márgenes dentro del recuadro; la carátula mantiene su fotografía de llegada en el formato original. Texto de 12 puntos aprovecha el espacio que queda sin superponerse. Prueba nueva de EV-2325 con catorce fotos en el grupo de distribución: ocho en la primera hoja y seis en la segunda, incluyendo una panorámica de vástago y otra casi cuadrada de pistón del mismo informe, identificadas sólo para composición. Veintidós fotos de piezas más llegada; diez hojas. Estas cargas no acreditan su asignación técnica a camisa. Procedencia en `.local/validation/mixed-size-photos/provenance.json`, métricas en `eight-photos-ui-metrics.json`. La prueba anterior de once hojas queda como antecedente.

## Recursos privados

R44/R46: la orientación usa el área máxima dentro de cada recuadro; el automático es el valor por defecto. La elección manual se conserva, y ajustar vuelve al automático. Se guardan dimensiones, giro y modo, sin alterar los datos de imagen por el giro. Misma transformación SVG en miniatura, preview y PDF. Prueba real EV-2326: 24 fotos de 24 informes, 11 giros de 90°, tres hojas de ocho y trece hojas totales. Giro manual, restauración, zoom al 200%, carga nueva en automático, conservación tras recarga y controles fuera de la imagen comprobados. Las tres páginas fotográficas del PDF final se renderizaron e inspeccionaron.

R47: EV-2326 termina Finalizado en versión 7, después de probar Cancelar, finalizar, reapertura y una edición del nombre de prueba. Las versiones anteriores se conservan. No hay campos editables ni Guardar en su lector; desde Evaluaciones también abre en lectura. Descargar conserva sus giros. EV-2324 y EV-2325 siguen como borradores. Las imágenes de EV-2326 conservan exactamente los datos guardados en su versión 1; sólo cambia su presentación. Evidencia privada: `finalization-ui-check.json`, `final-images-ui-check.json` y `varied-report-photos/final-pdf-check.json`.

La geometría pública vive en `shared/hpi-report-template.json`. Los PDF, el mapeo cotejado y los PNG permanecen en `.local/data/`, excluidos de Git y de las capas Docker. El API limita los nombres de recurso y sirve sólo la carpeta prevista. Los bytes del PDF fuente no se editan.

Preparación local, con Poppler y Pillow disponibles:

```powershell
python harness/prepare-original-preview.py --content .local/data/original-preview/ot2321-content.json
```

El contenido cotejado requiere los documentos privados de este proyecto. El script no obtiene documentos por red. Comprueba SHA-256 de la fuente, conserva trece fotografías y prepara encabezado, pie, carátula, tabla dimensional y cuatro esquemas. Las firmas históricas sólo se ven como parte de la vista fuente intacta; un borrador modificado usa áreas de firma vacías y no recibe aprobación por esa imagen.

## Límites actuales

- El preview usa el formato visual de referencia y los saltos pedidos posteriormente. No conserva la agrupación de vástago/tapa en la misma hoja del PDF.
- La ficha principal conserva avances en el navegador y guarda explícitamente ficha/fotos en PostgreSQL. Las fotos se conservan incrustadas en el JSONB de cada versión; un repositorio de archivos normalizado queda para otro frente.
- El PDF del lector ya usa este motor. La exportación DOCX heredada sigue separada. El JSON de composición incluye datos y referencias de las hojas.
- R24 especifica todos los datos editables y campos adicionales; el editor genérico y la cabecera documental configurable siguen pendientes.
- La prueba de usuario se realiza creando borradores vacíos, rellenando ítems y adjuntando imágenes desde el selector. No usa importación PDF ni informes de prueba precargados.
