# Movimiento y acabado del visor cliente

R172 · 27-10-2026 · America/Lima. [SDD037](../specs/037-movimiento-inspeccion-cliente.md). Continúa la inspección clara R171; aplica las skills locales elaya-design-to-motion/Higgsfield y la marca HPI.

## Resultado implementado

Cámara con enfoque breve al seleccionar pieza o hallazgo, separación de piezas interpolada y flechas calculadas desde la posición dibujada. La etiqueta conserva su lado mientras se mueve la cámara. El encuadre inicial es inmediato; arrastrar o acercar manualmente interrumpe el enfoque automático. No hay giro automático.

Iluminación de estudio generada en Three, reflejos moderados y contornos sobre un fondo claro. Conserva geometrías esquemáticas, semáforo y franjas de niveles combinados. No usa HDR externo, servicio de generación, nueva dependencia ni reconstrucción CAD real.

La evidencia y las fotos hacen una entrada corta al cambiar la selección. El indicador de pestaña se desliza; páginas, galería y ampliación tienen transiciones breves. Las selecciones rápidas cancelan la animación anterior. No se oculta información esencial esperando una animación.

Movimiento reducido omite las transiciones. La escena usa cuadros bajo demanda y termina el desplazamiento al quedar oculta o fuera del área visible. La política del trabajador conserva su encuadre inmediato y material anterior. Resumen, fotos, páginas, PDF, 2D/cotas, recetas, permisos y selección compartida permanecen.

## Validación y límites

- TDD: tres casos nuevos de interpolación finita/monótona, independencia de cuadros, movimiento reducido y lado estable de la etiqueta con anclaje móvil real. Rojo de etiqueta: `left !== right`; verde final **372/372**, PostgreSQL efímero/tmpfs retirado.
- Tres entradas compiladas. Auditor: siete controles trabajador/cinco cliente verdes. JS inicial trabajador 441.886 bytes/gzip 134.877; cliente 279.626/gzip 88.589. El visor sigue en un módulo diferido, cargado al entrar en Inspección. Estas cifras no demuestran una latencia ni una tasa de cuadros.
- Navegador real, entrega existente OT2323 / INF-000010 V10: cámara en movimiento durante varias muestras y después detenida; proyección de flecha 377→364→358→356, con etiqueta en el mismo lado. Separación 0→100 y regreso, arrastre interrumpiendo enfoque, selección rápida 3→4→3→2 sin estado de movimiento atascado. Ampliar/Escape/foco, galería de Vástago, detalle original/detalle, página dimensional 6 de 8 y descarga PDF conservados.
- Escritorio 1280×800 y emulación 391×844/320×812. Selector de pieza y accesos Evidencia/Volver al modelo operativos; sin desbordamiento horizontal. Viewport normal restablecido. Capturas y muestras temporales privadas `r172-focus-final.json`, `r172-separation-proof.json`, `r172-motion-samples.json`, `r172-mobile-proof.json` y PNG. No se probó un teléfono físico, no se midieron 60 FPS y no se modificó la preferencia de movimiento de Windows: la política reducida se verificó por código/pruebas.
- Cero errores de consola capturados. Permanecen avisos THREE.Clock; el nuevo entorno local produce un aviso de precisión X4122 en el compilador de shader de este equipo. El modelo se dibuja y permite interacción. No se oculta el aviso ni se presenta como un error resuelto; requiere cotejo en otros controladores antes de ampliar compatibilidad.
- 53 tablas y diez secuencias exactas, incluidas sesiones; sin nueva entrega, enlace, informe, inferencia o exportación. PDF archivado descargado: 3.227.545 bytes, SHA256 `cddf1afcd6ef3a1a2724033f52c2dbf97b553a1b89d907414fd19ef7aa2decb3`.
- Sólo web activada: `sha256:eeda5da19629de4b0d3a718b167d7ce2bc3c35288224ee3b44afcb5095055167`. API/worker `abed3a2a88b8` y vectorizador/base conservados. Logs efectivos de web/api/rag-worker/db/vectorizer desde 16:13:05 UTC: 46 líneas, sin marcadores error/fatal/panic/exception/failed. Es una lectura de ese intervalo local, no una certificación de todos los entornos.

Evidencia privada en `.local/validation/r172-*`, excluida de Git y de las capas de la web. Las capturas no se usan como única prueba de fluidez: se guardan muestras temporales. Sin cambios de datos, esquema, plantilla Word/PDF o permisos.

## Recuperación

Sólo se sustituye la web local. Imagen anterior conservada como `hpi-informes-local-web:r171-before-motion`; código previo `3b3283f03b7fa4db29aade912ae2ac61663793c9`. No requiere migración. No se modifica AWS ni se activan modelos externos. El objetivo completo continúa; después de este frente, volver a recolección/cotejo de informes y fotos.
