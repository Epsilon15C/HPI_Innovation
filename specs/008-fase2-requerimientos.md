# 008 · Fase 2: requerimientos para cotizar

21-10-2026, America/Lima. Bryan pide diez mejoras adicionales y avanzar la construcción de la fase 2. El plan del proyecto padre prioriza informes y después cotizaciones/proveedores/siguientes acciones. Este primer incremento local prepara requerimientos de compra desde informes guardados. No cambia el precio/plazo del piloto ni autoriza mensajes, compras, cloud o integración ERP.

## R67 · Requerimiento con origen

Crear desde una versión actual guardada del informe. Guardar su ID, revisión, hash y cabecera mínima (OT, cliente, EV) en snapshot, y conservar el vínculo a la versión inmutable. Copiar cada fila de repuestos con identidad propia, incluso si se repite el número de parte. Cantidad, código y descripción se mantienen literales; no inventar cantidad 1 ni unidad. No copiar fotos/base64. Permitir notas y filas manuales posteriores.

Código interno SOL correlativo, distinto de COT del cliente y del código de informe. Identidad UUID y clave de borrador idempotente: doble clic/reintento conserva la misma solicitud, y reutilizar la clave con otro origen devuelve 409. No deduplicar solicitudes de un mismo informe por inferencia: se permiten si la identidad de borrador es diferente. Origen obsoleto 409; inexistente 404. Una revisión posterior del informe no altera la solicitud existente.

## R68 · Edición e historial

Guardar como borrador interno; no mostrar Enviado/Compra aprobada sin esas acciones verificadas. Editar con revisión esperada y transacción: conflicto 409, no sobrescribir cambios ajenos. Guardado idéntico no genera versión duplicada. Snapshot inmutable por versión, con fecha ISO mostrada en Perú. Corregir filas no modifica el informe de origen. Preferencia Original/Alternativo/Sin definir expresa intención, nunca equivalencia técnica aprobada. Añadir/eliminar filas sólo afecta la próxima versión de la solicitud; la anterior se conserva.

UI: Cotizaciones → requerimientos, búsqueda por SOL/OT/cliente, alta y edición en ventana, cancelación/Escape sin guardar, filas compactas y desplazamiento propio. Nuevo desde informe guardado con nombre OT/cliente/EV/V, más opción Otro / Sin especificar para preparar una solicitud manual sin depender del informe; distinguir el origen manual. No poblar proveedores ficticios ni enviar nada.

Aceptación TDD: snapshot de cantidades vacías/cero/texto y códigos repetidos, creación concurrente idempotente, clave reutilizada con otro origen, informe obsoleto/inexistente, edición CAS e historial inmutable, no mutación del origen, datos inválidos/filas duplicadas y guardado idéntico. Navegador: crear, editar/cancelar/reabrir y conservar origen, escritorio/móvil. Probar integración sólo en hpi_test; copia de QA explícita para UI.

## Incrementos posteriores propuestos

Ver [diez mejoras y secuencia](../docs/FASE-2-MEJORAS.md). Proveedores, ofertas, moneda/impuestos/flete, selección técnica, seguimiento y comunicaciones se construyen sobre estas identidades. No añadir sincronización o automatización externa hasta definir accesos, responsables y confirmaciones.
