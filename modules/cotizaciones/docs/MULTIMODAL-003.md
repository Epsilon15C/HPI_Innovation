# Ingesta, revisión y escala · evidencia local

Fecha de revisión: 25-10-2026, America/Lima. Entorno: módulo independiente en `modules/cotizaciones`, rama `codex/cotizaciones-inteligentes`. Datos de evaluación sintéticos, separados en `hpi_quotes_test`. El objetivo completo de SDD 003 permanece activo mientras se comprueban las fuentes extensas sin estructura y la recuperación integral.

## Resultado comprobado

- Entradas permite pegar texto o cargar uno/múltiples originales; asignar OT, solicitud, idioma y canal importado; consultar cola/progreso; revisar y corregir junto al original; validar lectura por lotes y registrar filas seleccionadas.
- API y PostgreSQL mantienen fuente/hash, ejecución, segmentos, llamadas brutas, normalización, correcciones con actor/antes/después, aplicación idempotente, snapshot y procedencia por oferta. El modelo no elige la OT ni aprueba equivalencia.
- QA de navegador: texto → cola → una fila; PDF con página original; WAV reproducido, duración 16,424 s y avance observado 12,403 s sin error del reproductor; corrección del caso sintético → oferta con lectura revisada y equivalencia pendiente. Esto comprueba decodificación en navegador, no un altavoz físico.
- Se cargó PNG desde el selector de archivos de la interfaz, con canal declarado WhatsApp importado. Original recibido, procesado, corregido y aplicado; el mensaje de la oferta conservó whatsapp y la equivalencia quedó en falso. La entrada `0,00` se guardó como decimal `0.00`.
- Tabla estándar de 500 filas CSV → 500 ítems requeridos → solicitud → 500 filas XLSX → 500 ofertas. Revisión/aplicación por lotes de hasta 100, con replay sin duplicados. Un original adjunto y mensaje por fuente/solicitud; cero real preservado. Añadir el faltante 501 conservó las 500 ofertas. Recordatorio vencido señala revisar equivalencias y pedir ese faltante.
- Matriz: 501 ítems en conjunto, 50 filas en el DOM; segunda página 51–100; búsqueda y selección de solicitud conservan 501 seleccionados al mostrar un solo resultado. Entradas: 500 filas consultadas de 25 en 25; revisión de lectura de 25 filas no marcó equivalencia técnica. Exportar conserva el conjunto filtrado, no sólo la página.

La cobertura del caso de 500 ofertas queda en 0 %, con 500 revisiones técnicas pendientes y un faltante sin oferta. Es el resultado esperado: una respuesta o lectura revisada no acredita equivalencia ni una compra.

## Motores y evaluación

| Frente | Evidencia | Límites observados |
|---|---|---|
| Texto/LLM | Qwen3-4B-Instruct-2507 Q4_K_M real en llama.cpp, JSON restringido; perfiles 1.0, 1.1 y 1.2 conservados | 1.1 confundió una línea con la referencia; prueba roja, contrato/prompt 1.2 y nueva evaluación corrigieron el caso nativo |
| PDF | Nativo, escaneado y mixto procesados; página PNG, texto nativo y cajas OCR conservados | OCR leyó O en lugar de 0; el precio no se convirtió por suposición |
| Fotos | PNG/JPEG/WebP reales, orientación y OCR Tesseract spa+eng | Una imagen clara de prueba también puede producir un carácter ambiguo |
| Audio/video | WAV/MP3/OGG/M4A/WebM/MP4 con FFmpeg + faster-whisper real | El audio sintético es robótico; no representa una muestra de proveedores reales |
| Tablas | CSV/TSV/XLSX de 500 filas leídas por encabezados | Prueba del lector determinista; no es inferencia LLM de 500 líneas sin estructura |
| Casos difíciles | Ausentes, negación de disponibilidad, instrucción maliciosa, dos monedas/decimales y cantidad ambigua | La instrucción maliciosa produjo cero filas; negación/ausentes mantuvieron precio null; cantidad ambigua no se completó |

El perfil 1.2 procesó nueve casos: PDF nativo/mixto, PNG, WAV y cinco textos difíciles. El nativo conservó los ocho campos esperados; imágenes mantuvieron null donde OCR produjo O. El ASR small aún confundió cantidad y año. `evaluation-report.json` reconstruye las propuestas iniciales desde el bruto para no puntuar como aciertos las correcciones manuales de QA.

Comparación del mismo audio de 16,424 s, en CPU/int8:

| ASR | Tiempo observado | Memoria máxima del proceso | Lectura relevante |
|---|---:|---:|---|
| small | 16,4 s | 779 MiB | Cantidad/precio/año con errores |
| medium | 33,7 s | 2737 MiB | Corrigió año; cantidad todavía incorrecta |
| large-v3-turbo | 59,8 s | 2037 MiB | Corrigió precio cero y año; cantidad todavía incorrecta |

Se seleccionó turbo para la comprobación integral por mejorar datos comerciales y caber en el límite de 3 GiB. El primer pipeline conservó siete frases pero extrajo tres propuestas, incluidas condiciones como ítems. La corrección `hpi-asr-group/1.0` agrupa hasta 30 s/1200 caracteres y conserva cada frase/tiempo/confianza en metadata.utterances; produjo un único ítem en el siguiente intento (64,062 s, 2073 MiB máximos). Se detectó después una cantidad tomada del día de una fecha. Con normalizador 1.2, el recorrido final produjo un ítem con cantidad null, precio 0, vigencia correcta y las siete frases originales. Navegador confirmó el campo vacío, precio cero y desglose temporal. La unidad mal transcrita permanece visible para aclarar; las propuestas anteriores siguen en el historial. No se aprueba lectura/equivalencia por confianza, y estos casos no garantizan calidad general.

