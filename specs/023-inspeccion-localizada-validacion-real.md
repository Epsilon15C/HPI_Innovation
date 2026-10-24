# R111 · Inspección localizada y prueba completa desde Guardados

24-10-2026, America/Lima. Bryan pide guardar/reabrir varios puntos de un informe real y corrige que los bordes genéricos muestran textura, sin distinguir el detalle concreto. Este incremento mejora la ayuda visual; no convierte filtros en diagnóstico.

## Contrato previo

- Añadir contraste local moderado, marcas oscuras y rayas direccionales. Usar región pequeña elegida manualmente, superposición sobre foto por defecto y umbral/intensidad regulables; conservar fondo uniforme como alternativa. No presentar un mapa de todos los bordes como identificación de daños.
- Contraste local mediante diferencia con media de vecindario. Marcas oscuras: residuo de cierre morfológico (black-hat), umbral y componentes conectados con tamaño mínimo, excluyendo trazos muy alargados. Rayas: respuesta perpendicular y apertura en su dirección, con Horizontal/Vertical/Ambas. El tamaño del vecindario es ajustable y acotado.
- Operaciones deterministas en worker; área máxima existente y pasos acotados. Conservar alfa y original; superficie uniforme no obtiene marcas. No añadir modelos, paquetes ni red. Esas herramientas resaltan rasgos oscuros/lineales; también pueden resaltar suciedad, reflejos o mecanizado.
- Guardar nuevos parámetros dentro de la receta por punto/foto, con validación antes de coerción, compatibilidad anterior, revisión/historial y bloqueo de cierre. Color/fondo/umbral siguen formando parte del mismo contrato. Zoom temporal.
- Mantener original junto a resultado y permitir comparar presets sin perder la región. Etiquetas breves, parámetros visibles sólo para el modo activo. No inventar una etiqueta de defecto: el texto del punto procede de la observación real o de anotación manual explícita.
- Contorno resalta el límite de las marcas seleccionadas por el filtro y conserva los píxeles interiores; la intensidad regula su opacidad. No usar color para sustituir el detalle natural. Cabecera/cierre visibles al desplazar la comparación.
- Conservar bytes y resolución nativa al cargar JPEG/PNG de hasta 512 KiB y 16 megapíxeles; esos archivos pequeños no deben volver a pasar por JPEG 0,75/900 px. El resto mantiene la optimización existente para no ampliar la cuota del navegador. La copia QA usará las fotografías incrustadas nativas del PDF, con procedencia privada; no cambia el informe fuente.

## Prueba solicitada

- Crear desde Informes guardados una copia de EV-2324/OT2321 con sus fotos y observaciones reales, identificada como QA. No modificar fuente ni informes anteriores.
- Al menos tres puntos en más de una pieza, con varias fotografías y recetas distintas; incluir dos puntos que comparten foto con regiones diferentes. Registrar las recetas esperadas antes del guardado.
- Guardar mediante la UI de la app normal en PostgreSQL; salir y abrir una nueva sesión/pestaña desde Informes guardados. Consultar cada punto/foto y comparar zona, orientación, pasos/parámetros, colores, fondo y umbral; descargar JSON después de reabrir como comprobación visible.
- Cotejar el registro PostgreSQL, snapshot histórico y hashes de los informes anteriores. La nueva copia, su versión y muestras/eventos derivados son cambios esperados, separados de los datos previos.

## TDD y aceptación

- [x] Rojo/verde: contraste local sin textura nueva en plano, marca oscura compacta frente a textura débil, rayas según dirección con rechazo de puntos aislados, alfa/original/ROI/orden y parámetros inválidos.
- [x] API y ambas entradas web compiladas; suite aislada con recetas nuevas guardadas/recargadas, revisión y cierre existentes.
- [x] Comparación visual real de regiones pequeñas con sus originales; registrar ejemplos útiles y límites sin afirmar precisión de detección.
- [x] Tres puntos guardados y reabiertos desde Guardados en sesión nueva; igualdad exacta de recetas y evidencia, fuente conservada.

Base conceptual: [morfología y black-hat, OpenCV](https://docs.opencv.org/4.13.0/d9/d61/tutorial_py_morphological_ops.html). El contraste local implementado usa media local; no se denomina CLAHE ni supone identificación industrial validada.

Resultado: 146 pruebas aprobadas; INF-000008/EV-2329 V0001 guardado mediante UI y reabierto desde Guardados en pestaña nueva. Cuatro recetas y cuatro PNG idénticos; JPEG nativos íntegros, snapshot coincidente y 22 huellas previas conservadas al excluir la nueva QA. [Evidencia y límites](../docs/HITO-15-inspeccion-localizada-prueba-real.md).
