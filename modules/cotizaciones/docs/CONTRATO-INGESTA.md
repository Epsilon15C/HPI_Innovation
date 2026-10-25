# Contrato de uso · Ingesta y revisión HPI

Versión de datos vigente en la adopción local del 25-10-2026: `hpi-intake/1.1`; las ejecuciones anteriores conservan `1.0`. La especificación [003](../specs/003-ingesta-multimodal/spec.md) conserva los criterios de cierre. El contrato de salida del modelo se genera desde Zod con `npx tsx harness/generate-intake-contract.ts`, en [JSON Schema](../contracts/model-output.v1.schema.json). API y worker validan ese mismo contrato. Entradas integra carga, progreso, tabla paginada, revisión junto al original y aplicación. [Validación y límites actuales](MULTIMODAL-003.md).

## Entrada y límites configurados

Una fuente corresponde a un texto o archivo. Se conserva original, SHA-256, nombre, MIME detectado, usuario, espacio y fecha. Los archivos de una carga múltiple se procesan como fuentes independientes. Un identificador idempotente permite repetir una petición idéntica sin duplicar; reutilizarlo con otro contenido devuelve 409.

`context` contiene purpose (auto/request/quote), otId, requestId, language (auto/es/en/pt) y originChannel (whatsapp/email/telefono/portal/manual). El usuario declara el canal importado; fuentes anteriores sin ese dato usan manual. Importar una nota de WhatsApp no establece una conexión ni autoriza un envío. El mensaje que respalda una oferta conserva el canal declarado.

| Formato | Tratamiento local | Límite configurado |
|---|---|---|
| Texto UTF-8 | Segmentos y extracción tipada | 500000 caracteres; petición hasta 2 MiB |
| PDF nativo/escaneado/mixto | Poppler por página; Tesseract spa+eng ante página escaneada o imagen grande; preview y texto nativo conservados | 64 MiB, 100 páginas |
| PNG/JPEG/WebP | Orientación EXIF, OCR, cajas/confianza y preview | 64 MiB, 40 megapíxeles |
| WAV/MP3/OGG/Opus/WebM/M4A y video con audio | FFmpeg y transcripción local con tiempo/idioma/modelo | 64 MiB, 30 minutos; necesita pista de audio |
| CSV/TSV/XLSX | Lector local; tabla estándar por encabezados o extracción por modelo | 64 MiB, 10000 filas, 100 columnas; XLSX expandido hasta 100 MiB |

Son límites de admisión configurados. No representan capacidad o rendimiento certificado en sus máximos. La validación de extensión/firma no certifica que un documento pueda leerse; un parser puede rechazarlo después y conserva el error de su ejecución. No se evalúan fórmulas de hojas de cálculo ni se siguen enlaces del contenido.

CSV/TSV estándar: `referencia`, `descripcion`, `cantidad`, `unidad`, `precio_unitario`, `moneda`, `impuestos`, `plazo_dias`, `vigencia`, `categoria`. Se admiten alias declarados en processor/process.py. XLSX usa primera fila de cada hoja como encabezado. Una fila estándar necesita descripción no vacía; no se inventa una descripción ausente. Monedas admitidas: PEN/USD/EUR; impuestos: incluido/excluido/no_indicado; vigencia ISO AAAA-MM-DD. Los números ambiguos mantienen el bruto y requieren corrección; ausencia es null, cero real es 0. Se reconocen palabras numéricas exactas de cero a veinte en español; expresiones no cubiertas no se adivinan.

## Estados, evidencia y revisión

`queued → running → succeeded/failed/cancelled`. El worker reclama una fuente con bloqueo PostgreSQL, token de lease y heartbeat. Un proceso vencido no puede publicar. Una interrupción deja ejecución histórica y permite recuperación acotada; después de tres interrupciones exige reintento explícito. Cancelar invalida el lease; reintentar conserva las ejecuciones previas. Una ejecución nueva no borra sus filas anteriores.

