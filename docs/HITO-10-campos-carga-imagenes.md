# Hito 10 · Otro, Administración y carga de fotografías

22-10-2026, America/Lima. [SDD R74–R77](../specs/010-campos-manuales-administracion.md). Rama `codex/flujo-informes-local`.

## Cambios

**Otro** aparece antes de las listas de diccionario y muestra una casilla con foco. Conserva el valor previo hasta editarlo; guarda el texto literal, sin alta automática. Permite volver al catálogo. Tipo de cilindro tiene la misma salida manual; un tipo desconocido no habilita presets.

El nombre visible es **Administración**. Peticiones con tiempo máximo, mensajes en español y reintento explícito; una consulta correcta retira el error de conexión. Errores de una acción conservan su significado. Polling sin solaparse con su siguiente ciclo; no repetir escrituras. Corpus, índice y clave se conservan.

Carga de fotos: lectura cancelada, decodificación y errores de canvas/compresión rechazan la operación y liberan recursos. Tiempo máximo de 20 segundos por archivo. Progreso/error en el formulario sin alerta nativa bloqueante. Lotes directos secuenciales, selector disponible para reintentar. Mantiene máximo de 900 px, JPEG 0,75, orientación y fuente intacta.

Preview: copiar sólo campos usados; omitir galería sin asignar, mapas heredados y exportaciones. Composición/huella de la referencia original reutilizadas mientras no cambie. Snapshots separados del borrador, misma paginación y edición continua.

## Selectores revisados

| Captura | Entrada |
|---|---|
| Ambas marcas, ambos modelos, ambas descripciones y aplicación del informe | Otro con casilla; búsqueda y alta explícita de catálogo. |
| Marca/modelo de Gestión de equipos | Mismo componente. Nombre, serie, parte, aplicación e identificación ya son texto libre. |
| Tipo de cilindro | Otro con casilla; tipos históricos conservados y preset desconocido bloqueado. |
| Cliente/contacto, máquina/componente registrados | Alta contextual y Sin especificar; nombres/datos de cabecera siguen editables sin ficha. |
| OT/proveedor/requerimiento | Alta y selección de registros reales por identidad; no inventar códigos o maestros llamados Otro. |
| Piezas, repuestos, dimensiones y textos | Pieza manual/Sin especificar, filas y lecturas adicionales, texto libre. |
| Estados, tipo de registro, original/alternativo, filtros, asignación, zoom, páginas y visor | Opciones contractuales o referencias; no son diccionarios de texto libre. |

El asistente heredado `ComponentAutomationAssistant` no se monta en la aplicación vigente.

## Validación

- Rojo previo de R75, recorrido indebido de R76 y promesa pendiente por excepción de compresión R77: `manual-admin-red.txt`, `preview-bounded-red.txt`, `image-upload-red.txt`, privados.
- Suite sobre `hpi_test` recreada: **98 aprobadas / cero fallos**; `image-upload-final-green.txt`. Incluye timeout/aborto, formato/proporción, snapshots, paginación y recuperación de red sin duplicar escrituras. Backend y ambas entradas frontend compilados: `image-upload-build.txt`.
- UI: siete campos con Otro/casilla y regreso al catálogo, tipo manual sin preset y preview actualizado con texto temporal restaurado sin guardar. Administración autenticada actualiza 51 fuentes/1.891 vectores sin aviso persistente.
- Pantalla de 391 × 844, 376 px útiles con scrollbar: Otro visible y casilla sin desbordamiento global. Preview se oculta para editar. Override retirado. Captura válida `manual-fields-mobile-valid.png`; `manual-fields-mobile.png` anterior no acredita tamaño móvil.
- EV-2325 de QA: 13 JPG reales por bandeja y por componente. Imagen dañada produce error en línea, libera selector y permite reintento válido. Camisa con 14 fotos mantiene 8+6; añadir 13 permite 27 y más páginas. Prueba sin guardar/finalizar; se retiran únicamente sus fotos añadidas.
- Respaldo previo `hpi-20261022-190555.dump`, restaurado con 21 huellas iguales. Durante la sesión se añadió EV-0004 V1/OT 2045 y sus muestras/eventos R58: cambian cuatro tablas; otras 17 conservan huellas. **16 versiones previas** mantienen SHA-256. No revertir la ficha nueva ni afirmar BD totalmente inalterada. Evidencia `manual-admin-{conservacion,versiones-conservadas}.json`.
- Respaldo final `hpi-20261022-193144.dump` restaurado: 21 huellas originales/restauradas coinciden, incluyendo la ficha nueva. Evidencia `image-upload-final-backup.json` privada.

## Muestras y límite del diagnóstico

`entrada-proveedores/OT-2321/Imagenes` contiene 13 JPG reales, índice JSON con fuente/página/SHA-256 y LEEME. Bytes cotejados con originales; página 3 agrupa vástago y tapa sin clasificación individual supuesta. Son fotografías para probar el informe, no ofertas comerciales. Datos/capturas fuera de Git y Docker.

Bryan precisó bloqueo al cargar desde esa carpeta. El lote terminó en navegador. Se reprodujo por prueba aislada la carga pendiente ante fallo de canvas y se corrigió; no se confirmó que fuera la causa exacta del bloqueo informado. La automatización del selector tampoco acredita el funcionamiento del diálogo nativo de Windows.
