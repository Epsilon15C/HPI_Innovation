# Fotos por zona y exploración mecánica

SDD: [fotos por zona](../specs/057-fotos-por-zona-columnas.md) y [exploración mecánica](../specs/058-exploracion-mecanica-ilustrativa.md).

Las tarjetas se forman con la pieza, referenceZoneId y photoIds existentes. Una zona reúne fotos propias sin fusionar sus diagnósticos. Cada miniatura activa el punto que la contiene, su texto, receta y semáforo. Las fotos no asignadas se muestran en Sin zona. Sin clasificación guardada, el estado sigue gris.

Verde: buen estado. Amarillo: trabajo menor. Rojo: requiere trabajo. Una zona o foto que reúne niveles amarillo y rojo muestra franjas. Siempre se conserva la etiqueta textual. La interfaz no clasifica por apariencia de la imagen.

Observación y Recomendación ocupan dos columnas amplias bajo la vista en escritorio; en pantallas estrechas se apilan. Los textos conservan saltos y altura natural.

En Explorar, Corte interior muestra u oculta la sección existente. Mover piezas habilita arrastre en el plano de cámara: una pieza se desplaza; el fondo gira el conjunto. Las casillas de piezas permiten comparar varias a la vez. Restablecer posiciones devuelve la pose inicial. Los desplazamientos no se guardan en el informe.

Ver recorrido muestra un deslizador de posición y Reproducir/Pausar. Se mueve el conjunto vástago-pistón en una extensión y un retorno ilustrativos. No hay escala física, contacto, presión ni atribución de causa del daño. La animación se pausa al ocultarse la escena y respeta movimiento reducido; el ajuste manual continúa disponible.

Validación local R196: 25 pruebas, tipos de 7 raíces nuevas sin diagnósticos, navegador con copia de OT 2323 en escritorio y móvil emulado. La prueba de guardar/reabrir usó almacenamiento de sesión del harness. La persistencia PostgreSQL requiere su integración aislada y no se acredita aquí. Evidencia privada en .local/exportaciones/2026-11-02/fotos-por-zona/.
