# 015 · Captura compacta, calendario y lectura

Decisión de Bryan del 23-10-2026, America/Lima. Este contrato prevalece sobre la organización anterior en cuatro pestañas; no añade revisión ni aprobación.

## R84 · Pestañas y entrada manual

Cinco pestañas de captura: Datos generales (OT/cliente/fecha e imagen/comentario de llegada), Datos del componente (identificación del cilindro y máquina), Componentes evaluados, Control dimensional, Repuestos y cierre. Siguiente muestra el mini resumen y avanza sólo por clic. Cada pestaña valida sólo sus propios obligatorios; la imagen de llegada pertenece a Datos generales. Conservar campos, fotos, edición libre, esquemas y páginas originales; sin migración ni modificación de informes guardados. Marca y Modelo ofrecen OTRO como primera opción, incluso sin coincidencias; al elegirlo aparece la casilla manual sin crear un maestro.

## R85 · Textos de un clic

Mostrar hasta tres textos históricos frecuentes como botones visibles junto al campo. Un clic añade el texto completo sin borrar lo manual ni duplicarlo. Ofrecer Deshacer mientras el resultado no cambie. Más textos conserva búsqueda/procedencia disponible; no inventar opciones ni aplicar automáticamente. Errores de biblioteca no bloquean escritura. Los textos largos pueden abreviarse visualmente, con acceso al literal completo.

## R86 · Zoom

Vista previa al 100 % por defecto. Rueda sobre la hoja acerca/aleja entre 25 % y 200 %, sin modificar geometría, contenido, selección ni exportaciones. Mantener el punto bajo el cursor al cambiar escala. Fuera de la hoja, conservar desplazamiento normal. Controles de zoom accesibles por teclado, incluidos 100 %, ancho y hoja completa.

## R87 · Calendario sin recorte

Abrir calendario en una capa flotante fuera de contenedores que recortan. Anclar al campo, ajustar dentro del ancho/alto de la ventana y abrir arriba cuando falte espacio debajo. Recalcular al desplazar/redimensionar. En ventanas pequeñas permitir desplazamiento interno. Cerrar con clic externo/Escape y devolver foco tras selección. Conservar mes actual y fecha de Perú America/Lima, UTC−05:00; no mutar hasta elegir una fecha.

## Validación prevista

Prueba roja y verde para pertenencia de obligatorios/recorrido; límites de zoom y posicionamiento del calendario. Compilar API/web y suite aislada en test-db. Navegador: OTRO/manual en ambos campos, llegada en generales, navegación de cinco pestañas, botones de texto/deshacer, zoom con rueda, calendario completo y selección cerca del borde en escritorio/móvil. Evidencias privadas en .local/validation. No guardar ni finalizar originales durante QA.

## Evidencia local · 23-10-2026

- Regresión previa: dos fallos de pertenencia/orden en captura-red.txt; corregidos. Compilación API y ambas entradas web; 108 pruebas aisladas en este incremento y 110 tras R88/R89.
- UI: cinco pestañas/Siguiente manual, llegada en generales, OTRO y entrada manual en Marca/Modelo, aplicar/deshacer sin duplicar, calendario completo y selección restaurada; Escape conserva el diálogo padre de Nueva OT. Móvil 391 px sin desbordamiento; en altura 480 el calendario tiene desplazamiento propio.
- Panel/lector al 100 %, rueda 110 % y vuelta a 100 %, punto del cursor conservado dentro de redondeo de píxeles. Lector con diez hojas y 23 fotos; no se cambió composición ni exportación en este frente. No se repitió render manual de Word: la suite de exportación sigue verde.
- Veintidós huellas de datos iguales; sin guardar/finalizar originales. Capturas captura-calendar-{desktop,mobile}.png y captura-textos-desktop.png privadas. El archivo de build conserva el aviso anterior de tamaño del chunk del visor 3D, sin error de compilación.
