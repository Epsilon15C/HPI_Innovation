# 009 · Proveedores y ofertas por ítem de OT

22-10-2026, America/Lima. Pedido de Bryan: continuar con proveedores/ofertas por ítem, datos reales de los informes y SDD/TDD. Complementa R67/R68 sin modificar informes ni enviar comunicaciones/comprar.

## R69 · Proveedores

Directorio local editable y versionado: nombre, tipo (proveedor/fabricante/otro), RUC opcional de once dígitos, web, contactos opcionales (nombre/correo/teléfono), familias, notas, referencia de procedencia y activo. No inferir proveedor desde cliente/marca del informe ni inventar RUC/contactos. Alta, edición con revisión esperada, idempotencia por UUID y snapshots inmutables. Origen manual distinguido de referencia pública; una edición manual conserva el antecedente y se identifica como tal. Duplicados normalizados de nombre devuelven 409, sin fusionar empresas por RUC o alias supuesto. Baja lógica preserva ofertas previas.

## R70 · Ítem, versión y oferta

Cada entrada pertenece a SOL, versión inmutable e ID de fila, no al número de parte ni sólo a OT. Guardar snapshot de fila/proveedor. Varios proveedores y varias referencias de un mismo proveedor permitidos. Cantidades/códigos solicitados siguen literales. Estado inicial Por consultar: no implica contacto ni respuesta. Estados Cotizado, Sin stock y No cotiza exigen proveedor identificado y referencia de fuente declarada. Precio/moneda/cantidad ofrecida ausentes permanecen null; cero de precio se conserva explícitamente, cantidad ofrecida para Cotizado debe ser positiva. Cotizado exige unidad, moneda PEN/USD/otra explícita, fecha de oferta y precio unitario decimal exacto. No calcular total, IGV, cambio, cobertura o compatibilidad desde datos ambiguos.

Moneda Otra exige código ISO de tres letras declarado. Decimales sin miles: admitir punto o coma decimal y conservar literal, normalizar en numeric PostgreSQL, máximo cuatro decimales. Plazo, pago, vigencia y condiciones se registran tal como se recibieron. Nunca completar precio/plazo con la demo. Referencia comercial declarada no equivale a verificación del documento. Datos de informe sirven para necesidad/origen; sólo una fuente explícita respalda precio o proveedor comercial.

Crear con clave UUID idempotente, verificar revisión actual de requerimiento y pertenencia de fila; 409 obsoleto, 404 origen ausente, 400 fila ajena. Editar con revisión esperada transaccional; historia inmutable y rollback si falla el archivo. Al cambiar SOL, mantener ofertas antiguas como De otra versión; no trasladarlas a una fila nueva ni considerarlas vigentes automáticamente. Edición de proveedor no altera snapshot de ofertas anteriores. Filas eliminadas siguen consultables con sus ofertas anteriores.

## R71 · Interfaz y datos reales

Aplicar también R72 del SDD general: evitar etiquetas y descripciones secundarias redundantes; expresar la relación SOL/ítem/oferta mediante jerarquía y agrupación. Conservar sólo la ayuda necesaria para distinguir datos solicitados, datos ofrecidos y estados.

Cotizaciones mantiene tres pestañas: Requerimientos, Proveedores, Ofertas por ítem. Selector SOL con OT/cliente, lista de sus ítems y ofertas por estado/proveedor/referencia. Ventanas de alta/edición con Cancelar/Escape/foco. Selector proveedor con Agregar nuevo y Otro / Sin especificar; lo último sólo permite Por consultar sin crear proveedor ficticio. Campos cortos en columnas y controles con etiquetas. Ofertas obsoletas identificadas; no botón de compra/envío/aprobación técnica.

Revisar los informes originales y registrar archivo/página de cada dato. Las referencias públicas del directorio previo no prueban oferta, stock, compatibilidad ni vínculo comercial con HPI. Excluir precios/contactos ficticios de demo. Cargar necesidad real desde informe de OT 2321; entradas Por consultar explícitas si no hay oferta comercial trazable. Material privado y evidencia fuera de Git.

Aceptación TDD: proveedor CRUD/CAS/duplicado/baja, snapshots; dos filas con igual código sin mezclar ofertas, varios proveedores, precio cero/null/decimales, fuente faltante, cantidades inválidas, fila ajena/versión obsoleta, reintentos, historial/rollback, ofertas antiguas tras editar SOL, preservación de informe y snapshot de proveedor. Después compilar, migración aditiva con respaldo/restauración, pruebas UI escritorio/móvil y huellas de tablas previas.

Pedido posterior de Bryan: preparar `entrada-proveedores/OT-2321/{Textos,Imagenes,Documentos}` y una plantilla para pegar respuestas, sin sobrescribir material existente. Contenido privado excluido de Git/Docker, guía versionada y comando para otras OT. Es una bandeja de archivos local; no constituye carga automática, OCR ni adjunto gestionado por la aplicación. La fuente de una oferta sigue siendo una referencia declarada. Respaldar también estos archivos fuera del dump PostgreSQL.

## R73 · Pantallas limpias y vínculo de OT

Pedido del 22-10-2026: aplicar R72 a Proveedores y Ofertas; retirar subtítulos redundantes, instrucciones permanentes y marcadores repetidos de datos ausentes. Conservar campos accesibles, precio ausente, estado comercial, procedencia consultable y errores. Referencias/notas/versiones quedan en un detalle desplegable de la oferta; el listado resume proveedor, estado y datos comerciales presentes. Los datos ofrecidos ausentes no se sustituyen por los solicitados.

En Ofertas, un panel compacto muestra la OT y permite Enlazar/Cambiar, Nueva OT y Otro / Sin especificar. Buscar OT por código/nombre/cliente. Nueva OT reutiliza el alta local mínima de código real/nombre y cliente/componente opcionales; crear no significa enlazar: la selección se confirma con Enlazar OT. Cancelar/Escape no cambia el vínculo; crear una OT y cancelar el vínculo conserva el maestro creado, disponible para elegir después. No conectar ERP ni generar códigos de OT por suposición.

PUT purchase-requests/:id/work-order recibe expectedRevision, workOrderId y workOrderRevision (ambos null para quitar vínculo). Verifica revisiones del requerimiento/OT, existencia y coincidencia literal del código con OT del informe cuando la fuente es un informe identificado. Rechazar 404 inexistente, 409 obsoleto/incompatible y 400 mezcla de ID/revisión. No emparejar ceros iniciales por inferencia. Guardar snapshot mínimo en data.workOrder (ID/revisión/código/nombre/cliente) y nueva versión transaccional del requerimiento. Repetir idéntico con revisión actual no duplica. Historial, source e ítems se conservan; edición regular preserva el vínculo, sin aceptar snapshots enviados por el cliente. Sin migración ni backfill. Desvincular conserva el texto OT del origen documental, identificado como procedente del informe.

El vínculo es parte de la versión SOL: las ofertas anteriores siguen asociadas a su versión y muestran su estado obsoleto. Cambiar el maestro no modifica el snapshot. Fallo al archivar revierte el vínculo/revisión. Aceptación TDD: crear OT mínima con ceros iniciales, enlazar/consultar/historia, CAS de ambas revisiones, idempotencia, desvincular, inexistente/incompatible, edición regular y snapshot protegido, rollback; comprobar UI escritorio/móvil, búsqueda, alta cancelada, creación y enlace, detalles y persistencia. No crear OT ficticias en la base de trabajo para probar; usar hpi_test para altas y una OT real para la comprobación local del vínculo.
