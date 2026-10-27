# R108 · Comparación y herramientas locales de fotografía

Pedido de Bryan del 24-10-2026, America/Lima. Incremento local sencillo. Los filtros ayudan a observar; no identifican ni confirman daños.

## Contrato

- `PhotoInspection({ photo, onClose })` abre original a la izquierda y resultado a la derecha. En móvil se apilan. El cierre, Escape y errores liberan el worker y las imágenes temporales.
- La original conserva su archivo y orientación. La comparación usa una copia orientada de hasta 1600 px en su lado mayor. La selección manual de zona se expresa en coordenadas normalizadas sobre esa copia orientada; nunca se localiza daño automáticamente.
- `PHOTO_INSPECTION_TOOLS` ofrece un catálogo tipado: contraste, iluminación/gamma, grises y bordes. `applyPhotoRecipe` aplica pasos en orden a una copia. Receta JSON versión 1, referencia opcional de fuente, ROI opcional y parámetros numéricos validados. Una receta vacía devuelve una copia idéntica.
- ROI rectangular dentro de [0,1], tamaño positivo y dentro de la imagen. El resultado incluye dimensiones y receta. La receta se interpreta sobre la imagen orientada antes del recorte. No presupone escala física.
- Procesamiento de filtros en worker, máximo ocho pasos y 1600 px por lado. Al cambiar receta se cancela el worker anterior; respuestas con identificador antiguo no se aplican. Carga fallida, CORS o error de worker muestran un error recuperable sin bloquear el formulario.
- Descargar PNG genera un archivo de realce independiente. Descargar JSON conserva los parámetros y la referencia de fuente disponible; no incluye la imagen base64. No reemplaza fotos del informe ni modifica exportaciones, BD o texto técnico.

## Aceptación y TDD

1. Receta vacía, grises y filtros conservan alfa y no mutan la fuente.
2. Contraste mejora una variación suave; una superficie uniforme no obtiene textura inventada. Sobel resalta un escalón y conserva planas las zonas uniformes, incluidos bordes.
3. ROI recorta la zona esperada; pasos son deterministas y su orden importa. Versiones, parámetros, dimensiones y ROI inválidos se rechazan.
4. Límite de resolución conserva proporción, sin ampliar imágenes pequeñas. Worker evita filtros en hilo UI; cierre y cambios invalidan resultados anteriores.
5. QA de navegador: carga, zona con arrastre o controles accesibles, varios filtros, descarga separada, cierre/reapertura y pantalla móvil. La prueba unitaria del kernel no sustituye esta comprobación.

## Límites

Los bordes incluyen reflejos, suciedad, contornos y compresión. El recorte/realce no recupera detalle ausente y el PNG puede ser menor que el original. No usa IA, proveedores, paquetes nuevos ni diagnósticos. La receta es un contrato reutilizable para herramientas futuras; no ejecuta agentes.

## Resultado comprobado

Kernel: rojo previo 7 fallos/1 aprobada y verde 8/8; suite integrada final 131/131. Compilación de ambas entradas web. Navegador con foto real: original 648×449, región manual/contraste y PNG 200×209 con receta coincidente; combinación de filtros, cancelación al cerrar, reapertura y Escape propio. Escritorio/391 px, comparación apilada y sin desbordamiento. No hay pruebas de diagnóstico ni de mejora objetiva en un conjunto etiquetado. Evidencia y alcance en docs/HITO-13-conjunto-hallazgos-realce.md; archivos privados fuera de Git.