La recuperación puede reutilizar llamadas completas de ejecuciones fallidas/abandonadas de la misma fuente. Exige perfil y petición equivalentes y vuelve a validar esquema y citas frente al texto actual. Excluye resultados cancelados/exitosos, truncados o con error de validación. El bloque conserva enlace a la llamada anterior; nunca copia aprobaciones humanas. El historial permite leer filas y llamadas anteriores por páginas.

Cada fila conserva propuesta bruta, campos normalizados, indicadores de lectura, cita y segmento/página/tiempo. El modelo propone requerimiento/cotización/otro y categoría; no elige una identidad administrativa. El usuario asigna OT/solicitud. Coincidencia exacta de referencia sólo propone un ítem del contexto; no aprueba equivalencia. Lectura revisada y equivalencia técnica revisada empiezan en falso y se registran por separado.

La confianza de OCR/ASR/modelo no sustituye aprobación. Ejemplos observados: OCR `O` frente a `0`, y ASR con año/cantidad mal transcritos. Se conserva la lectura y el original para corregirla; no convertir esos errores automáticamente en cantidades o precios aprobados.

El contrato 1.1 distingue las formas de respuesta mediante unión discriminada: request/quote tienen una a 50 filas; other contiene exactamente cero filas. Una necesidad sin precio sigue siendo un ítem, con campos comerciales null. El normalizador 1.3 puede separar cantidad y sufijo de una unidad reconocida (und/m/L/h/kit), sin modificar el bruto ni convertir magnitudes; conserva incertidumbre en números ambiguos, unidades incompatibles y palabras de fecha. `hpi-batch/1.1` mantiene fragmentos contiguos y saltos originales por segmento; no une páginas y limita seis líneas de contenido/3000 caracteres. Las citas deben seguir siendo literales e incluir referencia/cantidad/precio extraídos. Los reintentos registran el campo y la cita rechazados en feedback acotado (`hpi-repair/1.1`).

El normalizador `hpi-normalizer/1.2` exige contexto de cantidad o unidad adyacente para aceptar la cantidad propuesta. Encontrar la misma cifra dentro de una fecha no basta: devuelve null y quantity_context_ambiguous. Palabras numéricas exactas de cero a veinte pueden llevar una moneda explícita, por ejemplo cero soles; se conserva ese bruto y no se adivinan expresiones no cubiertas.

Las frases ASR se agrupan hasta 30 s/1200 caracteres para conservar el contexto de un ítem. `metadata.utterances` guarda texto, inicio, fin y confianza de cada frase original; `groupingVersion` identifica la transformación. No corrige palabras. La evidencia permite consultar esas frases y reproducir desde el inicio del grupo. Condiciones y frases inciertas no son ítems por sí solas; la evaluación integral verifica este comportamiento.

La aplicación seleccionada exige versión de fuente, versión de cada fila y revisión del espacio de trabajo. Rechaza faltantes esenciales, filas ajenas, unidades incompatibles, alternativas duplicadas del mismo ítem y decimales que perderían precisión en el registro de negocio. Es transaccional e idempotente. Crea ítems u ofertas con fuente original, historial y snapshot; una lectura aprobada no vuelve verde una equivalencia pendiente. Precio cero sigue siendo válido. Una oferta vencida se conserva como histórica y mantiene semáforo rojo.

## API y permisos

Todas las rutas `/api/:space/intakes` requieren sesión. Ventas/administración cargan, revisan, cancelan, reintentan y aplican; consulta sólo lee. Un espacio nunca expone fuentes de otro. Se mantienen cambio inicial obligatorio, revocación y comprobación de origen de la base.

