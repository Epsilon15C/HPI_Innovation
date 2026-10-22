# Hito 09 · Interfaz limpia y vínculo de OT

22-10-2026, America/Lima (UTC−05:00). Pedido: aplicar R72 en las pantallas de proveedores/ofertas y añadir un panel pequeño para crear OT o enlazar una existente. [Contrato R73](../specs/009-proveedores-ofertas.md), posterior al hito 08.

## Interfaz

Proveedores conserva título, búsqueda, empresa/especialidad/contacto/estado y acciones. Se retiran el subtítulo redundante, la versión del maestro en cada fila y el marcador repetido de RUC ausente. El RUC aparece cuando existe. El editor conserva fuente obligatoria y nombres accesibles de campos; retira la nota permanente y reduce etiquetas de web/RUC/especialidad.

Ofertas conserva selector del requerimiento, panel OT, piezas y tarjetas. La tarjeta muestra proveedor, estado y precio; presenta cantidad/plazo/parte/descripción ofrecidos sólo si están registrados. Detalle despliega procedencia, notas, versiones y origen del informe. No sustituye datos ofrecidos ausentes por datos solicitados ni oculta precio ausente/estado comercial. Se retiran subtítulo, instrucciones permanentes, contadores vacíos y repetición de datos no indicados. También se retiran las explicaciones redundantes del listado de requerimientos.

El panel OT muestra código/nombre y Cambiar/Enlazar OT/Nueva OT. Buscar por código, nombre o cliente; Otro / Sin especificar quita el vínculo administrativo, conservando el origen documental. Nueva OT usa cuatro campos: código y nombre obligatorios, cliente/componente opcionales. Alta anidada y enlace son acciones separadas: crear conserva el maestro aunque se cancele después su enlace. No genera códigos de OT, crea clientes por suposición ni conecta ERP.

## Datos y versiones

La nueva ruta PUT purchase-requests/:id/work-order verifica versión del requerimiento y del maestro OT. El código debe coincidir literalmente con el del informe de origen cuando éste está identificado. Devuelve conflicto ante edición concurrente/incompatibilidad y rechaza OT inexistente o combinación incompleta de ID/revisión. La interfaz muestra el error y permite Actualizar, recuperando requerimiento/listado sin simular éxito.

Snapshot mínimo en data.workOrder: ID/revisión/código/nombre/cliente/customerId. Nueva versión SOL transaccional con historial inmutable; origen e ítems conservados. La edición regular del requerimiento preserva ese vínculo, sin aceptar un snapshot arbitrario del cliente. Guardado idéntico con revisión vigente no duplica. Cambiar el maestro no altera snapshots anteriores. No requiere migración ni backfill. Las ofertas conservan su versión anterior y requieren revisión explícita para asociarlas a una SOL nueva.

## Validación

- SDD previo y tres contratos rojos por ruta ausente, `clean-ot-red.txt`. Una ejecución preliminar añadió OT antes del censo original y afectó ese caso; se ordenaron las altas después del censo y se repitió desde cero. Rojo definitivo: tres contratos nuevos fallidos, además del agregado padre.
- Verde desde hpi_test recreada: **92 pruebas aprobadas / cero fallos**, `clean-ot-green.txt`. Incluyen creación mínima con ceros iniciales, enlace/consulta/historia, revisiones obsoletas, origen incompatible/inexistente, snapshot protegido frente a edición regular/maestro, repetición idéntica, desvinculación y rollback al fallar el historial. hpi_local no se utilizó para altas automáticas de QA.
- Backend y ambas entradas frontend compilados, `clean-ot-build.txt` y `clean-ot-build-web-final.txt`. Docker local actualizado. Sin cambios de Word, fotos ni RAG.
- Navegador real: búsqueda sin coincidencias, alta mínima anidada, rechazo de OT real duplicada sin crear registros, cancelación sin vínculo y Escape/foco de ventana superior. SOL-000002 enlazada a OT 2321 como V2; los dos repuestos y el informe EV-2324 V1 permanecen intactos. Oferta Por consultar revisada explícitamente a V2/SOL V2 sin añadir precios; historial V1/V2 visible y origen conservado. Vínculo/oferta persisten tras recarga.
- Escritorio 1280 × 900 y móvil 391 × 844: panel y alta/búsqueda caben, sin desbordamiento global. La tabla de proveedores conserva desplazamiento horizontal propio. Viewport temporal retirado. Capturas privadas `clean-ot-{desktop,mobile,mobile-link,mobile-create}.png` y `clean-suppliers-desktop.png`.
- Última compilación: intento de enlazar una OT real distinta devuelve conflicto, conserva OT 2321/SOL V2 y Actualizar cierra la ventana y recupera el requerimiento vigente. Sin nueva versión ni mutación por ese intento. No se forzó concurrencia humana en UI; CAS obsoleto se valida en hpi_test.
- Respaldo previo `hpi-20261022-163512.dump` y final `hpi-20261022-163903.dump`, restaurados. Veintiuna huellas original/restauración iguales. Diecisiete tablas no afectadas conservadas; todas las versiones históricas previas de SOL/ofertas y SOL-000001 sin cambios. Las únicas modificaciones esperadas son SOL-000002 V2 y oferta V2, con V1 intactas. Evidencias `clean-ot-conservacion.json` y `clean-ot-final-backup.json`, privadas.

## Límites

R72 se aplicó a estas pantallas y ventanas; no se declara revisada toda la aplicación. El vínculo es local y no modifica el código OT del informe. La creación de OT con código nuevo se valida en hpi_test; en la base de trabajo sólo se comprueban la OT real existente, el rechazo de duplicado y el vínculo. Comparación comercial, adjuntos gestionados, homologación y comunicaciones siguen pendientes conforme al plan previo.
