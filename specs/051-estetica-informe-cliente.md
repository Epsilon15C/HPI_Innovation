# R190 · Presentación del informe compartido del cliente

Pedido directo de Bryan del02-11-2026: continuar mejoras estéticas mapeadas; eligió «Informe compartido del cliente». Fondo claro y marca HPI. No continuar la pantalla de guardados en este lote.

## Cambio observable

- Cabecera legible con título del componente, OT y versión; acceso claro a Descargar PDF y Mis informes. Conservar identidad y enlaces, sin estados de aprobación inventados o etiquetas técnicas internas.
- Navegación de cuatro vistas con iconos, texto y contadores discretos. Activa visible sin depender sólo del color; aria-pressed, aria-controls y región relacionada con el botón seleccionado. Selección inmediata y hoja estable deR188 conservadas; no cambiar foco deR182.
- Resumen con tarjetas de componentes y separación clara entre observación y recomendación. Fotos completas, sin zoom/crop automático o controles sobre el daño. Galería con filtro existente y vacío comprensible cuando no hay fotografías.
- Mantener comentarios largos legibles, nombres largos ajustados y acciones de44px en escritorio/móvil. Ninguna nueva librería, fuente externa, animación de medidas/conteos o transición de tamaño.

## Conservación

No cambiar AssemblyViewerCore/AssemblyScene/cámara, clasificación, colores técnicos, auth/sesiones/token, descarga/exportaciones, datos/BD o backend. No publicar. Las clases nuevas se acotan aClientReport, no al panel trabajador ni al contenido deOriginalReportPaper.

## Prueba

Fixture sintético del componenteClientReport real con tres imágenesSVGautoradas y dos piezas, variantes texto largo/sin fotos. Fuente3D sustituida sólo en ese bundle deQA: acreditaUI/DOM, no3D integrado. Actualizar sólomarkup/estilos; callbacks existentes conservados. Prueba roja antes del código sobre la relación entre navegación y región, luego verde y navegación/filtro/paginación. Validar1280x900/391x844, teclado/foco y desborde. No fulltypecheck nuevo: quedó incompleto por memoria enR189 y no se repite en este frente.

Recursos: una ejecución por vez, guardia launcher-aware1CPU/512MiB agregados/Job352+reserva160, Node192/semispace4. esbuild nativo e iconos existentes acotados; sin Vitebarrel/instalación/API/modelos. Servidor transitorio sólo127.0.0.1:5188, identidad/stopmarker propios; no intervenir si está ocupado. Evidencia privada por fecha. Móvil emulado no equivale a dispositivo físico; PDF/BD fuera de esta aceptación visual.
## Resultado local · 02-11-2026

Implementación local y cuatro pasadas finales8/8 bajo el alcance descrito. Cabecera móvil corregida después de observación. Ver .local/exportaciones/2026-11-02/cliente-ui/revision-y-validacion.md y resultado-verificado.json. No despliegue, informe privado, PDF real, auth, 3D integrado o aprobación completa de tipos. Clasificación/escena preservadas porSHA.
