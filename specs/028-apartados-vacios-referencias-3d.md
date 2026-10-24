# R120–R122 · Apartados vacíos, referencias y semáforo

Pedido de Bryan del 24-10-2026, America/Lima: omitir llegada sin fotografía y conclusiones vacías para evitar apartados/hojas vacíos; volver a probar PDF. Ampliación del mismo turno: 3D siempre con separación mínima al abrir, flechas de referencia aproximadas y clic para consultar fotos/observaciones.

## R120 · Presentación sin contenido vacío

La portada conserva datos generales/componente/máquina y pie. Si no hay una fotografía de llegada con URL no vacía, omitir título, recuadro y comentario de llegada; no borrar los datos del editor ni crear una hoja de continuación por ese comentario. Ocultar el bloque ya dibujado en el fondo de la plantilla sin cubrir los campos de máquina o el pie. Mantener la foto y su comentario cuando existan.

Considerar vacías las conclusiones inexistentes, lista vacía o entradas sólo de espacios/saltos. En ese caso no añadir encabezado, recuadro ni página propia, tampoco después de maquinado largo. Si existen, conservar texto completo y la regla R94: compartir hasta media hoja de maquinado y continuar sin recorte. No cambiar otras secciones ni renumerar los títulos originales. Misma composición en preview, lector, cliente y PDF nuevo; datos y fuentes sin mutar.

Los PDF y entregas archivados siguen inmutables. Para verificar la corrección, generar nuevos archivos y entregas de la misma versión guardada, conservando los anteriores; el panel muestra la entrega más reciente de esa revisión. No afirmar que un archivo histórico descargado cambió.

## R121 · Visor compacto con flechas

Cada apertura y Restablecer inician separación 0, mínimo del control. El técnico/cliente puede separarlas temporalmente. Giro y selección de una/varias piezas conservados.

Flechas visibles desde etiquetas legibles hasta su anclaje proyectado sobre la pieza; se actualizan al girar/zoom/separar/ocultar, con reparto de etiquetas dentro del área y sin tapar controles. Clic y teclado seleccionan el punto o pieza y muestran sus fotografías, observación y recomendación existentes. Puntos manuales conservan fotos, posición y recetas.

Cuando una pieza no tiene puntos manuales pero sí fotos y observación/recomendación, mostrar una referencia aproximada por pieza, calculada sobre su geometría básica. No guardar un punto ficticio, no localizar automáticamente un defecto ni llamar daño a todo comentario. Etiquetas distinguen Punto de Observaciones por pieza; el visor sigue siendo esquemático y las ubicaciones son de referencia. Ninguna flecha lleva fotos de otra pieza o informe. Sin evidencia, no inventar una referencia. La selección queda disponible también en lista/2D si falla WebGL.

## R122 · Uso de colores como semáforo

Pedido explícito de Bryan en el mismo turno: documentar el uso de semáforo y mostrar verde en buen estado, amarillo si requiere trabajos pequeños y rojo si requiere trabajo. Contrato de etiquetas: **Buen estado** (verde), **Trabajo menor** (amarillo), **Requiere trabajo** (rojo) y **Sin clasificar** (neutro cuando no se ha asignado).

| Valor guardado | Color | Etiqueta |
|---|---|---|
| good | Verde #2f9461 | Buen estado |
| minor | Amarillo #d6a61d | Trabajo menor |
| work | Rojo #c94444 | Requiere trabajo |
| Campo ausente | Neutro #82949b | Sin clasificar |

El técnico asigna manualmente el estado visual por componente o punto. Un punto puede precisar su propio estado; si no tiene, usa el de la pieza. No clasificar automáticamente leyendo palabras ni convertir Conforme/No conforme, un importe o una tolerancia en carga de trabajo. Un texto de buen estado no es un diagnóstico automático. Ausencia de dato permanece neutra. No confundir el semáforo con urgencia, criticidad de seguridad, aprobación técnica o estado administrativo del informe.

Persistir valor enumerado en el JSON de la versión, con validación y proyección pública explícitas. Cliente de sólo lectura. Color y etiqueta juntos en flechas, selección y evidencia; leyenda accesible y botones operables por teclado. Mantener contraste y no depender sólo del color. El cambio no añade colores al formato impreso original ni modifica las entregas históricas.

Pruebas: estados permitidos, rechazo de valores inválidos, herencia pieza/punto, persistencia/reapertura/proyección y sin mutación del diagnóstico. No rellenar estados históricos por inferencia para que la demostración tenga colores.

## TDD y aceptación

Casos previos: llegada sin foto/URL vacía, comentario largo sin foto, con foto; conclusiones vacías con maquinado corto/largo y mezcla de entradas vacías/reales; no mutación. Visor: mínimo, puntos propios, referencias sólo con evidencia de esa pieza, piezas sin duplicar referencia al tener puntos, ocultas y etiquetas dentro del área con varios anclajes/selección.

Validar composición/SVG y navegador trabajador/cliente. Abrir, separar, cerrar/reabrir y comprobar 0; clicar flecha real y referencia nueva, leer fotos/observaciones propias y girar. Generar nuevos PDF de OT 2321/2323/2328, comprobar portada sin llegada de 2323, eliminación de conclusión vacía y reducción 2328 de 10 a 9 páginas; descargar por panel y cotejar SHA-256 con archivo. Preservar entregas y fotos previas. Todo Docker, sin despliegue externo ni aprobación técnica.

Precisión 24-10-2026: el estado neutro se llama Sin clasificar; tener observaciones/recomendaciones no significa que falte evaluación. Prueba de recorrido con una revisión identificada de OT 2321, estados de demostración manuales y puntos/fotos existentes conservados; guardar, entregar y reabrir desde panel. No convertir estos colores de prueba en diagnóstico técnico aprobado.

## R123 · Franjas y selección

Bryan confirma combinar niveles amarillo + rojo en cada punto. Selección manual múltiple de Trabajo menor/Requiere trabajo; Buen estado es exclusivo. Guardar workAssessments opcional junto al workAssessment de mayor trabajo, conservar datos antiguos de un solo nivel, validar valores/duplicados/contradicciones y proyectar la lista al cliente. Flecha y evidencia muestran franjas/etiquetas; pieza combina niveles de sus puntos y propio estado sin añadir verde cuando hay trabajos pendientes. No deducir niveles de palabras. Mostrar todas las piezas como acción visible; selección con fila, flecha y contorno de pieza destacados sin sustituir semáforo. Prueba roja/verde de herencia, proyección, validación y persistencia; prueba UI real guardada/reabierta en cliente.

Al añadir esta entrega al panel, ofrecer sólo entregas de la versión guardada que se está mostrando. Una entrega anterior conserva sus datos/colores y no representa los cambios del borrador ni de una nueva versión. Generar la entrega actual antes de vincularla; nunca presentar la asociación de una entrega antigua como guardado de los colores nuevos.
