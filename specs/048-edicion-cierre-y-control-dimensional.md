# 048 · Control dimensional, recepción y cierre compacto de informes

R184 · 18-11-2026 · America/Lima.
Especificación de los ajustes de diseño y contratos de interfaz para:
1. Control dimensional (fuente 8pt, formato de pulgadas `"`, valores no medidos `-` sin unidad, sincronización de pestañas con componentes evaluados).
2. Sección 4. Recepción (eliminación de caja de comentarios, conservación del texto oficial de carátula, centrado visual e indicación informativa).
3. Sección 7. Listado de repuestos requeridos (eliminación de fila con tachito y modal de confirmación con reindexación automática).
4. Secciones 8 y 9 (Maquinados y recuperaciones / Conclusiones técnicas con recuadro único y emisión como viñetas independientes).

---

## 1. Control dimensional

- **CD01 (Tamaño de fuente e inyección en Word):**
  - Las lecturas dimensionales inyectadas en las tablas oficiales del documento Word utilizan tamaño de fuente `8pt` (`<w:sz w:val="16"/>`).
  - Aplica exclusivamente a los valores y unidades inyectados en las celdas dimensionales; las etiquetas de cabecera conservan su diseño.
- **CD02 (Formato de unidades en pulgadas y valores no medidos):**
  - Toda cota cuya unidad sea pulgada se inyecta con el símbolo comilla (`"`), por ejemplo: `2"` en lugar de `2 pulg`.
  - Cuando una cota contiene un guión, valor vacío o indicador de no medido (`-`, `--`, `–`, `—`, `N/A`, `.`), no se le concatena ninguna unidad en Word (ej. `-` y no `-"` ni `- mm`).
- **CD03 (Sincronización estricta de pestañas):**
  - Las pestañas disponibles en la sección `3. Control dimensional` corresponden estrictamente a los componentes registrados en `2. Componentes evaluados`.
  - Solo se muestran piezas que pertenezcan a familias dimensionales medibles del catálogo (camisa, vástago, tapa, pistón, cuerpo intermedio, sobretapa, etc.). Elementos no medibles (como sellos, pernos o repuestos) quedan excluidos de la botonera dimensional.

---

## 2. Sección 4. Recepción

- **RC01 (Fotografía exclusiva sin comentario manual):**
  - Se elimina el campo de entrada de texto (`recepcionComentario`) en el formulario de la web app.
  - La sección se destina exclusivamente a la carga y previsualización de la fotografía de llegada (`recepcionFoto`).
  - En la carátula oficial se mantiene el texto estándar predeterminado: *"Componente ingresa a instalaciones de HPI."*.
- **RC02 (Disposición centrada e indicación en UI):**
  - El contenedor visual de la fotografía de recepción se presenta centrado horizontalmente en la interfaz.
  - Debajo del encabezado `4. Recepción` se incluye una indicación descriptiva y de ayuda para el operador.
- **RC03 (Integridad en exportación Word):**
  - La fotografía de recepción se inyecta en una tabla independiente, separada de la franja de título, preservando las firmas digitales y nombres de los responsables en la hoja de carátula.

---

## 3. Sección 7. Listado de repuestos requeridos

- **RP01 (Botón de eliminación por fila):**
  - Cada fila de repuesto incorpora en el extremo derecho un botón con icono de papelera (`Trash2`), con estado interactivo accesible y diseño de advertencia al posar el cursor (*hover* rojo).
- **RP02 (Modal de confirmación y reenumeración correlativa):**
  - Al pulsar el tachito se despliega un cuadro de diálogo modal centrado (`¿Eliminar repuesto?`) que presenta la descripción y el número de parte del ítem a retirar.
  - Al confirmar, el repuesto se excluye del arreglo `current.repuestos` y los ítems restantes se reenumeran correlativamente (`1, 2, 3...`) tanto en pantalla como en el documento Word.
  - La acción puede cancelarse mediante el botón *Cancelar*, tecla <kbd>Escape</kbd> o clic fuera del cuadro.

---

## 4. Secciones 8 y 9. Maquinados y recuperaciones / Conclusiones técnicas

- **MQ01 (Recuadro único compacto):**
  - Ambas secciones adoptan un **recuadro de texto único** (`AdaptiveTextarea` multilínea) que abarca el ancho completo, eliminando la creación de múltiples cajas verticales y los botones individuales de agregar fila.
  - No se requieren botones de tachito por fila ni modales de confirmación para maquinados ni conclusiones.
- **MQ02 (Preparación desde recomendaciones):**
  - Al utilizar la herramienta *Preparar desde recomendaciones*, los textos técnicos seleccionados se concatenan en el recuadro único respectivo, separados por salto de línea (`\n`), preservando el texto preexistente.
  - El operador puede redactar, agregar o remover líneas libremente dentro del mismo recuadro.
- **MQ03 (Generación de viñetas en Word):**
  - Al exportar a Word, el contenido del recuadro se procesa dividiendo por saltos de línea; cada renglón no vacío se renderiza como una viñeta independiente (`•`) dentro de la celda oficial correspondiente en el documento Word.
