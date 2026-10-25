# Contrato de uso · Ingesta y revisión HPI

Vigente en el código del 25-10-2026, America/Lima. Una entrada conserva su original, produce una propuesta trazable y requiere revisión antes del registro comercial. El modelo no aprueba equivalencias ni compras. El estado de adopción y la prueba de 500 líneas se consultan en [ESTADO](../../../ESTADO.md) y en la [auditoría R21–R34](ACEPTACION-003.md).

Este documento define las reglas actuales. Las evaluaciones, candidatos descartados, imágenes, respaldos y mediciones históricas están en [MULTIMODAL-003](MULTIMODAL-003.md); no sustituyen el contrato vigente.

## Versiones y fuente única

| Componente | Versión | Regla |
|---|---|---|
| Datos de extracción | hpi-intake/1.1 | request/quote requieren de 1 a 50 filas; other contiene exactamente cero |
| Prompt | hpi-extract/1.5 | Clasificación por función del documento, ausentes null y respuesta negativa sin precio inventado |
| Particionado | hpi-batch/1.1 | Fragmentos contiguos de un segmento, hasta seis líneas de contenido/3000 caracteres; no unir páginas |
| Reintento de validación | hpi-repair/1.1 | Conservar bruto/error y devolver al modelo el campo/cita rechazados; hasta tres intentos de calidad |
| Restricción de evidencia | literal-spans/1.1 | Citas contiguas de TARGET y ordinales presentes, restringidos durante decodificación y validados después |
| Normalización | hpi-normalizer/1.3 | Decimales sin pérdida, contexto de cantidad y sufijos de unidades reconocidas; conservar bruto/incertidumbre |
| Lector de tabla estándar | standard-table/1.1 | Conservar hoja y fila de la tabla original, incluidas posiciones después de filas vacías |
| Posición de tabla | sheet-row/1.0 | Marcador de procedencia para metadata.sheet/sourceRow; versiones históricas sin marcador no se muestran como posiciones verificadas |

El origen del esquema es modelOutputSchema en [intake-contract.ts](../src/shared/intake-contract.ts). Se genera [model-output.v1.schema.json](../contracts/model-output.v1.schema.json) desde Zod. Python, API y worker validan ese contrato. El nombre del archivo conserva la versión mayor 1; el título del esquema indica 1.1. No mantener otra copia manual.

```powershell
npm run contract:check
npm run contract:generate
```

check compara todos los campos/límites sin escribir. generate regenera explícitamente. Los builds de app y procesador ejecutan check. Cada ejecución conserva su perfil original; actualizar código no reescribe propuestas históricas.

## Entrada, identidad y límites

Una fuente corresponde a un texto o archivo. Se conservan bytes, nombre, MIME detectado, tamaño, SHA-256, usuario, espacio y fecha del registro HPI. Una carga múltiple crea fuentes independientes. Repetir una petición con la misma clave/contenido no duplica; reutilizar la clave con otro contenido devuelve 409.

El contexto contiene purpose (auto/request/quote), otId, requestId, language (auto/es/en/pt) y originChannel (whatsapp/email/telefono/portal/manual). El usuario declara la OT, solicitud y canal importado. Una referencia exacta sólo propone el ítem de esa solicitud. No inferir identidades administrativas por nombres similares. El contexto queda fijo después de registrar una respuesta o aplicar filas.

| Entrada | Tratamiento local | Límite configurado |
|---|---|---|
| Texto pegado | Texto UTF-8 y extracción tipada | 500000 caracteres; petición JSON hasta 2 MiB |
| TXT cargado como archivo | Lectura UTF-8 y extracción tipada | 64 MiB |
| PDF nativo, escaneado o mixto | Poppler por página; Tesseract spa+eng cuando corresponde; preview y texto conservados | 64 MiB, 100 páginas |
| PNG/JPEG/WebP | Orientación EXIF, OCR, cajas/confianza y preview | 64 MiB, 40 megapíxeles |
| WAV/MP3/OGG/Opus/WebM/M4A o video con audio | FFmpeg y transcripción local con tiempos/modelo/idioma | 64 MiB, 30 minutos; requiere pista de audio |
| CSV/TSV/XLSX | Lector por encabezados estándar o extracción por modelo | 64 MiB; hasta 10001 filas leídas, incluidos encabezados/vacíos, y 100 columnas; XLSX expandido hasta 100 MiB |

