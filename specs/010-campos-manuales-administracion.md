# R74–R75 · Otro y Administración

22-10-2026, America/Lima. Pedido: revisar campos que necesitan entrada manual; precisión posterior: sólo la opción **Otro**, seguida de una casilla en línea para escribir el valor, sin ventana adicional. Quitar RAG del nombre visible de Administración y corregir Failed to fetch. Complementa R54/R72; no elimina corpus, índice ni controles de acceso.

## R74 · Entrada manual visible

En marcas, modelos de máquina/componente, descripciones de máquina/componente y aplicación, Otro aparece antes de las opciones largas. Elegirlo muestra una casilla debajo, con foco y etiqueta accesible; conserva el valor previo hasta editarlo y guarda el texto literal en el informe/equipo. No guardar la palabra Otro como dato ni crear registros de catálogo automáticamente. Reabrir conserva el valor; no obliga a alta de maestro ni acceso a la red para escribirlo. Los campos obligatorios vacíos siguen pendientes.

Tipo de cilindro permite Otro y escritura en línea, conservando tipos históricos personalizados. No aplicar presets a tipos desconocidos. Clientes/contactos y equipos conservan altas de registros y Sin especificar; los textos libres de identificación del informe siguen editables. OT requiere código real y mantiene su identidad; no inventar una OT ni proveedor llamado Otro. Estados, condición original/alternativo, zoom, páginas, filtros y asignaciones por ID son controles cerrados o referencias, no diccionarios de texto libre.

Revisar todos los selectores de captura y documentar cuáles permiten texto, alta o Sin especificar. No confundir dar entrada manual con desactivar validación de cantidades/fechas/estados o convertir una referencia de BD en texto arbitrario. El menú debe mantener Otro visible sin recorrer el catálogo; comprobar máquina, componente y editor de equipos, escritorio/móvil y teclado.

## R75 · Administración y conexión

Navegación, encabezado y título muestran Administración. Se mantiene el acceso por clave y las funciones existentes; no desactivar ni borrar la búsqueda local por cambiar el nombre. Las peticiones de red fallidas/agotadas muestran mensaje breve en español, sin exponer tokens ni la excepción técnica. Tiempo máximo explícito; no repetir automáticamente escrituras.

Separar fallo de conexión del error de una acción. La actualización de datos que termina correctamente retira el aviso de conexión; errores de validación/credencial de una acción no desaparecen por un polling exitoso. Actualizaciones periódicas sin solaparse ni aplicar respuestas tras cerrar sesión/desmontar. Ante fallo conservar lo ya cargado y permitir reintentar.

TDD previo: fallo de red produce mensaje útil, señal de tiempo máximo, cancelación/timeout y errores HTTP mantienen significado; reintento explícito recupera respuesta sin repetir una escritura. UI: Otro y casilla, edición literal sin alta, retorno a opción existente, Administración sin RAG y consulta real; fallo inicial de red no se adjudica a una causa de infraestructura sin evidencia. No modificar informes reales para probar texto inventado.

## R76 · Trabajo acotado de la vista previa

Ante el congelamiento reportado, comprobar apertura, edición y navegación con fotografías reales. La composición sólo debe copiar los campos que utiliza el informe; no recorrer la galería sin asignar, mapas heredados ni archivos exportados. Mantener separados los snapshots de las páginas y los datos editables. Reutilizar la composición y huella del formato original mientras esa referencia no cambie. Conservar paginación, fotografías y actualización del preview; no reducir calidad ni descartar el borrador para acelerar.

TDD: una galería ajena al documento no se consulta al componerlo; las páginas coinciden con las del mismo informe sin esa galería. Una edición posterior no altera los snapshots ya compuestos. Diferenciar esta reducción comprobada de trabajo de una causa del congelamiento todavía no reproducida.

## R77 · Carga de fotografías que siempre termina

Precisión de Bryan: el bloqueo ocurre al cargar una imagen de la carpeta de muestras. Probar los JPG reales por bandeja y por componente. Lectura cancelada, decodificación fallida y errores al dibujar/comprimir deben rechazar la operación y liberar sus recursos; ninguna excepción de un callback debe dejar su promesa pendiente. Límite de 20 segundos por imagen, con mensaje recuperable. Rechazar archivos que no sean imagen y dimensiones inválidas. Mantener el límite de 900 px/JPEG 0,75 y no modificar el archivo fuente.

Mostrar fallo y progreso dentro del formulario, sin alertas nativas que bloqueen la página. Procesar el lote de componente de forma secuencial, manteniendo orden y actualización funcional del borrador; permitir otro intento y vaciar el selector al terminar. No guardar automáticamente la prueba en PostgreSQL ni mezclarla con el informe original. TDD: excepción de canvas, aborto y timeout terminan con error; imagen válida conserva nombre, proporción y orientación. No adjudicar el bloqueo observado a una causa concreta sólo por encontrar estos defectos.
