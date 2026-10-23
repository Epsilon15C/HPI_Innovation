---
name: hpi-sdd
description: Define y mantiene especificaciones ejecutables del flujo de informes HPI, contratos, decisiones y aceptación trazable. Usar antes de implementar o al cambiar alcance; SDD significa desarrollo guiado por especificación.
---

# SDD para HPI

Leer el pedido vigente, `ESTADO.md` y `specs/001-flujo-local.md`. Identificar el cambio observable y su fuente: decisión de Bryan, PDF original, extracción o propuesta. Conservar el alcance azul actual y la preparación verde; no convertir una muestra documental en un requisito industrial aprobado.

Usar el [diagrama original y su mapa de bloques](../../../specs/references/flujo-azul-verde.md) para reconstruir el alcance. La imagen original permanece junto al mapa. No reducir el pedido a un subconjunto del azul por priorizar una mejora de UX.

Actualizar la especificación antes del código: entrada, salida, estados, errores, persistencia, datos ausentes y aceptación. Usar identificadores de requisito para relacionar pruebas y contrato. No imponer una plantilla nueva si la especificación existente alcanza.

Conservar contratos clave: guardar exige revisión esperada; exportar conserva snapshot pendiente de aprobación; cada imagen tiene fuente y hash; cada bloque del corpus tiene página/texto literal/revisión pendiente. OT no es llave única de documento. El formato visual no determina las columnas PostgreSQL.

Leer [contrato JSON](../../../specs/report-content.schema.json) al modificar campos. Si cambia, actualizar validador, interfaz, migración cuando corresponda y pruebas afectadas. La integración ERP exige identidad/fuente de verdad e interfaz confirmadas, sin suponer escritura directa.

Registrar decisiones y límites en el plan. Cerrar con evidencia y pendientes concretos en el estado, conservando otros frentes. No marcar terminado un requisito por haber escrito su plan.

Decisión de Bryan: aprobaciones y cambios relevantes de estado llevan ventana flotante con Aceptar/Cancelar, identidad del informe y revisión. Cancelar no muta; Aceptar valida revisión y espera persistencia. Leer R19 en la especificación al implementar ese frente. No presentar el requisito documentado como función ya implementada.

Corrección vigente R39/R40: la captura termina en la cuarta sección con Ver reporte completo. No añadir una quinta validación ni una transición a revisión. Guardar borradores y descargar el PDF no requieren confirmaciones ni conclusión completa y no equivalen a aprobar. Guardar explícitamente ficha/fotos en PostgreSQL con versión, hash y conservación de revisiones; mantener el borrador local ante fallos. Separar este recorrido de las exportaciones del prototipo `/local.html` y de futuras aprobaciones R19.

R47 implementa cierre de edición Borrador/Finalizado para informes guardados: CAS de versión, bloqueo 423 sobre escritura cerrada, cierre/reapertura idempotentes, nuevas versiones y confirmación Aceptar/Cancelar. Es una aplicación concreta de la ventana de R19; las aprobaciones técnicas y emisión heredadas conservan su alcance pendiente. R44/R46 establecen acomodo fotográfico automático por defecto, con elección manual persistida, y R45 selección explícita de textos históricos, conservando procedencia y significado.

Corrección vigente de Bryan del 23-10-2026, R84–R87: cinco pestañas de captura (Datos generales con imagen de llegada, Datos del componente/máquina, Componentes evaluados, Control dimensional, Repuestos y cierre). Sustituye las referencias anteriores a cuatro secciones; no es quinta validación ni aprobación. Siguiente manual con mini resumen y obligatorios propios. OTRO en mayúscula, primero y con entrada manual en Marca/Modelo. Textos frecuentes como botones visibles de un clic con Deshacer. Preview al 100 % por defecto y rueda sólo dentro del lector, hasta 25–200 %; conservar exportación. Calendarios anclados en portal sobre los contenedores, ajustados al viewport y Escape sin cerrar el diálogo padre. Consultar specs/015-captura-calendario-zoom.md.