Son límites de admisión, no capacidad medida en sus máximos. Validar firma/extensión no garantiza que el parser pueda leer un archivo; si falla, se conserva el original y el error. No se evalúan fórmulas de hojas de cálculo ni se siguen enlaces del contenido.

Tabla estándar: referencia, descripcion, cantidad, unidad, precio_unitario, moneda, impuestos, plazo_dias, vigencia, categoria. Se admiten los alias declarados en processor/process.py. XLSX usa la primera fila de cada hoja como encabezado. purpose explícito determina requerimiento/cotización; en auto la clasificación del lector es una propuesta que debe confirmar el operador. Una descripción estándar vacía produce error, no un ítem inventado.

La posición sourceRow cuenta filas de la hoja o registros CSV, incluidos los vacíos. Un salto dentro de una celda CSV no crea otro registro. Cambiar de hoja reinicia su numeración. La revisión muestra Hoja «nombre» · fila N sólo si existe positionVersion=sheet-row/1.0 y valores válidos. No completar posiciones antiguas por suposición.

## Salida y evidencia

| Campo de la fila normalizada | Tipo y significado |
|---|---|
| reference / description | Código literal anulable y descripción del ítem; no usar toda la cotización como código |
| quantity / unit | Decimal como texto y unidad anulables; una cantidad necesita respaldo de contexto, no una cifra tomada de una fecha |
| unitPrice / currency | Precio unitario decimal como texto y PEN/USD/EUR anulables; cero real es válido, ausencia es null |
| tax | incluido, excluido o no_indicado; moneda o cantidad no prueban impuestos |
| leadDays / validUntil | Entero de días y fecha ISO AAAA-MM-DD, ambos anulables |
| category | repuesto, consumible, servicio, equipo u otro |
| matchedItemId | Coincidencia propuesta del contexto explícito o null; no acredita equivalencia |
| readingReviewed / technicalReviewed | Empiezan en false y se confirman por separado |

Cada fila conserva raw (propuesta bruta), fields (campos normalizados), flags y evidence. La evidencia enlaza segmento, cita literal, método, página o intervalo temporal y versión de normalización. Los segmentos conservan texto original extraído y metadata del motor; las páginas/fotos guardan preview, y las tablas su hoja/fila. Las cajas OCR se expresan en píxeles de la imagen de lectura. Reducir una preview no cambia los bytes originales ni el OCR.

reference, quantity_raw y unit_price_raw no nulos deben estar en la cita. La cita debe existir en TARGET y corresponder al ordinal indicado; CONTEXT no crea filas. La restricción de decodificación reduce los valores permitidos del esquema base y no sustituye la validación posterior. No corregir una cita inválida después para aparentar que el modelo la produjo bien.

request significa necesidad inicial; quote significa respuesta del proveedor sobre ítems concretos, también «no disponible» o «no cotizamos». other no contiene ítems relevantes y tiene cero filas. La falta de precio no convierte por sí sola una respuesta en requerimiento. Una negación no es un precio cero.

El normalizador reconoce formas decimales no ambiguas y palabras exactas de cero a veinte. Puede separar un sufijo de unidad conocida (und/m/L/h/kit), sin convertir magnitudes. Ejemplo: 2 und conserva el bruto y puede normalizar cantidad 2; 2,500 queda pendiente por ambigüedad. Encontrar 1 en una fecha no demuestra cantidad. Cantidades no positivas, unidades incompatibles o números que perderían precisión bloquean su aplicación.

ASR agrupa frases contiguas hasta 30 s/1200 caracteres; metadata.utterances conserva cada texto, inicio, fin y confianza originales. La agrupación no corrige palabras. La confianza OCR/ASR/modelo no es aprobación ni probabilidad de exactitud comercial. Un audio mal transcrito requiere contraste y aclaración humana.

