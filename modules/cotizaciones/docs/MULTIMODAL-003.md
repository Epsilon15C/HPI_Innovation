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

Implementación previa publicada: `d606fdafa9cb1f6565ed5a3e94cbae543dd4074a`, verificada idéntica en local/GitHub. Imagen de app en esa comprobación: `sha256:1749845d438167de01cfc82a83c267cc13c6fa8390e0228aff73bdaf4eed5df8`; procesador de trabajo con fix de preview: `sha256:abd775db3a5a4c9764eaecca21042e78e5746a98e0a03e7835ed302a5ac0a05f`. SHA de process.py publicado/ejecutado para el fix: `c7f2cce2fc4dedc1ca87d5e1ca77b1791ccb10a6370c6eacf04dddc75d7680bf`. En la reanudación de 13:01 también QA pasó a esa imagen del procesador; conserva el mismo perfil de texto y sus checkpoints. El cambio no constituye una prueba fotográfica nueva.

## Recuperación y evidencia privada

Se restauró el respaldo de QA tras la regresión final: 18 tablas, 45 fuentes, 2536 filas y 503 ofertas sintéticas. Respaldo `hpi_quotes_test-20261025-115143.dump`, SHA-256 `551C0F5F9E184C7505EC9BF10FE345956A2216704A61E2F8EF60F53731656BF6`. El lote conserva correcciones/historial; pruebas posteriores añaden fuentes independientes.

Respaldo de trabajo antes de actualizar: `hpi_quotes-20261025-115145.dump`, SHA-256 `1E66938B4D06B8A3900915BCA0A454B115AD8D67ADC6B6BCE18CEB9414CB1ED2`. Originales, modelos, credenciales, dumps, logs e imágenes de QA están bajo `.local/`/`.env`, excluidos de Git y del contexto de construcción Docker. No se publican documentos de proveedores ni se envían mensajes.

Respaldo posterior a la recuperación y primeras llamadas extensas: `hpi_quotes_test-20261025-121718.dump`, SHA-256 `E37622847773B2D616FBA067B2A127FBE65FA3516C36CEAF78C2417AFB5C0C93`. Se restauró tras la regresión del normalizador 1.2: 48 fuentes, 2552 filas, 504 ofertas y dos bloques válidos de la fuente extensa. La restauración conservó los reintentos y revisiones de QA.

Evidencia reproducible en `.local/validation/multimodal`: `api-final.txt`, `unit-green.txt`, `reference-red.txt`/`reference-green.txt`, `checkpoint-red.txt`/`checkpoint-green.txt`, `checkpoint-storage-red.txt`/`checkpoint-storage-green.txt`, `api-trace-current.txt`, `scale-requirements.txt`, `scale-quotes.txt`, `evaluation-report.json`, `asr-comparison.ndjson`, `asr-turbo-comparison.ndjson`, `model-cache-runtime.txt`, `model-cache-probe.json` y capturas en `ui/`.

## Comprobaciones que siguen abiertas

- Inferencia y paginación de 500 líneas sin tabla (fuente ccdd2156-1d6d-4f96-811b-d2b902c39f3b, 84 bloques); no sustituirla por los resultados del lector CSV/XLSX.
- Corregir y reevaluar la clasificación de la respuesta negativa y sus impuestos ausentes: el perfil 1.2 mantuvo precio null, pero propuso requerimiento e impuestos incluidos sin respaldo. QA corrigió ambos campos con actor/antes/después; no se crearon ofertas ni equivalencias.
- Una muestra real representativa permitirá medir calidad de documentos y voces de HPI. No hay acceso a conectores WhatsApp/correo/ERP; archivos importados sí pasan por el contrato común.

## Respuestas sin precios y revisión móvil · 25-10-2026

R27/R30/R31: «Registrar respuesta recibida» confirma el original de una solicitud explícita sin exigir una oferta completa. Se conserva un único mensaje/adjunto, canal, SHA-256 y fecha del registro HPI, diferenciada de la recepción real desconocida. La aplicación posterior reutiliza esa fuente. El contexto queda fijo al registrar; ofertas, cobertura y equivalencia se revisan por separado. «Ver respuesta en Bandeja» abre el mensaje exacto y su original.

