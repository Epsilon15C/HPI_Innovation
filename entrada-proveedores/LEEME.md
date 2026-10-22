# Entrada de textos y fotos de proveedores

Copia aquí el material que quieras incorporar por OT. Esta carpeta es local y privada: sus contenidos están excluidos de Git y de las imágenes Docker. La guía sí está versionada.

Para OT 2321 ya están preparadas estas carpetas:

- `OT-2321/Textos/PEGAR-RESPUESTA.txt`: abre el archivo y pega el texto completo de la respuesta. Puedes duplicarlo para cada proveedor o ítem.
- `OT-2321/Imagenes/`: copia fotos o capturas originales, sin cambiar sus dimensiones.
- `OT-2321/Documentos/`: copia cotizaciones u otros documentos de respaldo, si los tienes.

Para probar la carga de fotos del informe, `OT-2321/Imagenes` incluye ahora **13 JPG reales** extraídos del informe OT 2321. Selecciona los JPG en la app; el índice JSON y LEEME conservan su procedencia y no se suben como fotografía. Son muestras del informe, no respuestas de proveedores. La página de vástago/tapa se conserva agrupada sin atribuir daños o piezas individuales por suposición. Archivos privados excluidos de Git/Docker.

Identifica cada respuesta con proveedor, OT, número de parte y fecha cuando consten. Ejemplo de nombre de archivo: `Proveedor_NP-319-8557_2026-10-22_01.jpg`. Si un documento incluye varios ítems, conserva el original e indica sus páginas en el texto. No completes nombres, precios, contactos o fechas por suposición.

En la app entra a **Cotizaciones → Ofertas por ítem**, elige el requerimiento y la fila. Registra sus datos y usa **Fuente de la respuesta / cotización** para indicar el archivo y la página. Copiar archivos a esta carpeta no ejecuta OCR, no los carga en PostgreSQL ni adjunta documentos automáticamente. El registro actual conserva datos y una referencia declarada; el adjunto gestionado desde la app queda pendiente.

Para preparar otra OT, ejecuta desde la raíz del clon:

```powershell
./harness/prepare-supplier-inbox.ps1 -OT 2288
```

El comando crea las carpetas y la plantilla sólo si faltan. No reemplaza textos existentes. Respalda esta carpeta junto con `.local/data/`; el respaldo PostgreSQL no incluye estos archivos locales.
