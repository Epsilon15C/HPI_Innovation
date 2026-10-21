# Hito 02 · Integración de main, OT, clientes y Word

Fecha: 21-10-2026, America/Lima (UTC−05:00).

## Alcance

Se adapta `main` en `cc9cc05` sobre el hito local `37b8a19`, con checkpoint documental `b31cd54`. La integración se prepara en `codex/integracion-main-ot-clientes` y se incorpora a nuestra rama de informes después de compilar y validar. Se mantiene la referencia local de respaldo `respaldo/hito01-antes-main-2026-10-21`.

Se conservan las cuatro secciones, el preview/PDF, las fotos proporcionales con giro, el selector OT, el guardado PostgreSQL y Finalizado/Volver a editar. No se activa el quinto paso de emisión de main. R19 sigue pendiente para aprobación técnica/emisión.

## Resolución del merge

Los trece conflictos del análisis se resuelven conservando el editor local y adaptando las incorporaciones útiles de main. Se unen dependencias: PizZip para Word y pdf-lib para PDF. Se mantienen ambos builds. La gestión Python de Word retirada en main también queda retirada; la generación se realiza en el navegador.

Se integran la lista paginada, clonación como cilindro nuevo sin evidencias anteriores, ventana de alta, aviso al salir con cambios pendientes y presentación de marca sin banners de demo. Las ventanas se adaptan con foco/teclado y fechas de Perú. Guardar y continuar espera persistencia local confirmada; navegar entre secciones no abre confirmaciones. Los avances conservados en navegador se distinguen del guardado en base.

La barra conserva Resumen, Evaluaciones, Informes guardados e Historial, y añade Clientes y OT. El historial incorpora una consulta flotante de versiones PostgreSQL, separada de la revisión técnica heredada.

## OT, boletines y cliente complementario

Según la confirmación compartida por Bryan, el ERP sólo aporta el nombre del cliente. Este desarrollo no comprueba una conexión ERP ni modifica sus datos.

- Cliente: razón social/nombre requerido; RUC y dirección opcionales. El RUC se valida por formato de once dígitos, sin consulta SUNAT.
- Contactos: varios por cliente, con nombre y correo/teléfono opcionales. Validación de correo; sin atribuir al cliente el teléfono de HPI ni inventar contactos.
- Cliente y OT se crean/editan en PostgreSQL con revisión esperada. El RUC informado es único; los nombres similares no se fusionan automáticamente.
- OT: código literal, nombre, vínculo opcional al cliente y boletines múltiples. Cada boletín conserva número, fecha, componente, planner, DNI opcional, grupo, trabajo principal, descripción y reproceso. Planner y contacto del cliente son conceptos distintos.
- El informe conserva una copia de sus datos y contacto elegidos. Editar el maestro no sustituye el contenido de informes ya guardados.
- Cotización: se amplía la reserva correlativa existente con OT, cliente y contacto. Reabrir o repetir la reserva mantiene número y snapshot del contacto para el mismo vínculo. No es todavía una cotización comercial con precios, impuestos, partidas y emisión.

La imagen del boletín se conserva de forma privada en `.local/references/boletin-9276-ot-002288.png`, SHA-256 `5f97269fb780982449b19c17e5d5fccd2375c35c18490537fa83d568e7ae2e77`. Se registró mediante la app la OT 002288, boletín 9276 y fecha 08/09/2026 con el nombre del cliente de la fuente. RUC, correo y teléfono permanecen vacíos; no se dedujeron. El DNI opcional no se transcribió. Su imagen no se mezcla con fotografías de inspección de componentes.

EV-2327 se creó como borrador vinculado a esa OT, con COT-000004. Los campos técnicos que no aporta el boletín quedan por completar; no representa una evaluación mecánica terminada.

## Word

Descargar Word está disponible en el lector, también en informes finalizados, sin abrir edición ni cambiar su versión. Se reutilizan la plantilla oficial y PizZip de main. El cuerpo se adapta al plan de páginas del editor, con tablas y textos editables; conserva cabecera/pie y las tablas de identificación de la plantilla.

Se sustituye el recorte de seis fotos del generador entrante por todas las fotos ordenadas en grupos de ocho. Los giros del informe se aplican a la copia de imagen dentro del Word; la evidencia guardada no se reescribe. Se incluyen piezas adicionales, textos completos, repuestos y lecturas/unidades en tablas. Se retiran del paquete las fotografías sobrantes de la plantilla que no utiliza ningún documento/cabecera/pie.

Word tiene maquetación editable y puede redistribuir páginas al abrirse en otros procesadores o cambiar fuentes. El PDF y el preview siguen compartiendo el motor anterior; no se sustituyen por una conversión de Word. La reproducción final de los esquemas y geometría dimensional original en Word requiere un cotejo adicional; el exportador actual incluye sus valores y referencias en una tabla editable.

