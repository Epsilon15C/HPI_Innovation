# R91–R93 · Coherencia de cotas y captura de textos

Pedido de Bryan, 23-10-2026, America/Lima. Especificación anterior al código.

## R91 · Unidades y coherencia geométrica

- Conservar lectura y unidad literales. Mostrar unidad junto al valor del esquema; una unidad ausente queda pendiente, sin inferir unidades históricas.
- Señalar en rojo números mal escritos, longitudes/diámetros negativos, unidades incompatibles y contradicciones entre cotas de la misma pieza. Vacío, guiones y «Por medir» no son errores numéricos. Cero se conserva.
- Comparar únicamente longitudes con equivalencia conocida (mm, pulg, cm, m, µm y alias). La conversión sirve sólo para comprobar; nunca modifica ni guarda otra lectura. Unidad ausente o desconocida: aviso pendiente, sin comparación numérica engañosa.
- Reglas del esquema: camisa A1–A4 < C y D ≤ E; vástago D ≤ E; tapa/pistón B < A y C ≤ A; cuerpo intermedio B < A, C ≤ E y D ≤ E. Marcar ambas referencias implicadas, sin decidir cuál es incorrecta. No comparar referencias ambiguas ni ajustes entre piezas.
- No introducir tolerancias mecánicas, límites nominales, aprobación ni bloqueo de guardado. La plantilla suministrada no contiene límites de tolerancia identificados. Los campos adicionales de texto conservan su significado.
- Actualizar tabla, dibujo y ampliación al editar. Los avisos son del editor, no del informe exportado ni de su contenido persistido.

## R92 · Elección de varios textos junto al campo

- Comentarios/observaciones y recomendaciones tienen sus textos frecuentes al costado, con una opción por botón. En espacio reducido se apilan.
- Cada clic añade un texto completo, conserva lo escrito y evita duplicados. Las opciones incluidas muestran una marca. Deshacer revierte sólo la última adición si el usuario no modificó después el campo.
- Mantener búsqueda de más textos y escritura manual ante biblioteca ausente. Quitar del formulario el bloque «Antecedentes y sugerencias»; conservar corpus, administración y procedencia existentes.

## R93 · Textos largos adaptativos

- Mostrar completos los textos de los botones, incluidas conclusiones y trabajos; sin elipsis ni corte de dos líneas. Altura según contenido y ancho disponible.
- Los campos de texto de comentarios, recomendaciones, trabajos y conclusiones crecen al escribir/añadir texto. No reducir su letra. Conservar edición manual, foco y preview vivo.
- Sin migración, modificación de informes guardados ni cambio de exportaciones.

## Aceptación y evidencia

- [x] Regresiones de unidad/coherencia en rojo y verde, sin mutación de originales.
- [x] Compilar API y ambas entradas web; suite en test-db aislada.
- [x] Navegador: dos textos, sin duplicados, Deshacer; texto largo íntegro y campo adaptativo; sin bloque retirado. Escritorio y móvil sin desbordamiento global.
- [x] Navegador: contradicción en rojo y corrección inmediata, mm/pulg comparables, unidad ausente pendiente; restaurar valores temporales sin guardar originales.

## R94 · Maquinados y conclusiones en una hoja

Pedido añadido por Bryan durante el trabajo: compartir hoja si maquinados ocupa como máximo la mitad del área útil de una sola página. Si supera esa mitad o tiene continuaciones, conclusiones comienza en hoja propia. Mantener títulos/numeración y contenido completo; conclusiones largas continúan sin invadir el pie. Aplicar el mismo plan en preview, PDF y Word editable. El selector del preview debe localizar conclusiones también en la hoja compartida. Los estados de revisión se calculan con ambos contenidos.

Fotos: verificar el recorrido Guardados real antes de explicar su almacenamiento; distinguirlo de la importación documental y de un borrador del navegador. No migrar almacenamiento como parte de esta pregunta.


## Resultado comprobado · 23-10-2026 10:44 America/Lima

- Cuatro regresiones de cotas fallaron antes de implementar; tres regresiones de composición fallaron antes del cierre compartido. Treinta pruebas focales verdes y suite final de 117 aprobadas/0 fallos en test-db efímero. API/ambas entradas web compiladas y activas.
- UI con EV-2325/OT 2321: dos opciones añadidas sin borrar texto manual, seleccionadas/deshabilitadas; Deshacer mantiene la primera. Campo con 2.311 caracteres crece de 128 a 528 px sin desbordamiento interno. Botones largos completos, búsqueda y Escape disponibles; sin Antecedentes y sugerencias.
- A1 interior 120 mm/C exterior 100 mm: ambas cotas rojas en tabla/dibujo/ampliación; C 130 despeja el aviso. 1 pulg frente a 30 mm válido, 2 pulg inválido, cambiar a 2 mm lo corrige. Históricos sin unidad quedan pendientes. Lecturas y textos temporales retirados sin guardar/finalizar originales.
- Escritorio 1280 y móvil 391 px: opciones laterales/apiladas, sin recortes ni desbordamiento global. Viewport restablecido, consola sin errores.
- Preview y PDF conservan encabezados originales y ambos títulos. Caso compartido: nueve páginas PDF/Word; maquinados ampliado: diez páginas y conclusiones en hoja propia. Word renderizado con LibreOffice sin red; 23 fotos, 11 tablas, texto nativo, sin protección ni palabras fuera de página en ambos casos. No es una prueba en Microsoft Word de escritorio. Conclusiones largas y maquinados multipágina cubiertos por dominio.
- Veintidós huellas SQL idénticas. Lectura agregada: seis informes guardados, tres con foto de llegada y 64 fotos de componentes embebidas en content JSONB. No hubo migración ni cambio del mecanismo de almacenamiento. La selección de una foto sólo queda persistida en PostgreSQL al guardar el informe.
- Evidencia privada: `.local/validation/coherencia-textos-*`, `textos-laterales-*`, `cotas-coherencia-rojo.png`, `cierre-compartido-preview.png` y `cierre-textos/`. No se incorporan datos privados al commit.
