# R81 · Cotizaciones en una plataforma aparte

Pedido de Bryan, 22-10-2026, America/Lima: quitar Cotizaciones de esta app porque irá en otra plataforma. Tras la pausa, Bryan pidió completar y probar el cambio. Estado: retirada de navegación/pantallas y del asignador de correlativo implementada localmente. Los registros y servicios de conservación permanecen; no se migran ni borran. Evidencia en [hito 12](../docs/HITO-12-cotas-2d-cuerpo-intermedio.md).

## Alcance

- Retirar Cotizaciones de la navegación y del recorrido de esta app de informes, incluidas las pantallas comerciales accesibles desde ese módulo.
- Retirar del formulario de informe la asignación automática del número de cotización. No consumir correlativos comerciales al crear o editar un informe.
- Mantener OT, clientes/contactos, equipos, control dimensional, fotografías, informes guardados y descargas Word/PDF. La necesidad o el listado de repuestos descrito en un informe continúa siendo contenido técnico del informe.
- Conservar registros de requerimientos SOL, proveedores, ofertas, versiones, referencias y archivos existentes. No borrar tablas, reiniciar secuencias, modificar snapshots ni ejecutar una migración destructiva para ocultar la interfaz.
- La plataforma comercial y un futuro contrato de intercambio por OT se diseñarán aparte. Este pedido no implica construirla, trasladar datos ni conectar sistemas ahora.

## Aceptación para la continuación

1. No aparece Cotizaciones en la barra lateral ni se puede abrir su pantalla desde los accesos normales de esta app.
2. Crear/editar un informe no solicita ni asigna un correlativo nuevo de cotización.
3. Informes existentes conservan sus datos y archivos históricos; no se reescriben sus versiones al retirar un control de captura.
4. OT, clientes, equipos, repuestos del informe, preview y descargas siguen disponibles. Cualquier referencia comercial histórica que deba conservarse se distingue de una nueva asignación automática.
5. Verificar rutas/llamadas afectadas y conservación de registros antes/después. Añadir pruebas de comportamiento si se modifica lógica de creación, persistencia o correlativos; no usar pruebas que sólo repitan clases CSS o textos de navegación.

La separación prevalece sobre los planes anteriores R67–R73 de ampliar el módulo comercial dentro de esta app. Sus implementaciones y evidencias permanecen como antecedentes, sin atribuirlas a la futura plataforma.
