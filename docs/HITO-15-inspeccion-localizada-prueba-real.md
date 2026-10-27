# Hito 15 · Inspección localizada y reapertura real

24-10-2026, America/Lima. [Contrato previo R111](../specs/023-inspeccion-localizada-validacion-real.md). Bryan pidió probar varios puntos, guardar y abrir desde Guardados; también corrigió que el borde genérico resaltaba textura sin distinguir el detalle concreto.

## Cambio observable

- Detalle natural aumenta contraste local de forma moderada, sin convertir toda la imagen en bordes.
- Marcas oscuras usa residuo de cierre morfológico, umbral y componentes conectados; reduce rasgos muy pequeños o alargados. Rayas añade apertura direccional y permite Horizontal/Vertical/Ambas. Escala y limpieza de ruido son ajustables.
- Contorno colorea el límite de esos rasgos y conserva sus píxeles interiores; Sobre la foto y Fondo uniforme siguen disponibles. No se confunde un rasgo resaltado con daño identificado o validado.
- Presets cambian la herramienta conservando la zona. Sus parámetros viajan en la receta del punto/foto. Recetas anteriores conservan su comportamiento.
- Se encontró una pérdida previa en carga: todas las imágenes se recomprimían a 900 px/JPEG 0,75. Ahora los JPEG/PNG de hasta 512 KiB y 16 MP conservan sus bytes y resolución. El resto mantiene la optimización anterior para acotar almacenamiento. La comparación sigue usando una copia de análisis de hasta 1600 px.
- Cabecera/cierre de comparación permanecen accesibles al desplazar la ventana. Los controles específicos aparecen sólo para su herramienta.

Las operaciones de vecindario se calculan con integral/deques en tiempo proporcional a los píxeles, dentro del worker cancelable. No se añadieron paquetes, modelos ni servicios remotos. Base de morfología: [OpenCV](https://docs.opencv.org/4.13.0/d9/d61/tutorial_py_morphological_ops.html). El contraste local usa media local, no CLAHE.

## Prueba solicitada en la app normal

Se abrió **Informes guardados → EV-2324/OT2321 → Crear copia**. Se identificó como **QA · inspección localizada y guardado de puntos · OT 2321**. Conserva fotos y observaciones del informe real; no modifica el documento fuente.

Se extrajeron las fotografías JPEG incrustadas de la página 2 del PDF: Image50 (576 × 757) e Image51 (576 × 1027). Se subieron mediante el selector de fotografías de la copia QA y se comprobaron sus bytes, sin recompresión. La orientación es de presentación; los archivos fuente no se giran ni se reescriben.

Se colocaron manualmente tres puntos sobre dos piezas del esquema y se configuraron cuatro vistas:

| Punto / foto | Zona x/y/ancho/alto | Herramienta | Presentación | Salida |
|---|---|---|---|---|
| 1 · Camisa interior, Image50 | 19/27/16/20 % | Marcas oscuras, escala 5, mínimo 12, intensidad 1 | Contorno rojo #ff3b30, umbral 25 % | 121 × 115 |
| 1 · Camisa exterior, Image51 | 48/40/20/20 % | Contraste local 0,4, escala 12 | Detalle natural | 205 × 115 |
| 2 · Misma Image50, otra zona | 36/48/28/22 % | Rayas verticales, escala 3, mínimo 12, intensidad 0,65 | Contorno amarillo #ffcc00, umbral 15 % | 212 × 127 |
| 3 · Vástago, foto de detalle | 46/40/22/30 % | Contraste local 0,45, escala 12 | Detalle natural | 144 × 92 |

Se descargaron JSON y PNG de cada caso **antes** del guardado. Después se pulsó **Guardar avance**: la app confirmó el guardado normal en PostgreSQL.

En una **pestaña nueva**, se abrió **Informes guardados**, se buscó **EV-2329** y se pulsó **Ver y descargar**. El lector mostró **INF-000008 · EV-2329 · V0001**, ocho páginas y los tres puntos en consulta. No se usó Abrir de la lista local para esta verificación.

Se seleccionó cada punto/foto y se descargaron nuevamente los cuatro JSON y PNG sin tocar los controles. La comparación dio:

- **4/4 recetas iguales** en fuente/orientación, región, pasos/orden, intensidades, escala, mínimo de píxeles, dirección, color, fondo y umbral; se compararon valores, sin depender del orden de claves JSON.
- **4/4 PNG con SHA-256 idéntico** antes/después de guardar y reabrir.
- **4/4 recetas idénticas al registro PostgreSQL**. Dos puntos comparten el mismo ID de foto con regiones y colores diferentes.
- Los dos JPEG nativos guardados tienen el mismo SHA-256 que los extraídos del PDF; dimensiones originales conservadas.
- Ficha y snapshot histórico V0001 tienen contenido/hash coincidentes. La copia queda en Borrador para que Bryan continúe editando; no se finalizó ni se emitió.

## Verificación y límites

Pruebas rojas previas: cuatro funciones de realce ausentes; contorno no compatible; foto pequeña recompresa. API anterior rechazaba las nuevas herramientas con 400 en lugar de guardar. Verde focal de carga/recetas/realce: 25 pruebas. API y ambas entradas web compiladas; suite final **146 aprobadas, cero fallos** en test-db efímera, separada de db.

La nueva QA y sus filas derivadas son cambios esperados. Al excluir únicamente su ID de saved_evaluations, saved_evaluation_versions, report_learning_samples y report_learning_events, las **22 huellas de datos previos coinciden**. No se cambiaron informes fuente, clientes, OT, catálogos ni corpus.

Navegador real: colores y modos específicos, carga nativa, tres puntos, cuatro vistas, guardado/reapertura y descargas. Pantalla de 391 px: comparación apilada y ancho interno 356/356 sin desbordamiento; override retirado. Consola sin errores en la pestaña de reapertura.

La imagen ayuda a revisar marcas oscuras y trazos de la zona elegida; puede incluir suciedad, reflejos o textura de mecanizado. No se ha evaluado precisión en un conjunto etiquetado ni se ha construido un detector de daños. Ampliar un recorte no recupera detalle ausente. El formato impreso no incorpora automáticamente estas vistas; el lector conservó ocho páginas. No se repitió una apertura de Word de escritorio en este incremento.

Evidencia privada `.local/validation/damage-*`: casos antes/después, matriz de igualdad, recetas/PNG, consulta SQL, procedencia nativa, capturas, hashes, logs y red/green. Fotos, datos del cliente y archivos generados quedan fuera de Git y del contexto Docker.
