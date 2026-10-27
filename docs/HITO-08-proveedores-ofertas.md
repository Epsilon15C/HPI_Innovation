# Hito 08 · Proveedores y ofertas por ítem

22-10-2026, America/Lima (UTC−05:00). Pedido de Bryan: continuar la fase 2 con datos de los informes, SDD/TDD y una carpeta donde pegar textos y copiar fotos. Contrato previo al código: [R69–R71](../specs/009-proveedores-ofertas.md). Continúa el hito 07 y conserva los informes, sus fotos y la función de Word.

## Resultado disponible

Cotizaciones tiene tres pestañas: Requerimientos, Proveedores y Ofertas por ítem. El directorio guarda nombre, tipo, RUC opcional, web, familias declaradas, contactos, notas, procedencia y estado activo. Alta/edición en ventana, cancelación sin guardar y control de revisión. El selector de proveedor permite alta anidada y Otro / Sin especificar, sin crear una empresa ficticia.

Cada oferta conserva SOL, versión e ID de fila. Admite varios proveedores y varias respuestas del mismo proveedor. Registra parte/descripción/cantidad ofrecida, precio unitario, moneda, unidad, fechas, plazo, pago, condición y referencia de respuesta. Los datos solicitados permanecen visibles por separado y sólo se copian a la oferta mediante una acción explícita. Por consultar empieza sin precio ni respuesta; Cotizado exige datos mínimos y fuente declarada. Sin stock y No cotiza también exigen proveedor/fuente. No se deducen capacidad, stock ni compatibilidad.

Precios y cantidades ofrecidas usan cadenas decimales literales y columnas PostgreSQL numeric(18,4), sin parseFloat: vacío/null distinto de cero, punto o coma decimal sin separador de miles, hasta cuatro decimales. No se calculan impuestos, totales, flete ni conversión. Guardar no envía mensajes ni selecciona una compra.

## Persistencia y procedencia

Migración aditiva `140_suppliers_offers.sql`: suppliers, supplier_versions, item_offers e item_offer_versions. CAS para edición, clave de borrador idempotente para creación, transacción que incluye historial y trigger que impide actualizar/borrar versiones. Snapshot de ítem/proveedor conservado aunque cambie el maestro. Ofertas de una SOL anterior se muestran como De otra versión; filas eliminadas siguen consultables, sin reasignación por número de parte. Historia muestra las últimas treinta versiones, sin purgar las anteriores.

Se revisaron 43 fuentes/286 páginas extraídas. La búsqueda textual de proveedor/precio/importe/cotiz/Ferreyros no tuvo coincidencias; esto no prueba ausencia absoluta en imágenes sin texto. Se cotejaron visualmente las páginas 4–6 de la OT 2321: la página 6 respalda dos repuestos y sus cantidades, sin proveedor ni importe. Archivo/hash/página/texto y auditoría permanecen privados en `offers-source-audit.json`.

La prueba UI creó SOL-000002 V1 desde el informe guardado original EV-2324 V1, con los dos repuestos y cantidades literales. El informe y la SOL-000001 de QA permanecen intactos. Se registró Ferreyros como referencia pública por consultar, con contacto público del área de repuestos y precio ausente. Fuente: [página oficial de repuestos hidráulicos](https://www.ferreyros.com.pe/repuestos/repuestos/repuestos-hidraulicos/), consultada el 22-10-2026; también figuraba en el directorio previo del proyecto. Esta referencia no proviene de la lista de repuestos del informe y no es oferta recibida. No se importaron precios ni contactos ficticios de la demo.

## Textos e imágenes de entrada

[entrada-proveedores/LEEME.md](../entrada-proveedores/LEEME.md) explica la carpeta preparada OT-2321 con Textos, Imagenes y Documentos. Incluye plantilla vacía para pegar respuestas; `harness/prepare-supplier-inbox.ps1 -OT 2321` crea sólo lo que falta y permite otras OT. Se comprobó que repetir el comando conserva el hash del archivo existente. Material excluido de Git/Docker; sólo guía/comando versionados. La carpeta no ejecuta importación, OCR ni carga automática en BD. El adjunto gestionado por la app sigue pendiente; hoy se declara archivo/página en la referencia de la oferta. Respaldar la carpeta además de PostgreSQL y `.local/data`.

## Evidencia de validación

- Rojo antes de implementar: cuatro contratos de proveedores/ofertas fallaron por rutas ausentes, registrado en `offers-red.txt`. Verde definitivo: **89 pruebas aprobadas / cero fallos**, hpi_test recreada desde cero; evidencia `offers-green.txt`. No se usó la base de trabajo para las pruebas automáticas.
- Pruebas de negocio: duplicado normalizado, RUC/web inválidos, CAS/idempotencia, proveedor inactivo, filas con códigos repetidos, varios proveedores, cero/null/coma exacta, moneda/precio/fuente/fecha/cantidad inválidos, fila ajena, requerimiento obsoleto, snapshot protegido e historial inmutable. Un error inducido al archivar revierte creación/edición y permite reintentar.
- Backend y ambas entradas frontend compilados; Docker local actualizado. Comprobación UI: alta de proveedor anidada y Escape de la ventana superior, alta real de referencia pública, bloqueo de Cotizado sin datos, guardado Por consultar sin precio, separación por ítem, historia V1 con hora Perú, edición cancelada, búsqueda del directorio y persistencia tras recarga.
- Vista de 1280 × 900 y móvil 391 × 844 comprobadas. Ventana y campos de fechas caben sin desbordamiento global; columnas cortas y navegación lateral plegable. Capturas privadas `offers-{mobile,mobile-editor,desktop}.png`; viewport temporal retirado al cerrar la prueba.
- Respaldo previo `hpi-20261022-161337.dump` y final `hpi-20261022-162150.dump`, restaurados en hpi_restore_check. Las 21 huellas de tablas coinciden original/restauración. Las quince tablas previas de maestros/informes/archivos/R58/RAG conservan sus huellas y SOL-000001/sus versiones siguen idénticas al respaldo anterior. SOL-000002 y directorio/oferta son adiciones esperadas. Evidencias privadas `offers-conservacion.json` y `offers-final-backup.json`.

## Límites y siguiente incremento

Implementación local disponible; no se enviaron solicitudes ni recibieron cotizaciones comerciales mediante este módulo. El origen de la respuesta se declara y aún no hay adjuntos verificados, comparación de costo completo, homologación/equivalencias, seguimiento de comunicaciones ni roles empresariales. No se conectó ERP ni se activó Gemini, entrenamiento o cloud. Próximo incremento: adjuntos con vínculo por oferta y comparación/revisión explícita, conservando las fuentes y sin decidir compatibilidad por similitud de texto.
