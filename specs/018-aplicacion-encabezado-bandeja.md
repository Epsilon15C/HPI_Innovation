# R95–R97 · Aplicación, encabezado editable y fotos

Pedido de Bryan, 23-10-2026, America/Lima. Contrato previo al código.

## R95 · Catálogos sin recorte

La lista de Aplicación sí se monta, pero queda recortada por overflow:hidden de la sección. Los catálogos deben desplegarse sobre los contenedores, ajustarse al ancho/alto de la ventana y abrir arriba si falta espacio debajo. Conservar filtro, selección, OTRO/manual y alta explícita. Clic fuera/Escape cierran la lista; Escape no cierra un diálogo padre. No cambiar valores por abrir/cerrar ni escribir maestros sin acción explícita.

## R96 · Código y fecha del encabezado

Fuente comprobada: PDF original SHA256 04522dececd2d4eb7202c3e3a71261627b14f6af1679a6a615e560da508fd7a8 y plantilla Word oficial. Ambos contienen HPI-OP-F004, 04/07/2024 y revisión 01 como metadatos del formato.

Decisión explícita de Bryan: Fecha del formato separada de Fecha del informe. La fecha del formato opcional conserva 04/07/2024 cuando no está registrada y se edita por calendario en Datos generales; aparece en todas las hojas. Fecha del informe conserva el campo fecha existente y su calendario/default actual de Perú para nuevos informes. Código del formato editable en Datos generales, independiente de INF/documentCode, EV y OT. Ausencia del campo conserva HPI-OP-F004; valor explícitamente vacío no se reemplaza. La revisión 01 del formato no cambia ni representa la revisión técnica o aprobación.

Los cambios se reflejan en preview/PDF y encabezados nativos del Word. Incluir código y fecha del formato en el contenido versionado y en las huellas de composición; conservar archivos/versiones anteriores. No reescribir base histórica al cargar ni migrar registros. El formato JSON azul anterior es independiente del contenido Evaluation guardado; no cambiarlo por este campo opcional.

## R97 · Ocultar bandeja masiva

No montar la bandeja de fotografías de la orden/WhatsApp ni su zona de carga masiva por ahora. Mantener las fotos ya almacenadas y la carga local/rotación por componente y de llegada. No eliminar galería ni archivos existentes.

## Aceptación y evidencia

- [x] Regresiones de posición y encabezado en rojo/verde; aislamiento y conservación literal.
- [x] Aplicación visible, OTRO/manual y selección por teclado en navegador; listas sin recorte en escritorio/móvil.
- [x] Código/fecha editables actualizan portada, otra hoja y PDF/Word; revisión del formato conservada; sin guardar originales.
- [x] Sin bandeja masiva y con carga por componente disponible; suite aislada, compilación y huellas SQL intactas.


## Resultado comprobado · 23-10-2026 15:20 America/Lima

- Dos regresiones iniciales rojas; una regresión adicional roja para separar fecha del formato tras la aclaración de Bryan. Veinte pruebas focales verdes; API y ambas entradas web compiladas; suite test-db efímera: 119 aprobadas/0 fallos.
- Navegador con EV-2325/OT 2321: catálogo portal/fixed, selección existente, OTRO/captura manual, teclado y Escape. En 391 px lista dentro del viewport y sin desbordamiento global; viewport restablecido. Aplicación original LEVANTE DE HOJA restaurada. La pestaña QA se recargó para comprobar el paquete index-S2arYgi0.js activo.
- Código HPI-OP-F010/fecha del formato 23/10/2026 temporales en las nueve hojas; fecha del informe 19/10/2026 independiente. Campos y encabezado original HPI-OP-F004/04/07/2024 restaurados por UI; preview nuevamente 100 %. No se guardaron ni finalizaron originales.
- Word/PDF descargados sin guardar: nueve páginas y 23 fotos. Encabezado nativo Word con código/fecha nuevos y revisión 01 en todas las hojas, sin protección y cero palabras fuera de página en render LibreOffice sin red. Portada PDF inspeccionada; las dos fechas siguen separadas. No probado en Microsoft Word de escritorio.
- Bandeja y carga masiva ausentes; input de carga de fotos del componente presente. Fotos y galerías conservadas. Veintidós huellas SQL iguales, consola sin errores y cero ERROR/FATAL/PANIC en la ventana operativa revisada.
- Evidencias privadas: `.local/validation/encabezado-*`, `aplicacion-*` y `encabezado-export/`. Fuera de Git y del contexto Docker.