## Validación

- Fallo previo de la regresión nueva sobre API anterior: 404 en fichas de cliente. Evidencia privada `clientes-ot-red.txt`.
- Suite actual: **64 pruebas aprobadas, 0 fallidas**, usando sólo `hpi_test`. Incluye dos contactos, RUC/correo inválidos, fecha inválida, conflicto de revisión, boletín con ceros, recarga de semilla sin pérdida, vínculo y snapshot de cotización, historial y clonación sin evidencias heredadas.
- Backend y las dos entradas frontend compilan en Docker. `hpi_local` se conserva con migraciones aditivas.
- UI: alta del cliente mínimo y OT/boletín desde fuente; fecha elegida con calendario; nuevo borrador con selección OT, cotización, aviso al salir, Cancelar sin pérdida y Guardar y continuar; historial PostgreSQL consultado.
- Descarga Word por la app en EV-2326 cerrado: 24 fotos, tres hojas de ocho, 13 páginas; abierto y renderizado con LibreOffice mediante el renderizador de documentos, en contenedor sin red. Cabeceras/pies y enlaces de imágenes comprobados. Evidencia en `.local/validation/word-merge/`.
- También se descarga y renderiza el informe real EV-2324, con 13 fotos, mediciones y repuestos, sin editarlo. La conclusión sigue vacía en la fuente de trabajo; no se rellena para aparentar cierre.

El historial y cierre técnicos heredados siguen separados del bloqueo de edición. Los datos de trabajo, Word/PDF descargados, fuentes, imagen y evidencia de pruebas quedan fuera de Git.

## JSON enviados por Darwin

La revisión delegada encontró `E:/Descargas/docs.zip`. Se preserva copia y hashes en `.local/imports/darwin-2026-10-21/`. Los seis JSON tienen sintaxis válida y contienen 372 registros de catálogo, sin IDs duplicados ni referencias huérfanas en la matriz.

El ejemplo combina códigos con significados incompatibles; faltan fuentes/páginas/hashes por registro y los esquemas permiten valores inválidos. No se importan automáticamente como diagnósticos ni se activa Gemini. El [informe de validación](VALIDACION-JSON-DARWIN-2026-10-21.md) detalla las correcciones y distingue coincidencias literales de aprobación semántica.

## Límites

ERP externo, jerarquía formal de tareas, cotización comercial completa, aprobación técnica por roles y evaluación RAG/modelos siguen pendientes. El boletín permite conservar trabajos vinculados a una OT; no implementa por sí solo el motor de tareas. Código y documentación se publican en la rama solicitada; datos y respaldos privados requieren conservación independiente.

Contratos: [SDD de este frente](../specs/002-ot-clientes-word.md) y [hito anterior](HITO-01-flujo-informes-local.md).

## Ajuste posterior: navegación y altas desde el campo

Pedido del 21-10-2026: un único botón de hamburguesa abre/cierra la barra izquierda. Sustituye los dos controles anteriores, conserva el informe y muestra su estado accesible. El preview sigue con su propio control.

Los selectores de OT, cliente, contacto y los siete campos del diccionario ofrecen alta en ventana flotante y Otro / Sin especificar. También se pueden añadir tipos de cilindro y piezas desde la edición. Un tipo personalizado no aplica el preset hidráulico por defecto. Las altas de entidades usan la API local existente; contactos sin cliente y valores libres pueden conservarse sólo en el informe. Las fichas de maestros incluyen las mismas ventanas. Los campos ausentes no se convierten en registros ficticios ni completan obligatorios.

Contrato, cancelación, persistencia y límites en [R53–R54](../specs/003-altas-contextuales.md), sincronizados con PLAN y la skill local de UX. Cancelar devuelve el foco con el catálogo cerrado; se corrigió la reapertura que podía superponer opciones sobre el siguiente campo.

Validación de este ajuste: ausencia inicial registrada en `selectores-hamburguesa-red.json`; 64 pruebas existentes aprobadas/0 fallidas en `selectores-integration.txt`, usando sólo hpi_test; ambas entradas frontend compiladas en Docker. En navegador se verificaron siete altas/cancelaciones de catálogo sin cambio de valores, cliente mínimo y contacto desde la cabecera real, guardado/recarga, correo inválido, OT duplicada, uso manual y Sin especificar. Se verificaron cuatro alternancias del mismo botón en escritorio y otras cuatro en móvil, sin desbordamiento; ventanas de contacto/piezas en viewport de 391 px. Evidencias privadas en `selectores-hamburguesa-green.json`, `alta-cliente-final.jpg` y `alta-contacto-movil.jpg`. No se repitió exportación Word/PDF en este ajuste de captura.
