# 003 · Flujo multimodal y tabla estándar de cotizaciones

Pedido vigente de Bryan, 25-10-2026 America/Lima: terminar el flujo para procesar solicitudes de voz/audio, texto, fotos y documentos; contratos claros para clasificación IA/OCR; tabla estandarizada y modelo adecuado para cientos de ítems. Este objetivo permanece completo hasta comprobar todos sus recorridos; una maqueta, un adaptador desactivado o una prueba de un solo texto no lo cierra.

## Requisitos y aceptación

- R21 Entrada autenticada de texto, PDF nativo/escaneado, fotos PNG/JPEG/WebP, audio/nota de voz WAV/MP3/OGG/Opus/WebM/M4A, video con audio y tablas CSV/TSV/XLSX. Validar contenido/tamaño, conservar bytes, nombre, SHA-256, autor, fecha y espacio. Múltiples archivos como fuentes independientes, sin ejecutar contenido ni enviar a terceros.
- R22 Cola PostgreSQL durable con estados, progreso, intentos, lease/heartbeat, errores claros, cancelación y reintento. Conservar ejecuciones anteriores y evitar duplicar filas o aceptar resultados de un worker vencido. Reinicio retoma lo pendiente, sin Redis ni segundo PostgreSQL.
- R23 PDF nativo por páginas; OCR real con idioma y cajas/confianza de imagen/PDF sin texto. Conservar texto original extraído y página/posición; una lectura mala exige revisión y no inventa resultados. Soportar documento mixto y límites explícitos de páginas/píxeles.
- R24 Transcripción real local con idioma, segmentos temporales y perfil/modelo/dispositivo registrados. Conservar audio y reproducirlo al revisar. Voz de prueba real procesada por ASR, no transcripción ficticia.
- R25 Modelo local real con salida restringida por esquema, perfil/modelo/versión y parámetros versionados, sin herramientas ni instrucciones procedentes de documentos. Clasificar requerimiento/cotización/otro y tipo de ítem; extraer datos sin rellenar ausentes. Comparar en evaluación los resultados esperados y medir recursos/latencia.
- R26 Contrato JSON versionado y único compartido por API/worker/validador. Cada línea conserva referencia, descripción, cantidad/unidad, precio unitario/moneda, impuestos, plazo/vigencia, categoría, cita literal y segmento/página/tiempo. `null` distinto de cero. Separar texto bruto, propuesta de modelo y normalización decimal; ambigüedad no se resuelve inventando.
- R27 Identidad de OT/proveedor/solicitud asignada por usuario o propuesta pendiente; nunca inferir una identidad administrativa por similitud de nombre. Coincidencia exacta de referencia propone ítem, descripciones similares requieren confirmación. No mezclar fuentes/OT ni convertir recomendación en compra/equivalencia aprobada.
- R28 Tabla estándar persistida y consultable con paginación/filtros/búsqueda, cantidades/precios decimales, procedencia por fila y exportación CSV/JSON. Recorrer al menos 500 ítems sin pérdida, truncamiento silencioso ni cargar miles de filas en el DOM. Mantener monedas y bases de impuestos independientes.
- R29 Revisión y corrección de filas con revisión esperada, usuario y antes/después auditados. Vistas de texto, página/foto y audio respaldan la revisión. No presentar confianza del modelo como aprobación comercial/técnica.
- R30 Aplicar filas seleccionadas de requerimiento a ítems o de cotización a ofertas por fuente, con prevalidación, transacción, idempotencia y revisión de OT/solicitud. Bloquear faltantes esenciales, ítems ajenos y revisión obsoleta; conservar historial/snapshot. Equivalencia técnica separada de revisión de lectura y siempre explícita.
- R31 Entrada y acciones de trabajo integradas en el aplicativo, con errores/progreso, consultas y recordatorios existentes. El ejemplo público se etiqueta y conserva su aislamiento; el procesamiento real necesita sesión.
- R32 Documentar contratos de uso IA, formatos/unidades, límites, roles, revisiones, modelos/licencias, tratamiento privado, backup/restauración y recuperación. No afirmar conectores de WhatsApp/correo activos sin accesos; se procesan sus archivos/mensajes importados por el contrato común.
- R33 SDD antes del código y TDD rojo/verde. Verificar texto, PDF nativo, PDF escaneado, foto y voz con motores reales; negativos de citas/identidades/números/duplicados/concurrencia; flujo hasta tabla/aplicación; evaluación representativa y lote de 500. Distinguir pruebas sintéticas reproducibles de validación de documentos/proveedores reales.
- R34 Recursos acotados: PostgreSQL existente con base/rol de cotizaciones; worker/modelo propios, sin reiniciar ni descargar modelos de otros servicios. Registrar consumo observado y capacidad comprobada; modelo descargado no prueba inferencia.