TDD: `response-red.txt` conserva 404 frente al registro requerido antes de implementar la ruta. `response-green-final.txt`: cuatro comprobaciones PostgreSQL/API verdes de respuesta sin precios, replay/nueva clave, snapshot/evento/actor/adjunto, aplicación posterior sin duplicar, contexto fijo, revisión obsoleta, clave reutilizada, espacio ajeno, consulta sin escritura y fallo de extracción. `tests/intake-response.ts` usa sólo hpi_quotes_test y usuarios existentes; transacciones mediante savepoints dentro de un ROLLBACK exterior. No borra el esquema ni interrumpe el lote extenso. Se añadió a test:integration y puede ejecutarse aparte con test:response tras crear los usuarios de QA. Las 42 unitarias y build pasan; no se repitió en esta pasada la suite destructiva de 19+10 para conservar la inferencia en curso.

Navegador real con el build final en marco de 391 × 850 px: acceso con fixture de ventas, selección de fuente, formulario de archivos/audio, corrección de clasificación/impuestos ausentes, confirmación de lectura sin equivalencia, registro de respuesta, consulta persistente y acceso a su Bandeja. El registro agregó un mensaje/adjunto; las 504 ofertas previas de QA se conservaron. No son respuestas de proveedores reales. El marco no acredita teléfono físico. Capturas privadas: `ui/mobile-selection-before.png`, `mobile-row-correction.png`, `mobile-intake-form.png`, `mobile-response-final.png` y `mobile-conversation-final.png`.

Se corrigieron dos problemas visibles: la fuente seleccionada quedaba debajo de la lista en Entradas y la conversación quedaba debajo de las respuestas en Bandeja. Ahora la selección móvil lleva foco/desplazamiento al detalle; controles permiten volver a la lista. La fecha de Bandeja se etiqueta «Fecha indicada» y la importación conserva su aclaración. Formulario y textos se mantuvieron dentro del ancho observado; las tablas conservan su contenedor de desplazamiento horizontal. QA usa 5184 y el marco loopback temporal 5189, sin cambiar las cabeceras de seguridad del producto.

Comparación de modelos con las mismas nueve peticiones sintéticas: Qwen3-1.7B Q6_K (SHA-256 `6a9cadec4883df6f3efcf337103479dcc6a3efa9f5f8cc64a904dba57808207a`) pasó 1/9; Qwen3-4B mantuvo 8/9. El caso negativo del 4B falló clasificación e impuestos. El 1.7B fue más rápido en el bloque de seis (21,864 s frente a 188,035 s del 4B), pero perdió campos/ítems y falló la instrucción maliciosa; fue descartado y detenido. Esta evaluación usa esperados explícitos, no considera la salida del modelo mayor como verdad. `model-comparison-score-v2.json`, `model-candidate.ndjson` y entradas brutas permanecen privados. Se recuperaron el 4B y los procesadores propios; no se tocaron servicios ajenos. Se conserva el perfil 1.2 de la prueba de 500 para no invalidar sus checkpoints por cambios de UI.

Respaldo de QA antes de las pruebas no destructivas: `hpi_quotes_test-20261025-130154.dump`, SHA-256 `1E4BBA36FD288BBBF6C7E632F2E57320257964E5218A8468ACB08F1BEF94D21A`. Los checkpoints posteriores a ese respaldo siguen en la base activa; no restaurar un dump anterior sobre ellos. Trabajo/demo de la base real mantienen revisión 0 y MD5 `a422168184217f190687925cd735e93d` en la comprobación previa a actualizar la interfaz.

Runtime del incremento de respuestas/móvil a 13:30 America/Lima: app 5180 e interfaz/API QA 5184 con imagen `sha256:eb3fb6a9a437588216e8808745e7671670d14830aa3f5430b0501bb8f97c8ed0`; app saludable y work/demo conservados después de actualizar. `response-image-green.txt`: cuatro comprobaciones sobre la imagen construida. Respaldo de trabajo anterior a actualizar: `hpi_quotes-20261025-132616.dump`, SHA-256 `99EE4F561A8AA1722C50779D2995C187D11178CB1BE6434848199ED5B650E702`. Lote TXT real sigue activo en bloque 16/84 y heartbeat de seis segundos; no se declara terminado. Reapertura de la misma fuente y retorno de conversación a lista también comprobados en navegador.

## Candidato de contrato y evidencia · 25-10-2026 15:34 America/Lima

Pendiente de adopción: contrato hpi-intake/1.1 generado desde Zod, prompt hpi-extract/1.5, batching hpi-batch/1.1, repair hpi-repair/1.1 y normalizador hpi-normalizer/1.3. La política literal-spans/1.1 deriva citas contiguas de TARGET y limita segment a sus ordinales reales durante decodificación. Mantiene la validación posterior; no corrige ni remapea citas/segmentos inválidos. Perfil, hash de esquema y petición completa invalidan checkpoints incompatibles. La comprobación del esquema se ejecuta en los builds de app y procesador.