## Pruebas y recursos

- 42 pruebas unitarias verdes; 19 comprobaciones de regresión base y 10 de ingesta verdes desde esquema vacío con normalizador 1.2. Build TypeScript/Vite e imágenes Docker construidos.
- Siete regresiones Python: contrato/citas, checkpoint, agrupación ASR y preview fotográfico; fallos rojos y verdes conservados. Una imagen sintética de alta entropía producía 10,26 millones de caracteres base64; el preview ahora reduce resolución hasta respetar dos millones. Original y resolución usada por OCR no cambian. PostgreSQL: prueba roja/verde excluye otra fuente, ejecuciones canceladas/exitosas, respuestas truncadas y errores de validación.
- Recuperación real: fuente TXT de 12 líneas interrumpida tras el bloque 1. Primer intento fallido; segundo terminado con 12 referencias únicas, cantidades, precios y vigencias esperados. El bloque 0 enlaza la llamada del intento anterior; el bloque 1 se infirió de nuevo. La prueba masiva se reanudó después de actualizar el worker, conservando su primer bloque.
- Nueve comprobaciones de API sobre historial: sesión, permisos de consulta, 500 filas por páginas, ejecución/espacio ajenos, límite, y ausencia de llamadas LLM ficticias en el lector estándar. Esta comprobación es de regresión posterior a la implementación, no se presenta como rojo previo.
- LLM: límite 4 GiB/4 CPU, 20 capas GPU, una solicitud, contexto 4096, reposo tras 120 s. Worker: 3 GiB/4 CPU; ASR CPU, sin GPU adicional. Caché GGUF Docker exclusiva de aproximadamente 2,5 GB, verificada por SHA-256 y montada en lectura.
- Proceso del modelo desde caché: listo a los 5,704 s según log. Una petición sintética tras reposo respondió 200 en 24,472 s, con salida y tiempos conservados. No confundir el comando de arranque del contenedor con disponibilidad del modelo; la primera consulta de salud fue 503 durante la carga.
- App local actualizada en 5180; work/demo mantuvieron revisión 0 y MD5 JSON `a422168184217f190687925cd735e93d`. Migración aditiva de 9 a 18 tablas. QA temporal en 5184; sus usuarios y fuentes no pertenecen a trabajo.

Implementación publicada: `d606fdafa9cb1f6565ed5a3e94cbae543dd4074a`, verificada idéntica en local/GitHub. App activa: imagen `sha256:1749845d438167de01cfc82a83c267cc13c6fa8390e0228aff73bdaf4eed5df8`; procesador de trabajo con fix de preview: `sha256:abd775db3a5a4c9764eaecca21042e78e5746a98e0a03e7835ed302a5ac0a05f`. SHA de process.py publicado/ejecutado para el fix: `c7f2cce2fc4dedc1ca87d5e1ca77b1791ccb10a6370c6eacf04dddc75d7680bf`. El worker QA del TXT conserva la imagen anterior porque ese recorrido no usa el preview; no se presenta esa ejecución como prueba fotográfica nueva.

## Recuperación y evidencia privada

Se restauró el respaldo de QA tras la regresión final: 18 tablas, 45 fuentes, 2536 filas y 503 ofertas sintéticas. Respaldo `hpi_quotes_test-20261025-115143.dump`, SHA-256 `551C0F5F9E184C7505EC9BF10FE345956A2216704A61E2F8EF60F53731656BF6`. El lote conserva correcciones/historial; pruebas posteriores añaden fuentes independientes.

Respaldo de trabajo antes de actualizar: `hpi_quotes-20261025-115145.dump`, SHA-256 `1E66938B4D06B8A3900915BCA0A454B115AD8D67ADC6B6BCE18CEB9414CB1ED2`. Originales, modelos, credenciales, dumps, logs e imágenes de QA están bajo `.local/`/`.env`, excluidos de Git y del contexto de construcción Docker. No se publican documentos de proveedores ni se envían mensajes.

Respaldo posterior a la recuperación y primeras llamadas extensas: `hpi_quotes_test-20261025-121718.dump`, SHA-256 `E37622847773B2D616FBA067B2A127FBE65FA3516C36CEAF78C2417AFB5C0C93`. Se restauró tras la regresión del normalizador 1.2: 48 fuentes, 2552 filas, 504 ofertas y dos bloques válidos de la fuente extensa. La restauración conservó los reintentos y revisiones de QA.

Evidencia reproducible en `.local/validation/multimodal`: `api-final.txt`, `unit-green.txt`, `reference-red.txt`/`reference-green.txt`, `checkpoint-red.txt`/`checkpoint-green.txt`, `checkpoint-storage-red.txt`/`checkpoint-storage-green.txt`, `api-trace-current.txt`, `scale-requirements.txt`, `scale-quotes.txt`, `evaluation-report.json`, `asr-comparison.ndjson`, `asr-turbo-comparison.ndjson`, `model-cache-runtime.txt`, `model-cache-probe.json` y capturas en `ui/`.

## Comprobaciones que siguen abiertas

- Inferencia y paginación de 500 líneas sin tabla (fuente ccdd2156-1d6d-4f96-811b-d2b902c39f3b, 84 bloques); no sustituirla por los resultados del lector CSV/XLSX.
- Revisión del nuevo centro de Entradas a 391 px. El incremento 004 ya se revisó a ese ancho; eso no prueba la pantalla nueva.
- Una muestra real representativa permitirá medir calidad de documentos y voces de HPI. No hay acceso a conectores WhatsApp/correo/ERP; archivos importados sí pasan por el contrato común.