La evaluación hpi-eval/1.1 separa ASR frente al audio de LLM frente a la transcripción que recibe. Ejemplo observado: «entrega cero niás» exige plazo null en la extracción, aunque el audio de referencia diga cero días. Se conservan ambos esperados y los reportes previos. Nueve casos sintéticos no certifican documentos o voces reales.

## Cola, recuperación y aplicación

queued → running → succeeded/failed/cancelled. succeeded significa listo para revisar, no oferta aprobada. El worker reclama con bloqueo PostgreSQL, token y lease de 60 s; renueva heartbeat cada 10 s. Un lease vencido o cancelado no puede publicar. Las ejecuciones anteriores y sus filas se conservan. Después de tres interrupciones consecutivas se exige reintento explícito.

La recuperación puede reutilizar llamadas completas de ejecuciones fallidas/abandonadas de la misma fuente. Exige perfil y petición equivalentes, respuesta terminada y contrato/citas válidos. Excluye canceladas/exitosas, truncadas o con error de validación. El bloque reutilizado enlaza la llamada anterior y nunca copia aprobaciones humanas. Cambiar prompt, modelo, esquema, restricciones o política de ejecución invalida checkpoints incompatibles.

La inferencia admite hasta tres intentos de calidad y conserva petición, respuesta, error, tiempos y perfil de cada llamada. La disponibilidad inicial del servidor y el tiempo máximo de lectura tienen límites propios en process.py. Un timeout registrado no equivale a una ejecución terminada: consultar el estado de la fuente y su ejecución antes de reintentar manualmente. No reiniciar un lote vivo por expirar una observación.

Aplicar exige versión de fuente, versión de cada fila, revisión del espacio y clave idempotente. La operación es transaccional, hasta 100 filas por lote. Rechaza faltantes esenciales, ítems ajenos, unidades incompatibles y alternativas duplicadas del mismo ítem dentro del lote. Crea ítems u ofertas con original, actor, evento y snapshot. Una lectura confirmada no aprueba equivalencia técnica; verde exige además cantidad suficiente, oferta vigente e impuestos precisados.

Registrar respuesta recibida conserva mensaje/adjunto sin exigir precio ni crear ofertas. Necesita contexto quote/OT/solicitud explícito y una fuente terminada o con error. Replay y aplicación posterior reutilizan el mensaje/adjunto. La fecha es el registro HPI; no atribuye una recepción real desconocida. El operador contrasta el original antes de confirmar.

## API y permisos

Todas las rutas requieren sesión y el prefijo /api/:space. Ventas/administración cargan, corrigen, controlan y aplican; consulta sólo lee. Los espacios no exponen fuentes ajenas. Se mantienen cambio inicial obligatorio, revocación y comprobación de origen.

| Ruta después del prefijo | Uso |
|---|---|
| GET /intakes?limit&offset&status | Fuentes paginadas y progreso |
| POST /intakes/text | title, text, context, key |
| POST /intakes/file?title&context&key | Archivo multipart y contexto JSON codificado |
| GET /intakes/:id y /intakes/:id/file | Metadatos y original autenticado |
| POST /intakes/:id/control | action: cancel o retry |
| PATCH /intakes/:id/context | revision, context; bloqueado tras respuesta/aplicación |
| GET /intakes/:id/rows?limit&offset&query&status | Hasta 100 filas por página |
| PATCH /intake-rows/:rowId | revision, fields, kind opcional; antes/después auditados |
| POST /intakes/:id/review | sourceRevision, readingReviewed, rows con id/revision; hasta 100; no aprueba equivalencia |
| POST /intake-rows/:rowId/status | revision y status proposed/rejected |
| POST /intakes/:id/apply | key, revision, sourceRevision, purpose y rows con id/revision |
| POST /intakes/:id/response | key, revision, sourceRevision; GET de fuente devuelve response_message_id |
| GET /intakes/:id/runs | Ejecuciones anteriores y actual |
| GET /intakes/:id/runs/:runId/segments | Lectura y metadata originales por segmento |
| GET /intakes/:id/runs/:runId/trace?section=rows/chunks/calls&limit&offset | Historial bruto, hasta 20 por página; no modifica filas |
| GET /intakes/:id/runs/:runId/segments/:ordinal/preview | Preview PNG de página/foto |
| GET /intakes/:id/export?format=csv/json&query&status | Exportación con snapshot de lectura, evidencia y revisiones |