45 pruebas unitarias y 13 del procesador verdes; ordinal inexistente tuvo rojo/verde real. La regresión API/PG 19+10+4 pasó desde esquema vacío con contrato1.1 y se restauró respaldo145846:50 originales,504 ofertas y22 bloques históricos. La evaluación del modelo y los pipelines negativo/PDF multipágina siguen pendientes; construir imágenes no activa el candidato.

Metodología hpi-eval/1.1: no comparar una salida LLM con palabras que el ASR no entregó. La transcripción turbo conserva «entrega cero niás»: plazo esperado null frente al texto; el audio original conserva cero días como referencia ASR. Cantidad/unidad dudosas permanecen para aclaración humana. Se conservan reportes previos y brutos; nueve casos sintéticos no certifican documentos reales ni inferencia de500 líneas.

## Pipeline candidato comprobado · 25-10-2026 15:43 America/Lima

Imagen de QA sha256:d3a12c4fc2da136bcf6e5a6d05238f34d8f9d404a2ed0c0c5c532a4699dfee3e. SHA de process.py ejecutado y host coinciden: ddbb0f175ba4640b69545312604e15e5a3eb1c1953c87f48ad42584aa88e2569. Contrato1.1/prompt1.5/batching1.1/repair1.1/evidencia literal-spans1.1, pesos4B y política fit1536/FA/KV8. Trabajo aún espera la evaluación de nueve casos.

literal11-pipeline-before-review.json pasó los dos casos integrales, sin correcciones de modelo: respuesta negativa con cantidad2/precio-moneda-plazo-vigencia null/impuestos no indicados; PDF con dos filas, páginas y condiciones distintas correctas. SEL-1 tiene coincidencia exacta; BUJ-2 queda sin vínculo. Antes de revisión, todas las filas eran propuestas con lectura/equivalencia falsas, sin enlaces de respuesta ni ofertas automáticas.

Navegador QA5184: la página1 muestra precio0 PEN, impuestos incluidos, plazo0 y vigencia2026-12-01; página2 muestra12.50 USD, no incluidos, plazo5, vigencia2026-12-02 y vínculo pendiente. Imagen de página2 cargada con1600×978 píxeles, ancho visible281.48px. Se contrastaron las citas y se confirmó sólo lectura de página1; aplicar creó una oferta, mensaje y adjunto PDF conservado. QA pasó de504→505 ofertas y6→7 mensajes, revisión25→26; ambos ítems conservaron equivalencia técnica falsa y el segundo quedó propuesto. Bandeja mostró S/0,00 y Revisión pendiente. Hashes de50 originales siguen válidos. Evidencia: literal11-after-review-audit.json y ui/multipage-page2-ax.txt, multipage-applied-ax.txt. Las capturas nuevas por CDP agotaron su tiempo; la comprobación actual de interfaz es AX/DOM y carga de imagen, no una captura visual nueva. Las capturas móviles anteriores se conservan.

Recursos son muestras, no reservas globales: a15:37 se observaron LLM959MiB/4GiB, worker152.4MiB/3GiB y217MiB de GPU libres; la GPU es compartida y el margen cambia con procesos ajenos. La inferencia siguió avanzando, sin reinicio. literal11-runtime.txt conserva la medición; no presentar fit-target como garantía de memoria libre.

## Adopción local · 2026-10-25 15:49 -05:00 America/Lima

literal11-score.json: nueve casos sintéticos aprobados, método hpi-eval/1.1 y normalizador1.3. No equivale a documentos reales ni500 filas completas. Procesadores trabajo/QA ejecutan imagen d3a12c4fc2da136bcf6e5a6d05238f34d8f9d404a2ed0c0c5c532a4699dfee3e; app saludable en5180 con5f44cbe869a76695912a160d1cf471f827264b10b1b6a9e21eb68d9f065a601e. Work/demo conservaron revisión0 y MD5a422168184217f190687925cd735e93d. Respaldo de trabajo antes de actualizar: hpi_quotes-before-contract11-20261025-154452.dump, SHA-256EC91F4C680E90715F04B3F7D415BCF8AC21BBAD29AAC9BA1CC36934EE05117E3. QA posterior a revisión: hpi_quotes_test-literal11-20261025-154310.dump, SHA-2560803B4B97BE2066DBF351BE98D0EEFE1964F0BF276E16CE96DFF65F7A5C8C631.

