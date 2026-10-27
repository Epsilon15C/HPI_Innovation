# Movimiento de la inspección cliente

R172 · 27-10-2026 · America/Lima. Pedido: más animación, fluidez y estética con las skills nuevas. Aplicar elaya-design-to-motion/Higgsfield locales a la inspección clara R171, conservando funciones y datos.

- Cámara: encuadre inicial inmediato; cambios posteriores interpolados y cancelables. Seleccionar pieza/hallazgo orienta el enfoque; restaurar/todas mantiene encuadre completo. El arrastre/zoom del usuario cancela el desplazamiento automático. Evitar saltos de cámara por re-render ajeno a la selección.
- Separación/posición de las piezas: aproximación suave hacia el valor real sin alterar el valor del informe. Flechas calculadas desde los grupos3D efectivamente dibujados, no desde una posición final distinta durante la animación.
- Evidencia/foto/páginas: entradas breves por opacidad/desplazamiento corto; selección nueva inmediata y cancelación de animación anterior ante clics rápidos. Indicador de pestaña deslizante y estados hover/foco/selección coherentes; no animar en bucle ni inventar progreso.
- Movimiento reducido produce estado final inmediato. Al ocultar pestaña o salir del viewport, terminar/pausar trabajo sin dejar contenido invisible. Frameloop demand: sólo solicitar cuadros mientras hay movimiento. Sin auto-rotación ni movimiento decorativo continuo; conservar teclado, Escape, foco y fondo claro.

Pruebas rojas/verdes de interpolación finita/monótona/independiente de cuadros y política reducida. Compilar, comprobar carga diferida y comportamiento temporal real (animaciones DOM, cambios de proyección de flechas, interrupción por arrastre, selección rápida y navegación). Un screenshot estático no prueba fluidez; guardar muestras temporales además de capturas. QA con entrega real, escritorio/móvil y huellas PostgreSQL/PDF conservadas. Recuperación web previa; sin migraciones, modelos, AWS o dependencias externas nuevas.

Acabado 3D: iluminación de estudio local generada con Three, metal moderado y contornos legibles. Mantener el semáforo y geometrías esquemáticas existentes. Las etiquetas conservan su lado durante el enfoque; sus flechas siguen el anclaje proyectado real. Sin HDR remoto, nueva dependencia ni afirmación de CAD real.