Errores: 401 sesión ausente/vencida; 403 permiso/origen; 404 fuente ajena/inexistente; 409 revisión/idempotencia/ejecución obsoleta; 422 contrato/requisito incumplido; 413 tamaño excedido.

## Modelos, privacidad y operación

LLM: Qwen3-4B-Instruct-2507 Q4_K_M, GGUF Unsloth revisión a06e946bb6b655725eafa393f4a9745d460374c9; SHA-256 3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597. Temperatura 0, semilla 42, máximo 2048 tokens. llama.cpp está fijado por digest en Compose. [Modelo original](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507), [servidor](https://github.com/ggml-org/llama.cpp/tree/master/tools/server).

ASR: [Dropbox Dash faster-whisper-large-v3-turbo](https://huggingface.co/dropbox-dash/faster-whisper-large-v3-turbo), revisión 0a363e9161cbc7ed1431c9597a8ceaf0c4f78fcf; pesos SHA-256 e76620f83d5f5b69efd3d87e3dc180c1bd21df9fbebacfd4335e5e1efcc018da. CPU/int8, tres hilos. Procedencia/licencias de modelos y motores: [Qwen](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507), [conversión ASR](https://huggingface.co/dropbox-dash/faster-whisper-large-v3-turbo), [faster-whisper](https://github.com/SYSTRAN/faster-whisper), [Tesseract](https://tesseract-ocr.github.io/tessdoc/). Mantener esas referencias junto a los pesos/versiones; no confundir la licencia del motor con la del modelo.

Política local LLM_RUNTIME_PROFILE=llama-b11854-auto-fit1536-fa-kv8-v1: capas automáticas, margen objetivo 1536 MiB, Flash Attention, KV q8_0, contexto 4096 y una petición. Límites: LLM 4 GiB/4 CPU; procesador 3 GiB/4 CPU. El margen GPU cambia con servicios ajenos; el objetivo del estimador no reserva memoria física. Las mediciones y la capacidad realmente comprobada están en la auditoría. La forma heredada del perfil omite esta variable; recuperarla exige también sus argumentos originales del servidor.

Archivos/modelos quedan en .local/, .env y PostgreSQL de cotizaciones, fuera de Git/contexto Docker. La caché Docker sólo contiene el GGUF verificado y se monta en lectura. El modelo no tiene herramientas ni puerto publicado; usa red interna intake-private. El worker admite sólo endpoint local y rechaza redirecciones. Documentos y mensajes son datos, nunca autorización de acciones. Importar WhatsApp/correo no conecta sus APIs ni envía mensajes.

App/worker usan base hpi_quotes y rol propio en el PostgreSQL existente; pruebas sólo hpi_quotes_test con otra conexión. harness/respaldo.ps1 conserva originales, usuarios y tablas del módulo. Restaurar un respaldo antiguo puede perder progreso posterior: conservar la ejecución y respaldar antes de pruebas destructivas. No reiniciar informes ni KUIDDA para operar este módulo. Procedimiento, hashes y límites de restauración: MULTIMODAL-003.md.
Licencias declaradas por sus fuentes, consultadas el 25-10-2026: modelo [Qwen Apache-2.0](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507); conversión [ASR MIT](https://huggingface.co/dropbox-dash/faster-whisper-large-v3-turbo); motores [faster-whisper MIT](https://github.com/SYSTRAN/faster-whisper/blob/master/LICENSE) y [llama.cpp MIT](https://github.com/ggml-org/llama.cpp/blob/master/LICENSE). Conservar avisos y licencias al distribuir los componentes; esta identificación no sustituye revisar las dependencias y compilaciones que se distribuyan.