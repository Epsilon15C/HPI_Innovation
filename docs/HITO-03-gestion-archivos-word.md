# Hito 03 · Gestión de datos y archivos de informes

Pedido de Bryan del 21-10-2026, America/Lima. La aplicación local permite mantener clientes y equipos, personalizar sus datos y distinguir los Word/PDF guardados. Continúa en `codex/flujo-informes-local`, dentro del PR #2. Contrato: [R55–R57](../specs/004-gestion-archivos-word.md).

## Gestión

- **Clientes:** código CLI, nombre requerido, RUC opcional de once dígitos, dirección, contactos con nombre/correo/teléfono, notas y hasta veinte campos adicionales. Validar formato no comprueba registro tributario.
- **Equipos:** código EQ, máquina o componente, nombre, cliente opcional, marca/modelo/serie/parte/aplicación/identificación del cliente, notas y campos adicionales. Precarga desde una OT elegida con procedencia visible. Compartir modelo no fusiona equipos ni acredita identidad física.
- **OT:** búsqueda y edición de nombre, cliente, cabecera y varios boletines. Código literal conservado. Las correcciones manuales, incluso vacíos explícitos, sobreviven a la recarga de semilla.
- **Diccionarios:** categorías, búsqueda, alta y edición con procedencia conservada. Corregir un valor no reescribe las fuentes ni informes anteriores.

Las ventanas conservan datos ante error/conflicto y usan revisión esperada para evitar sobrescritura. Escape cierra sólo la ventana superior. Equipo en la ficha rellena sólo máquina/componente; no cambia fotografías, observaciones, fecha o cotización. Otro / Sin especificar y alta contextual permanecen disponibles. No existe maestro de usuarios/permisos en este alcance.

Comprobación real: cliente San Martin con un campo adicional «OT de referencia: 2321» y equipo EQ-000001 a partir de la cabecera de OT 2321. No se inventaron RUC, teléfono o correo. EV-2328 se guardó explícitamente como V0004 para comprobar selección de equipo; mantiene COT-000005. EV-2324/2325/2326/2327 conservan contenido, hash, versión y estado del respaldo previo; EV-2326 sigue Finalizado.

## Identidad y recuperación

| Identificador | Significado |
| --- | --- |
| CLI / EQ | Cliente y equipo locales; no códigos ERP |
| INF | Informe guardado, estable aunque tenga nuevas versiones |
| EV / OT / COT | Evaluación, orden y cotización; conservan identidades previas |
| V0001 | Versión guardada; distinta de la revisión técnica R01 |
| ARC | Archivo concreto, inmutable, asociado a formato y versión |

Corrección posterior de Bryan: nombre sencillo como los DOCX anteriores, `Informe_OT-2321_EV-2324_V1.docx`. INF/ARC quedan en la app; otros bytes de la misma versión llevan ` (2)` y siguientes. Los archivos antiguos se descargan con ese nombre mediante un alias basado en su versión, sin reescribir registros ni bytes. Esta decisión sustituye el nombre largo inicial. El Word conserva INF/V/OT/EV también en sus propiedades; el cuerpo de la plantilla no recibe códigos administrativos adicionales.

Descargar desde una versión guardada registra bytes, SHA-256, tamaño, fecha y código ARC en PostgreSQL. **Archivos** permite recuperar esos bytes sin regenerar el documento, incluso tras editar el informe. Los mismos bytes/versión/formato reutilizan el archivo; bytes diferentes tienen otro ARC. La base rechaza modificación/eliminación del archivo y versiones obsoletas. Límite inicial: 30 MiB; el servidor comprueba tamaño/base64/firma de formato. La comprobación completa ZIP/XML y composición se realiza en QA, no en cada carga.

Un borrador con cambios pendientes se descarga como `Informe_OT-2321_EV-2324_sin-guardar.docx`, sin hash ni códigos adicionales. La prueba confirmó V0003 después de descargar y V0004 únicamente después de Guardar informe. No se fuerza guardado ni cierre. Finalizado permite descargar sin reabrir. El almacenamiento conserva Word y PDF; la pantalla no sustituye una política de respaldo externo.