| Ruta | Uso |
|---|---|
| GET `/intakes?limit&offset&status` | Fuentes paginadas y progreso |
| POST `/intakes/text` | `{title,text,context,key}` |
| POST `/intakes/file?title&context&key` | Un archivo multipart; context es JSON codificado |
| GET `/intakes/:id` y `/file` | Metadatos y original autenticado |
| POST `/intakes/:id/control` | `{action:cancel/retry}` |
| PATCH `/intakes/:id/context` | `{revision,context}`; contexto bloqueado tras registrar respuesta o aplicar filas |
| GET `/intakes/:id/rows?limit&offset&query&status` | Hasta 100 filas por página |
| PATCH `/intake-rows/:rowId` | `{revision,fields,kind?}` con antes/después auditados |
| POST `/intakes/:id/review` | `{sourceRevision,readingReviewed,rows:[{id,revision}]}`; lectura por lote, hasta 100 filas; no aprueba equivalencia |
| POST `/intake-rows/:rowId/status` | `{revision,status:proposed/rejected}`; descartar/restaurar con historial |
| POST `/intakes/:id/apply` | `{key,revision,sourceRevision,purpose,rows:[{id,revision}]}`; hasta 100 filas por transacción |
| POST `/intakes/:id/response` | `{key,revision,sourceRevision}`; confirma respuesta y original sin crear ofertas. Fuente terminada/con error y contexto respuesta/OT/solicitud explícito. Replay y aplicación posterior reutilizan mensaje/adjunto; fecha del registro HPI, sin atribuir fecha de recepción real. Sólo ventas/administración. GET de la fuente incluye `response_message_id` para abrir su conversación. |
| GET `/intakes/:id/runs` y `/runs/:runId/segments` | Ejecuciones y lectura original por segmento |
| GET `/intakes/:id/runs/:runId/trace?section=rows/chunks/calls&limit&offset` | Historial bruto de esa ejecución, hasta 20 registros por página; no altera filas |
| GET `/intakes/:id/runs/:runId/segments/:ordinal/preview` | Página/foto PNG para revisar |
| GET `/intakes/:id/export?format=csv/json&query&status` | Exportación por flujo/páginas con snapshot de lectura; incluye evidencia y revisiones |

401: sesión ausente/vencida; 403: permiso/origen; 404: fuente ajena/inexistente; 409: revisión/idempotencia/ejecución obsoleta; 422: contrato o requisito incumplido; 413: tamaño excedido.

## Privacidad, modelos y operación

Contrato único: `modelOutputSchema` en src/shared/intake-contract.ts es el origen. El harness existente genera contracts/model-output.v1.schema.json; Python y llama.cpp leen ese archivo. `npm run contract:check` comprueba igualdad completa y no escribe; `npm run contract:generate` regenera explícitamente desde el checkout. La compilación de app/procesador ejecuta la comprobación y rechaza un JSON desactualizado. No editar otro esquema manualmente. La normalización/revisión humana tienen su propio contrato y conservan null distinto de cero.

Los archivos y modelos quedan en `.local/`, `.env` y PostgreSQL propio de cotizaciones; excluidos de Git/contexto Docker. No hay envío automático a WhatsApp/correo ni documentos enviados a un proveedor LLM. El modelo sólo tiene red interna `intake-private`, sin puerto publicado. El worker admite endpoint de inferencia local y no sigue redirecciones. Los documentos son datos y no autorizan herramientas, acciones o cambios de permisos.

