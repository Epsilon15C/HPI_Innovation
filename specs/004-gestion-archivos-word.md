# Gestión de datos y archivos identificados

Pedido de Bryan del 21-10-2026, America/Lima: pantalla de gestión de clientes y equipos más personalizable; probar el Word editable; identificar los archivos guardados para no confundirlos.

## R55 Gestión de datos

Acceso visible desde la barra lateral a Gestión de datos, con Clientes, Equipos, Órdenes de trabajo y Diccionarios. Clientes y equipos tienen listado, búsqueda por código/nombre/datos, alta y edición en ventana. Cliente mínimo: nombre requerido, RUC/dirección/contactos opcionales. Añadir notas y hasta veinte campos adicionales con etiqueta/valor, sin exigirlos ni inventarlos. Mantener los datos existentes y la revisión esperada; guardar un maestro no sustituye snapshots de informes anteriores.

Equipo: código local inmutable EQ, nombre requerido, tipo máquina/componente, cliente opcional, marca, modelo, serie, número de parte, aplicación, identificación del cliente, notas y campos adicionales. Cualquier atributo desconocido queda vacío o conserva su literal original. Se puede precargar desde una OT elegida, indicando su procedencia; no inferir identidad física por compartir modelo ni fusionar equipos. Seleccionar equipo en el informe sólo rellena sus campos correspondientes; permite agregar nuevo y Otro / Sin especificar conforme a R54. Conservar fotos, observaciones, fecha y numeración. Cliente y equipo reciben códigos locales diferenciados, sin simular códigos ERP.

Diccionarios permite consultar, agregar y corregir valores con revisión esperada. Mantener categorías y procedencia; editar el diccionario no reescribe las fuentes ni informes existentes. OT conserva su código literal/boletines y permite corregir cabecera con revisión. Cancelar/Escape no escribe; errores/conflictos conservan la ventana y los datos. No añadir pantallas de usuarios/permisos sin un contrato propio.

## R56 Identificación y archivo

Cada informe guardado recibe un código INF único y estable de PostgreSQL, independiente de OT, EV y cotización. La migración asigna códigos locales a los informes existentes, conservando su contenido, versiones, hashes y cierre. V identifica la versión guardada, distinta de R (revisión técnica). Dos informes de la misma OT y dos versiones tienen identidad distinguible. Copiar/clonar no hereda el código ni archivos del original.

Cada Word/PDF generado desde una versión guardada se archiva con código ARC único, versión, formato, nombre, SHA-256, tamaño y fecha Perú. Conservar bytes en PostgreSQL y permitir volver a descargarlos desde Archivos del informe, incluso después de nuevas ediciones. Archivo inmutable; reenviar los mismos bytes de esa versión/formato devuelve el mismo código. Una versión obsoleta no archiva como actual. Ver/exportar Finalizado no reabre ni modifica el informe. Si el registro del archivo falla, no afirmar que se guardó; conservar la opción de reintentar. Límite inicial de 30 MiB por archivo.

Corrección de Bryan del 21-10-2026: usar nombres sencillos como los DOCX anteriores. Nombre de descarga: `Informe_OT-2321_EV-2324_V1.docx` (también PDF). INF/ARC se consultan dentro de la app, sin incorporarlos al nombre. Conservar OT/EV para distinguir varios informes de una OT y V sin ceros de relleno para distinguir versiones. Si hay otros bytes del mismo informe/versión/formato, añadir ` (2)`, ` (3)` sólo cuando corresponda. Repetir los mismos bytes devuelve el mismo archivo/nombre. Los archivos antiguos también se descargan con el nombre sencillo, sin modificar su registro ni bytes inmutables. El Word conserva su identidad interna en propiedades; no se altera la plantilla.

Un borrador con cambios sin guardar se descarga como `Informe_OT-2321_EV-2324_sin-guardar.docx`, sin códigos adicionales ni hash en el nombre. No se registra como versión guardada ni fuerza guardado/nueva revisión al descargar. Mostrar claramente esa condición y permitir guardar explícitamente. PDF y Word usan la misma regla de identidad.

## R57 Word editable

Generar desde el flujo de la app y validar integridad ZIP/XML, tablas y textos nativos editables, ausencia de protección de edición y presencia de todas las fotografías. Renderizar con render_docx.py; inspeccionar todas las páginas, comprobar saltos, tipografía, cabecera/pie y fotos de varias proporciones. Editar texto y una celda en una copia de QA, guardar/reabrir/renderizar y comprobar que persisten, sin modificar el informe fuente ni su estado. Separar esta prueba con LibreOffice/OOXML de una comprobación en Microsoft Word de escritorio si no hay sesión disponible. No presentar un documento como correcto sólo porque compila el exportador.

## Aceptación y conservación

Pruebas primero en hpi_test: alta/edición personalizada y conflicto, nombres opcionales, clientes inexistentes, equipos independientes, códigos únicos/estables, copia con identidad nueva, archivo idempotente e inmutable, descarga exacta, versión obsoleta y exportación de Finalizado. Prueba real de interfaz y Word desde un informe existente, sin diagnósticos ni contactos ficticios. Respaldo/restauración antes de migración aditiva. Datos, archivos y evidencia privados en .local, fuera de Git y capas Docker. Conservar cuatro secciones, único botón lateral, R54 y Finalizado.