## Casos de operación con cientos de ítems

R21/R27: el usuario puede declarar el canal de origen importado (WhatsApp, correo, teléfono, portal o manual). El contrato conserva ese dato; no se infiere a partir del nombre ni establece una conexión. Las ofertas aplicadas conservan ese canal en su mensaje de origen. Fuentes antiguas sin campo usan manual.

R22/R29: el historial permite consultar por páginas las filas, bloques y llamadas brutas de cada ejecución, incluidas las anteriores a un reintento. Las rutas requieren la misma fuente/espacio y no modifican propuestas históricas; perfil y métricas permanecen visibles. Una ejecución ajena devuelve 404.

R34: conservar el GGUF de origen privado en E y preparar una caché de ese archivo en un volumen Docker exclusivo, verificado por SHA-256 y montado sólo para lectura en el servidor LLM. La caché no contiene documentos de usuarios y añade unos 2,5 GB de disco. Comparar arranque en frío antes/después; conservar límites de memoria/GPU y reposo del modelo.

R22/R28: al recuperar una ejecución fallida/interrumpida de una fuente extensa, reutilizar sólo bloques anteriores de esa misma fuente con respuesta completa, perfil y petición equivalentes y contrato/citas todavía válidos. No reutilizar ejecuciones canceladas, exitosas ni bloques con error de validación; conservar enlace a llamada original. Cambiar modelo/prompt/entrada invalida la reutilización. Nunca trasladar revisiones humanas a una ejecución nueva.

R24/R26: agrupar frases ASR contiguas en un segmento de hasta 30 s/1200 caracteres para conservar juntas descripción, cantidad, precio y condiciones. Guardar cada frase original y sus marcas/confianza en `metadata.utterances`, sin corregir lo reconocido. Una pausa larga o el límite abre otro grupo. La revisión muestra el intervalo del grupo y conserva la transcripción desglosada; no extraer fechas/condiciones como ítems por perder ese contexto.

R26: una cifra dentro de una fecha no demuestra cantidad. La normalización exige contexto de cantidad o unidad adyacente en la cita para aceptar una cantidad propuesta. En ausencia de ese respaldo, mantiene null y un indicador de ambigüedad. Palabras exactas de cero a veinte con una moneda explícita se normalizan sin adivinar expresiones no cubiertas; se conserva el bruto.

R21/R23: la vista previa PNG reduce su resolución hasta caber en el límite del contrato, también con fotografías de alta entropía. Esa reducción no cambia los bytes originales ni la imagen usada por OCR; las cajas OCR se expresan en píxeles de la imagen original.

R28/R31: la matriz muestra como máximo 50 ítems por página; búsqueda, orden y filtros se aplican al conjunto antes de paginar. La selección de una solicitud se conserva entre páginas, permite seleccionar todos los resultados y muestra su cantidad. La exportación contiene el conjunto filtrado completo.

R27/R30: si aparecen ítems faltantes después de crear una solicitud, ventas puede añadirlos a la solicitud existente mediante `requestItemsAdded`. La entrada contiene solicitud e identificadores únicos de ítems de la misma OT, todavía no incluidos. Una solicitud inexistente, un ítem ajeno, repetido o ya incluido rechaza todo el comando. Conservar ofertas, mensajes, fecha de envío, historial, CAS e idempotencia existentes. No se envía un mensaje al proveedor.

Aceptación: requerimiento estándar de 500 filas → revisión y creación por lotes → solicitud de 500 ítems → cotización estándar de 500 filas → coincidencias exactas, revisión y ofertas por lotes. Comprobar 500 ofertas y procedencia, cero preservado y revisión técnica pendiente; la cobertura sigue pendiente hasta la revisión técnica explícita. Añadir un ítem faltante sin perder las 500 ofertas.

## Cierre exigido

La evidencia debe probar cada requisito contra el runtime actual: archivos, contratos, perfil de modelo realmente cargado, resultados, tabla/paginación, revisión/aplicación, API/DB, navegador y conservación de datos. Si falta una modalidad o escala, el objetivo permanece activo. Accesos de proveedores y juicio técnico real no se simulan como aceptados.
