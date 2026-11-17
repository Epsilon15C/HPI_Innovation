# Opciones para un informe inmersivo de clientes

Revisión del 02-11-2026, America/Lima. Opciones propuestas a partir del visor actual y documentación primaria; no activan nuevas funciones ni constituyen validación industrial. El modelo permanece limpio: fotos y tarjetas dirigen la navegación, sin restaurar marcadores duplicados.

La prioridad es que pieza, foto, cota y explicación formen una secuencia coherente. El visor conserva Three.js; estas propuestas no requieren contratar los productos tomados como referencia. Esfuerzo relativo estimado por alcance técnico, sin compromiso de horas o fechas.

| # | Propuesta HPI | Experiencia y datos necesarios | Prioridad / esfuerzo |
| --- | --- | --- | --- |
| 1 | Foto que orienta el 3D | Elegir una foto recupera un ángulo guardado para su pieza/zona. Guardar cámara y foto; usar orientación aproximada revisada manualmente con los datos actuales. | Alta / medio |
| 2 | Corte desplazable | Deslizador para profundidad y orientación del corte; encuadres interior/frontal/transversal. Guardar plano de vista, sin alterar cotas o calcular medidas desde el esquema. | Alta / medio |
| 3 | Aislar con contexto | Resaltar una pieza y mantener sus vecinas atenuadas mediante un control. Dos piezas pueden verse juntas con sus fotos, sin presentar contacto visual como prueba de interferencia. | Alta / bajo–medio |
| 4 | Vista privada «Mira esta zona» | Compartir una vista guardada con pieza, foto, cámara y corte; respetar acceso cliente y revisión del informe. Referenciar una vista por ID, sin poner credenciales en la URL. | Alta / medio |
| 5 | Comparador antes/después | Dos evidencias reales de la misma pieza y zona con zoom sincronizado o deslizador. Exigir fuente, fecha y etapa de ambas; no fabricar un resultado de reparación. | Alta cuando exista el par / medio |
| 6 | Recorrido continuo | Refinar los capítulos actuales: al cambiar evidencia, la cámara y el resaltado conservan continuidad; cerrar en el ensamblaje. Botones manuales, pausa y movimiento reducido. | Media–alta / medio |
| 7 | Variantes de piezas por familia | Ampliar el catálogo actual con geometría revisada de tapas, ojos, puertos y etapas. Selección por referencia real; usar genérico si falta evidencia, sin copiar una forma por mera semejanza. | Alta para fidelidad / medio–alto |
| 8 | Cota conectada a evidencia | Seleccionar A1 vincula dibujo 2D, zona esquemática y foto de medición, cuando exista. Mostrar valor/unidad del informe; no convertir el 3D referencial en instrumento de medición. | Media / medio |
| 9 | Modo de lectura inmersiva | Reducir cabecera y controles durante lectura; evidencia amplia con el modelo como contexto y acceso directo a original/detalle. Mantener navegación y salida visibles en móvil. | Media / bajo–medio |
| 10 | Vídeo de evidencia por pieza | Añadir clips reales de inspección o prueba con fecha y tiempo del hallazgo. Requiere nuevos archivos, permisos, almacenamiento y revisión; separar lo observado de la hipótesis de causa. | Posterior / medio–alto |

## Qué muestran las referencias

[Nira: sincronizar cámara y foto](https://help.nira.app/articles/28185655674267-sync-the-3d-camera-to-a-photo) documenta alineación cuando existen datos calibrados de posición y orientación. Nuestros JPEG del informe no acreditan esa calibración. Para HPI, la opción1 se plantea como vista manual aproximada; una alineación fotogramétrica sería otro proyecto.

[Nira: comparación A/B](https://help.nira.app/articles/9744378619291-ab-wipe-tool) documenta comparación entre versiones y vistas conservadas. Inspira la opción5; HPI debe emparejar evidencia real por identidad y zona. Un filtro de realce no es una fotografía posterior a reparación.

[Autodesk: herramientas de visualización](https://help.autodesk.com/cloudhelp/ENU/Collab-Home/files/using-the-viewer/Design_Collab_Viewing_Toolbar.html) documenta aislar, enfocar, secciones por planos, explosión y pantalla completa. Son referencias de interacción para2,3y9. Su capacidad de medir modelos no acredita exactitud en nuestro esquema.

[Sketchfab: API del visor](https://sketchfab.com/developers/viewer/functions) expone cámara, resaltado y transiciones entre vistas. Son mecanismos de referencia para1,4y6; no se propone depender de su servicio ni importar modelos de terceros.

[model-viewer: cámara y navegación](https://modelviewer.dev/examples/stagingandcameras/) muestra interpolación, sincronía con desplazamiento y control del objetivo de cámara. Inspira continuidad en6 y una recuperación clara del encuadre. La propuesta mantiene acciones explícitas y la preferencia de movimiento reducido.

## Lote recomendado

Empezar por1,2y3: foto→vista guardada, corte ajustable y foco con contexto. Complementan las tarjetas y el corte actual sin recargar el modelo. Incorporar4 después de definir el contrato de vistas y5 cuando se documenten pares antes/después.

Para que sea replicable, una futura vista debe guardar versión del perfil geométrico, revisión del informe, IDs de pieza/foto/zona, cámara, plano de corte, partes visibles y origen manual/calibrado. Mantenerlo separado de dimensiones y clasificación; validar pertenencia del cliente y revisión en servidor. Los detalles de PostgreSQL requieren su propio SDD/TDD antes de implementarse.

El beneficio esperado es una hipótesis de diseño, no una mejora de comprensión medida. Validar con un trabajador y un cliente: localizar la foto correcta, reconocer la pieza seleccionada, recuperar el corte y distinguir recomendación de trabajo documentado. Registrar dónde dudan y cuántas acciones necesitan.