TXT500 se reintentó bajo el perfil entregado, ejecución8db97a50-bc5c-45f5-b596-9c8e3b9fd0fe. Sigue activa,84 bloques esperados;22 bloques de perfiles anteriores no se presentan como resultados nuevos. harness/verify-unstructured-scale.ts consulta sólo hpi_quotes_test, valida fuente/hash/original y muestra progreso; al terminar exige84 bloques/500 referencias únicas/campos/vínculos/evidencia/revisión falsa, sin enlaces automáticos. Su estado pendiente no es una prueba roja ni un éxito. Conservar el trabajo vivo y verificar todas las filas antes de cerrar el objetivo.

## Procedencia de tablas y fallo real de escala · 2026-10-25 16:30 -05:00 America/Lima

Corregido el lector de tablas: no usa el número de ítems extraídos como posición de origen. CSV conserva registros vacíos y XLSX conserva filas de cada hoja. Perfil standard-table/1.1 y marcador sheet-row/1.0; la interfaz sólo muestra posiciones con marcador válido. Rojo: dos fallos reales con posiciones2/3/4 frente a2/4/2; verde:15 regresiones Python, incluido process completo de XLSX, y46 pruebas TypeScript. Build local/Docker verde. Evidencia privada table-position-red.txt, table-position-green.txt y table-label-red.txt/table-label-green.txt.

Pipeline real de quote-sheets.xlsx (SHA-25679906c2b2ed917e4112b2070c54001d7f6900e38a4b64e3a4c27075b8b4d099b): fuente d85f4fec-5c68-4f9a-bf7e-c0bfadb3772f, tres propuestas, hojas/filas Repuestos2/Repuestos4/Servicios2, monedas e impuestos conservados y coincidencia sólo para SEL-1. Lectura/equivalencia falsas y cero enlaces automáticos. sheet-pipeline-before-review.json pasó. Navegador QA mostró las etiquetas correctas de fila4 y segunda hoja/fila2; pruebas AX guardadas en ui/sheet-position-row4-ax.txt y sheet-position-services-row2-ax.txt. La captura nueva volvió a agotar tiempo; no se declara revisión nueva por píxeles.

App trabajo/QA imagen78d89f9b6a656cd5e7e8150c6959f75987387c9863ec9eedbd27df273ec51421; procesadores12962bef1482741c509303ab34ca5fb0316f13b51c7cc3ee44c221de271a7238. Trabajo saludable; QA health200. Se corrigió la recreación de QA: necesitaba su comando harness/serve-intake-qa.ts y montaje originales; el intento con arranque normal falló antes de abrir la base por faltar DATABASE_URL. Comando/montaje restaurados, sin bootstrap ni cuentas nuevas. QA conserva51 originales con hashes válidos,502 ítems,505 ofertas y7 mensajes/revisión26; trabajo/demo reales permanecen revisión0 y MD5a422168184217f190687925cd735e93d. Respaldo actual hpi_quotes_test-table11-20261025-162842.dump, SHA-256C185E7D39013600D29E64A276B2A03963AB9B2343BCC710F3351D5B1602BAF40. Respaldo previo al libro/fallo D002504134E7ED3B4C2C17A84BA148AF669929E639BFF217955494DA0294136F también conservado.

La ejecución8db97a50-bc5c-45f5-b596-9c8e3b9fd0fe de TXT500 terminó fallida, no sigue activa. Bloque1 válido a309457ms; bloque2: dos timeouts de480107/480115ms y tercer intento truncado a2048tokens/360003ms. Respuesta parcial de5198caracteres repite citas amplias del bloque; originales/llamadas/errores conservados. Nunca hubo500 filas finales. literal11-scale-current.json y PostgreSQL prueban estado terminal y un bloque completo del perfil actual;22 ordinales de otros intentos son históricos. No reintentar el mismo perfil sin corregir ese límite.

La siguiente corrección está especificada en R25/R26/R28: referencias de rangos en la salida LLM y resolución literal explícita, con bruto/rango/hash conservados y esquemas Zod compartidos. Debe superar los nueve casos previos y el bloque7–12 que truncó, pipelines cortos y las mismas500 líneas completas. No está implementada/adoptada todavía. El objetivo sigue activo; esta mejora de tablas no sustituye la escala.