## Word verificado

| Caso | Resultado observado |
| --- | --- |
| Informe real EV-2324 / INF-000001 V0001 | Descarga desde UI; nueve páginas, trece fotografías, texto y diez tablas nativas, sin protección de edición |
| Caso visual EV-2326 / INF-000003 V0007 | Trece páginas; veinticuatro fotos de diferentes proporciones, ocho por hoja en tres hojas; Finalizado conservado |
| Copia de QA del informe real | Cambiar un párrafo y una celda, guardar/reabrir con LibreOffice y renderizar: ambos cambios presentes, nueve páginas y trece fotos conservadas |
| Recuperación ARC-000001 | SHA-256 idéntico a la primera descarga; original sin modificación |
| PDF desde UI | ARC-000003, nombre con INF/OT/EV/V/ARC y descarga archivada |

Se comprobaron CRC ZIP, todos los XML/relaciones, referencias a imágenes, propiedades y ausencia de protección. `render_docx.py` produjo PNG de todas las páginas; se revisaron composición, saltos, proporción, cabecera/pie y legibilidad. La inspección automatizada de los tres PDF renderizados encontró cabecera/pie en todas las páginas y cero palabras fuera de página. LibreOffice puede reorganizar estructuras internas de tablas al volver a guardar: conservó los datos y su composición visible.

No hubo sesión conectada de Microsoft Word de escritorio. Esta es una prueba de OOXML y edición/reapertura con LibreOffice; no acredita comportamiento idéntico en todas las versiones de Word. Los datos dimensionales son tabla nativa editable; el cotejo de esquemas/geometría dimensional Word con el original sigue pendiente del hito 02. Las secciones sin datos permanecen vacías; no se completaron conclusiones ni diagnósticos durante QA. La copia de 24 fotos es sólo una prueba de distribución, no un informe técnico de esa pieza.

## Evidencia y operación

- TDD: los dos contratos nuevos fallaron primero por ausencia de códigos/gestión. Después, **67 pruebas aprobadas y cero fallidas** en PostgreSQL aislado `hpi_test`; backend y ambas entradas frontend compilados.
- UI: búsqueda/alta/edición de cliente/equipo, persistencia, campos adicionales, ventanas anidadas, cancelación de OT/diccionario, selector de equipo, Word/PDF y descarga SIN-GUARDAR. Documento sin desbordamiento a 1280 y 391 px; tabla estrecha con desplazamiento interno.
- Respaldo antes de migrar, restaurado de forma independiente. Respaldo final extendido a huellas de maestros, versiones y archivos incluyendo sus bytes. Sólo `hpi_restore_check` se recrea para esa comprobación; `hpi_test` es la base desechable de pruebas.
- Fuentes, capturas, descargas y evidencia permanecen privadas en `.local/`; la copia final del Word real está en `entregables/validacion-word-2026-10-21/`, también excluido de Git y de Docker. El PR contiene código, contratos y este detalle.

Evidencia privada: `gestion-archivos-red.txt`, `gestion-archivos-green.txt`, `gestion-build.txt`, `gestion-web-final.txt`, `nombres-simples-red.txt`, `nombres-simples-green.txt`, `nombres-build.txt`, `gestion-preserved.json`, `gestion-final-backup.txt`, `gestion-equipos.jpg`, `gestion-equipo-mobile.jpg`, `archivos-con-codigo.jpg` y `word-gestion/{real-check,mixto-check,edicion-check,recovery-check}.json`, dentro de `.local/validation/`.

Arranque habitual: `./harness/start-local.ps1`, abrir `http://127.0.0.1:5183/`. Navegar a **Gestión de datos**, o a **Informes guardados → Archivos**. Gemini permanece desactivado; no hay conexión ERP, RAG activo, aprobación técnica ni publicación de documentos de clientes.
