# Hito 12 Vista 2D y cuerpo intermedio

22-10-2026, America/Lima. Se retoma el resumen por pedido de Bryan y se completan R80/R81/R82: cotas en fila, esquema ampliable, separación de Cotizaciones y tabla opcional de cuerpo intermedio desde la plantilla de Darwin.

## Resultado local

- Control dimensional agrupa A1–A4 en una fila; muestra nombre/símbolo, valor literal y unidad independiente. Conserva cero, guiones, referencias adicionales y B/B1 separadas.
- Los cuatro recortes originales mantienen sus proporciones. Selección por lectura/rótulo, zoom 100–300 %, Ajustar y ventana ampliada con Escape/foco. Mismo diccionario en el visor compacto. No se añaden posiciones supuestas para rótulos ausentes ni cambia la geometría 3D.
- Añadir cuerpo intermedio crea una tabla opcional, sin exigirla en otros cilindros. Se admiten varios cuerpos independientes; quitar uno con lecturas requiere confirmación y Cancelar conserva los datos. Cada cuerpo inicia una hoja propia en preview/PDF y tiene tabla editable en Word.
- Cotizaciones sale de la barra lateral y del montaje de pantallas; el formulario deja de llamar al asignador de número. Se conservan registros, versiones y servicios existentes para futura separación. No se construye otra plataforma ni se borra el listado técnico de repuestos del informe.
- Textos de captura más breves; sin BD local/ERP pendiente en el selector ni preset en el botón. La nueva fuente aclara A1–A4 como Ø de vástago. Conservar las versiones históricas y su texto literal.

## Fuente del cuerpo intermedio

`E:\Descargas\PLANTILLA.docx`, SHA-256 `74733383c847eea650a7103b1258f36525d53c5f066bc28dd92ae97cdba515ea`. Se extrajo su tabla 14 y se cotejó el dibujo original `word/media/image6.jpeg`, 573 × 207. Fuente y extracción privadas en `.local/reference/plantilla-darwin`. No se incorpora documentación privada ni imágenes a Git.

A: Ø exterior cromado; B: Ø interior bruñido; C: longitud cromada; D: longitud bruñida; E: longitud total. Campos sin letra conservan nombre propio: pestaña de apoyo del sello principal, Ø de sellado para tapa, flexión, diámetro de sellado, espesor de cromo y dureza. No se infieren unidades, tolerancias o criterios de conformidad.

`harness/prepare-intermediate-template.py` verifica la huella de la plantilla antes de extraer el dibujo al volumen privado y registra su procedencia/hash. Repetir con la misma fuente conserva bytes; una fuente distinta o un esquema previo diferente exige revisión. El nuevo recurso JPEG se sirve por la lista permitida con tipo `image/jpeg`.

## Validación

SDD previo y rojo de tres contratos: nombre de vástago, diccionario del cuerpo y hojas independientes ausentes. Prueba visual detectó además el primer cuerpo rotulado como continuación; regresión automática roja 12/13 antes de corregir el contador por sección. No se presenta un fallo de infraestructura como rojo de negocio.

Compilación TypeScript API y ambas entradas frontend en Docker. Suite final desde test-db efímero/hpi_test: **104 aprobadas, 0 fallos**. Incluye persistencia/lectura de dos cuerpos sin modificar el origen ni asignar cotización y entrega exacta del JPEG. Veinte negativos SQL quedan en los logs de test-db; cero ERROR/FATAL/PANIC en el recorte operativo db/API/worker de la validación. La prueba aislada no usa el volumen pgdata.

Navegador real, copia QA EV-2325/OT 2321:

- Cuatro piezas con imagen cargada; A1–A4 comparten coordenada vertical. Escritorio 1280 px, preview visible/oculto y móvil 391 px sin desbordamiento global. Override de viewport retirado.
- Edición temporal A1 = 0 reflejada en preview y restaurada. Clic en A3, zoom 150 %, ventana ampliada, Escape/foco y visor compacto 2D con A2 seleccionada.
- Dos cuerpos opcionales con A = 0 y A = 101.60 independientes; unidad sin valor µm conservada. Valores numéricos añadidos sólo para QA, no mediciones reales. Cancelar eliminación no pierde la lectura. Tras comprobar exportaciones se retiran ambas tablas temporales y todas las lecturas/unidades de las cuatro piezas coinciden con la captura previa.
- Se abrió una pestaña nueva con el paquete final porque la recarga automatizada conservaba el paquete anterior. Sólo la pestaña final se deja como resultado.

Word y PDF descargados desde el lector como **sin-guardar**, sin archivar ni persistir las pruebas: **12 páginas** en ambos, **23 fotografías** de la copia QA y dos esquemas adicionales. Word: ZIP/XML válidos, 13 tablas nativas, sin protección de edición; cabecera/pie en las 12 hojas y cero palabras fuera de página. Render con la herramienta de documentos y LibreOffice en contenedor sin red; mosaico completo y hojas nuevas revisados visualmente. Una celda del primer cuerpo se cambió en una copia QA y el render confirmó el texto nuevo; segundo cuerpo y DOCX descargado original intactos. No equivale a una prueba en Microsoft Word de escritorio ni a identidad geométrica completa Word/PDF heredada.

Evidencias privadas: `.local/validation/intermedio-{red,green-domain,pagination-red}.txt`, `dimension2d-final-{build,suite}.txt`, capturas `dimension2d-*`/`intermedio-desktop.png`, comprobaciones y renders en `dimension2d-word/`, `dimension2d-ui-conservacion.json` y `dimension2d-db-conservacion.json`.

## Conservación y límites

Respaldo previo `hpi-20261022-232439.dump` y final `hpi-20261022-233704.dump`, restaurados con verificación. Las **21 huellas** de maestros/informes/versiones/archivos/aprendizaje/RAG/comercial permanecen iguales. Además, las filas completas de `quotation_numbers` coinciden con el respaldo previo. Informes originales sin guardar/finalizar ni nuevas mediciones QA en PostgreSQL. Fuente Word, PNG/JPEG, respaldos, archivos de prueba y credenciales privados fuera de Git/Docker.

No hay CAD calibrado del cuerpo intermedio, cambios del ERP ni traslado comercial. El 3D conserva sólo las cuatro geometrías disponibles. Las nuevas tablas editables se incluyen en Word; la composición histórica de las otras medidas de Word mantiene el alcance y límites del hito 03. Siguiente paso: revisión funcional de Bryan en http://127.0.0.1:5183/.
