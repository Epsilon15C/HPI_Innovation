# Hito 07 · Visor compacto y comienzo de fase 2

21-10-2026, America/Lima. Bryan pidió simplificar el 3D a una opción pequeña para ver cotas y mover la pieza, diez mejoras adicionales y avanzar la fase 2 según el plan. [Diez mejoras propuestas](FASE-2-MEJORAS.md), [SDD R67/R68](../specs/008-fase2-requerimientos.md).

## Visor simplificado

Botón pequeño Vista 3D, ventana de hasta 840 px, una pieza encuadrada, selector de familia, cotas registradas de sólo lectura, giro/zoom/restablecer y esquema 2D. La camisa conserva un corte ilustrativo para ver su interior. Se retiran del recorrido los controles de despiece/cortes/zonas/transparencia y los datos/fotos adicionales. El motor anterior queda disponible en código/historial, sin esos controles visibles. Esta precisión sustituye la interfaz amplia del hito 06.

La cámara encuadra cada pieza según su perfil y el ancho disponible. Camisa y pistón comprobados en pantalla; A2 conserva su lectura literal. Sin geometría calibrada: las cotas no escalan el modelo desde números sin unidad. Escape devuelve foco, y las 26 entradas de camisa permanecen idénticas después de cerrar. Ventana móvil de 368 px y página de 391 px sin desbordamiento horizontal. Capturas privadas `visor3d-compact-{desktop,mobile}.png` y comprobación `visor3d-compact-check.json`.

## Primer incremento de fase 2

Cotizaciones incorpora requerimientos internos de repuestos. Crear desde la versión actual de un informe guardado copia cabecera mínima y filas con cantidades/códigos/descripciones literales; conserva ID/revisión/hash y vínculo a la versión original. También existe Otro / Sin informe para entrada manual con OT/cliente opcionales. No copia fotos ni base64.

Cada requerimiento tiene UUID, código SOL correlativo independiente de COT del cliente e identidad de borrador para reintentos. Las filas tienen UUID propio aunque compartan número de parte. Editar título, notas, número de parte, descripción, cantidad, unidad y preferencia no modifica el informe. Original/Alternativo expresa intención pendiente de revisión, no equivalencia técnica.

PostgreSQL conserva `purchase_requests` y `purchase_request_versions`, con clave foránea al informe/versión cuando existe. Edición transaccional con revisión esperada; origen inmutable por API, procedencia de fila conservada por el servidor, guardado idéntico sin duplicar versión, trigger contra actualización/borrado del historial. Consulta de las últimas 30 versiones, sin borrar las anteriores. La app muestra Borrador interno / Sin enviar. No hay proveedor ficticio, envío, selección de compra ni acción ERP.

La migración aditiva `130_purchase_requests.sql` se aplica después de respaldo previo restaurado. No modifica el esquema/datos de informes. Backup ampliado para comprobar las dos tablas nuevas además de las quince anteriores.

## Comprobación

- TDD: tres casos de negocio rojos antes de la implementación. Después **85 pruebas aprobadas / cero fallos**, PostgreSQL hpi_test desde cero. Incluyen creación concurrente idempotente, filas repetidas, cero/vacío/texto literal, fuente obsoleta/inexistente, reutilización de clave, CAS, guardado idéntico, versiones inmutables y rechazo de procedencia manipulada. Un fallo inducido al insertar la versión revierte tanto creación como edición.
- Una ejecución intermedia reutilizó hpi_test y falló en casos anteriores por datos remanentes; se descartó como evidencia verde y se repitió desde una base vacía, sin modificar hpi_local. Evidencia definitiva: `purchase-green.txt`; rojo: `purchase-red.txt`.
- Backend y ambas entradas frontend compilados en Docker. API/BD/vectorizer saludables; web y worker activos en loopback.
- UI real: alta manual cancelada conserva lista vacía; creación desde EV-2325 V2 copia dos filas reales de la copia de QA. SOL-000001 quedó identificado como **QA · Requerimiento OT 2321 · revisión local**, V2. Una nota cancelada no persistió. El cambio de cantidad a cero quedó sólo en el requerimiento de QA; su V1 conserva cantidad 1. Historial V1/V2 y origen EV-2325 V2 visibles. No se guardó ni finalizó el informe de origen.
- Escritorio 1280 × 900 y viewport 391 × 844; página 391 px, modal 356 px sin desbordamiento global. La tabla de edición tiene desplazamiento horizontal propio para conservar campos legibles. Viewport temporal retirado. Capturas privadas `purchase-{desktop,mobile}.png`.
- Respaldo anterior `.local/backups/hpi-20261022-015554.dump`; final `.local/backups/hpi-20261022-020041.dump`, restaurados en hpi_restore_check. Diecisiete huellas iguales entre original/restauración; las quince anteriores siguen idénticas entre respaldos. Evidencia `purchase-conservacion.json` y `backup.json`. Base, fuentes, fotos, credenciales y QA fuera de Git.

## Siguiente incremento

Proveedores/contactos y ofertas por requerimiento/ítem, después costo completo/revisión técnica y siguientes acciones. El primer módulo no implementa todavía comparación monetaria, recepción de ofertas, mensajes, compras, roles empresariales, ERP ni cloud. No compromete el calendario/precio comercial del piloto. El RAG y los informes conservan sus contratos y pendientes previos.