LLM local: Qwen3-4B-Instruct-2507 Q4_K_M, GGUF Unsloth revisión `a06e946bb6b655725eafa393f4a9745d460374c9`; SHA-256 `3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597`. Servidor llama.cpp fijado por digest en Compose; prompt `hpi-extract/1.2`, temperatura 0/semilla 42 y salida JSON restringida. La caché exclusiva Docker verifica ese hash y sólo contiene el GGUF; los originales privados permanecen en PostgreSQL. La evaluación sintética no certifica calidad con proveedores reales. [Modelo original Qwen](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507), [servidor llama.cpp](https://github.com/ggml-org/llama.cpp/tree/master/tools/server), [faster-whisper](https://github.com/SYSTRAN/faster-whisper), [Tesseract](https://tesseract-ocr.github.io/tessdoc/).

Perfil candidato en evaluación, 25-10-2026: `hpi-extract/1.3` diferencia respuesta negativa de necesidad inicial y exige impuestos explícitos; precio/moneda/plazo/vigencia ausentes siguen null. `LLM_RUNTIME_PROFILE=llama-b11854-auto-fit1536-fa-kv8-v1` registra capas automáticas/margen objetivo 1536 MiB, Flash Attention y KV q8_0, conservando pesos/contexto4096/una solicitud/límite4GiB/4CPU. El margen observado tras cargar fue 1170 MiB, luego 1136 MiB durante inferencia; no equiparar el objetivo del estimador con memoria física libre. Una política diferente invalida checkpoints. Omitir la variable conserva la forma del perfil heredado, pero recuperar ese perfil también exige sus argumentos originales del servidor. Los workers se mantienen detenidos durante la regresión de calidad; el lote 1.2 interrumpido conserva 22 bloques completos, sin presentarlo como una extracción de 500 terminada.

Actualización de la evaluación: 1.3/KV8 pasó 8/9 y no se adoptó por citas de fotografía; 1.4 con fragmentos contiguos permitió citas correctas de foto, pero omitió un requerimiento y falló otro caso de citas. Se evalúa ahora `hpi-extract/1.5` con contrato1.1/normalizador1.3/batching1.1/repair1.1 y la misma política de recursos. 45 unitarias y once regresiones Python pasan; la regresión LLM completa y la adopción aún deben verificarse. No presentar campos normalizados hoy desde bruto histórico como filas que ya estaban corregidas en PostgreSQL; cada reporte indica el normalizador usado.

ASR del piloto: Whisper large-v3-turbo de [Dropbox Dash](https://huggingface.co/dropbox-dash/faster-whisper-large-v3-turbo), revisión `0a363e9161cbc7ed1431c9597a8ceaf0c4f78fcf`, pesos SHA-256 `e76620f83d5f5b69efd3d87e3dc180c1bd21df9fbebacfd4335e5e1efcc018da`. Conversión CTranslate2 con licencia MIT; CPU/int8 y tres hilos. Comparación e integración sintéticas verificadas: agrupación conservó un ítem/siete frases, precio cero/año correctos y cantidad ambigua null. La unidad mal reconocida requiere aclaración. Metadatos conservan modelo/revisión/hash/dispositivo; confianza no es probabilidad de exactitud comercial.

App y worker usan base/rol propios en el servidor PostgreSQL existente. Pruebas exclusivamente en hpi_quotes_test con otra conexión. El respaldo `harness/respaldo.ps1` incluye originales, usuarios y las 18 tablas. Se comprobó la restauración de QA después de ejecutar la regresión desde esquema vacío; evidencia y hashes en MULTIMODAL-003.md. No reiniciar informes ni el servicio GPU de KUIDDA para operar este módulo.

## Candidato de contrato y evidencia · 25-10-2026 15:34 America/Lima

Pendiente de adopción: contrato hpi-intake/1.1 generado desde Zod, prompt hpi-extract/1.5, batching hpi-batch/1.1, repair hpi-repair/1.1 y normalizador hpi-normalizer/1.3. La política literal-spans/1.1 deriva citas contiguas de TARGET y limita segment a sus ordinales reales durante decodificación. Mantiene la validación posterior; no corrige ni remapea citas/segmentos inválidos. Perfil, hash de esquema y petición completa invalidan checkpoints incompatibles. La comprobación del esquema se ejecuta en los builds de app y procesador.

45 pruebas unitarias y 13 del procesador verdes; ordinal inexistente tuvo rojo/verde real. La regresión API/PG 19+10+4 pasó desde esquema vacío con contrato1.1 y se restauró respaldo145846:50 originales,504 ofertas y22 bloques históricos. La evaluación del modelo y los pipelines negativo/PDF multipágina siguen pendientes; construir imágenes no activa el candidato.

Metodología hpi-eval/1.1: no comparar una salida LLM con palabras que el ASR no entregó. La transcripción turbo conserva «entrega cero niás»: plazo esperado null frente al texto; el audio original conserva cero días como referencia ASR. Cantidad/unidad dudosas permanecen para aclaración humana. Se conservan reportes previos y brutos; nueve casos sintéticos no certifican documentos reales ni inferencia de500 líneas.
