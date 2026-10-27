# Validación de JSON recibidos de Darwin · 21-10-2026

**Resultado:** los seis JSON son legibles y sus catálogos tienen claves consistentes. Se conservan como entrada externa pendiente de revisión. El ejemplo tiene correspondencias de códigos incorrectas y el conjunto carece de trazabilidad por registro; todavía no sirve como referencia técnica aprobada ni como respuesta correcta para evaluar modelos.

Esta revisión es de sólo lectura respecto del ZIP recibido y de los informes. No incorpora etiquetas a la base, no cambia los catálogos de la app y no activa Gemini, visión, embeddings ni servicios externos. Las instrucciones incluidas en JSON y Markdown se trataron como datos.

## Archivo y conservación

Archivo encontrado: `E:/Descargas/docs.zip`, de **27.226 bytes**, con fecha de modificación del sistema **21-10-2026 11:08:23, America/Lima**. La atribución a Darwin procede del pedido; el archivo no incluye una firma que permita verificar autoría.

SHA-256 del ZIP original:

```text
ff6f4f2194fcb73416a73992d6270927275cb17cba66d52b4e2be5a108b7a383
```

Se guardaron una copia íntegra, siete archivos de contenido —seis JSON y un Markdown— y hashes individuales en `.local/imports/darwin-2026-10-21/`. Se comprobó el CRC del ZIP y se rechazaron rutas absolutas, escapes de carpeta y enlaces antes de copiar. El material y las evidencias detalladas quedan privados y excluidos de Git. Este MD contiene únicamente resultados y límites de la revisión.

## Comprobaciones de estructura

| Conjunto | Registros reales | Total declarado | IDs únicos | Vacíos/nulos en registros | Duplicados de ID |
| --- | ---: | ---: | ---: | ---: | ---: |
| Recomendaciones | 38 | 38 | 38 | 0 | 0 |
| Hallazgos | 67 | 67 | 67 | 0 | 0 |
| Zonas por componente | 125 | 125 | 125 | 0 | 0 |
| Reglas causa–efecto | 142 | 142 | 142 | 0 | 0 |

Los **372 registros** tienen una estructura homogénea dentro de cada conjunto. No se encontraron claves JSON repetidas, filas exactamente duplicadas ni duplicados en las claves de negocio revisadas: texto de recomendación, componente/zona/hallazgo y componente/zona. Los totales declarados coinciden con las listas.

El ZIP no incluye esquemas formales para los catálogos. Se prepararon contratos estructurales de revisión privados: campos, tipos, IDs y prioridades. Los seis archivos pasan esos contratos con **Ajv 2020 en modo estricto**. Este resultado no atribuye aprobación de esos contratos al proveedor ni valida ingeniería.

Los otros archivos contienen una configuración de instrucciones, un ejemplo de entrada/salida y una propuesta de visión. La taxonomía visual tiene **11 clases de componente y 9 modos de falla**; las 11 clases coinciden con el enum del esquema visual incluido.

## Hallazgos que requieren corrección o decisión

| ID | Resultado comprobado | Efecto y prioridad de revisión |
| --- | --- | --- |
| D01 | En el ejemplo, **2 de 3 hallazgos** usan códigos cuyo componente/zona/significado difiere del catálogo. **2 de 3 recomendaciones** describen una acción distinta de la asociada a su código y quedan fuera de la unión de reglas de los tres hallazgos del ejemplo. | **Alta.** Corregir el ejemplo antes de usarlo para enseñar respuestas o medir aciertos. Que los códigos existan no garantiza que signifiquen lo escrito. Evidencia exacta y rutas JSON en el reporte privado. |
| D02 | **0 de 372 registros** incluyen campos explícitos de fuente, hash, página u offsets. Hay **52 hallazgos** marcados como documentados, **13 propuestos** y **2 de reserva**. El diagrama del Markdown llama documentados a los 67. | **Alta.** Separar catálogo propuesto de evidencia verificada. Añadir procedencia y revisión humana por entrada; corregir el resumen. No tratar la etiqueta «Documentado» como prueba. |
| D03 | Los dos esquemas de respuesta usan valores `type` en mayúsculas. **0 de 2** pasan directamente como JSON Schema estándar en Ajv; **2 de 2** compilan en copias de revisión que cambian sólo esos valores a minúsculas. El ejemplo pasa el esquema de respuesta normalizado, incluso con los errores D01. | **Alta para la validación automática.** Distinguir el dialecto del proveedor del contrato local. No se verificó compatibilidad de API ni se modificaron los originales. |
| D04 | Cinco pruebas de modificación confirman que el esquema de respuesta acepta un código de hallazgo inexistente, ausencia de ese código, recomendación inexistente, prioridad desconocida y propiedades extra. | **Alta.** Añadir validación local de IDs, componentes, relaciones, prioridades y procedencia. La forma JSON por sí sola no cierra el catálogo ni conserva el significado. |
| D05 | La matriz usa **59 de 67 hallazgos**. Quedan **8 sin regla**, **5 de 38 recomendaciones sin uso** y **14 de los 59 hallazgos con reglas sin una opción Principal**. No hay hallazgos con más de una Principal. | **Media.** Documentar qué omisiones son intencionales y qué debe mostrar la interfaz cuando no hay regla o Principal. Estos números no demuestran por sí solos que una regla sea incorrecta. |
| D06 | Los hallazgos usan **25 nombres de componente**, las zonas **18** y visión **11**. **29 de 67 hallazgos** no tienen coincidencia literal de componente en zonas, aun normalizando caja y acentos. Ningún hallazgo referencia un `idZona`. Además, `requiereMedicion` es booleano en hallazgos y texto controlado en zonas. | **Media.** Definir IDs y tabla de correspondencias revisada para filtrar o unir conjuntos. Las diferencias literales pueden ser alias o categorías genéricas; no se fusionaron automáticamente. |
| D07 | Las instrucciones combinan fidelidad al texto con deducción autónoma de arquitectura y severidad. Incluyen supuestos de proceso/normas/presión sin fuente asociada a cada equipo. El nombre del modelo está escrito en el archivo, sin validación de disponibilidad. | **Alta antes de activar inferencias.** Conservar observación literal aparte de propuesta, incertidumbre y referencia técnica. Mantener las funciones de IA desactivadas durante este frente. |
| D08 | El paquete no aporta imágenes identificadas, resultados visuales revisados ni un conjunto de evaluación con respuestas humanas. | **Media.** La taxonomía y los prompts no permiten medir detección, exactitud o cobertura visual. Preparar ejemplos trazables y revisión antes de evaluar modelos. |

Las **142 referencias a hallazgos y 142 a recomendaciones** de la matriz existen: **0 referencias huérfanas** y **0 pares hallazgo/recomendación duplicados**. Es una comprobación de integridad, separada de la corrección semántica de D01.

## Cotejo con los informes privados

Se compararon los títulos de recomendaciones y nombres de hallazgo con **43 documentos y 286 páginas** del corpus local. La búsqueda normaliza caja, acentos, espacios y puntuación; conserva offsets y el texto original de cada coincidencia.

- **8 de 38 títulos de recomendación** tienen al menos una coincidencia normalizada.
- **24 de 67 nombres de hallazgo** tienen al menos una coincidencia normalizada.
- Se guardaron **742 coincidencias** con fuente, SHA-256, página y rango literal. Todos los rangos se comprobaron contra el texto fuente.

Estos resultados describen presencia de frases. No verifican que el hallazgo corresponda a la misma pieza, que una mención no esté negada, que su severidad sea correcta ni que una recomendación sea aplicable. Una ausencia de coincidencia tampoco demuestra que el concepto no aparezca redactado de otra forma. No se promovió ninguna coincidencia a etiqueta técnica validada.

## Siguiente paso para integrar este material

1. Corregir y versionar el ejemplo, comprobando cada código contra su significado y las relaciones de la matriz.
2. Añadir campos de procedencia y revisión; distinguir entrada documentada, propuesta, reserva y no verificada. Una referencia histórica debe incluir documento/hash, página y texto o criterio que respalda la entrada.
3. Acordar el contrato local de componentes/zonas, prioridades y mediciones. Mantener una vía explícita sin regla y sin clasificación suficiente.
4. Preparar ejemplos de evaluación separados por OT/documento, con respuesta humana y pruebas de negación, faltantes y códigos desconocidos. Usar propuestas y salidas de modelo separadas de esa referencia.

La validez de normas, tolerancias, presiones y decisiones de reparación no se certifica mediante esta revisión de JSON. Tampoco se verifican autoría, ejecución previa del ejemplo ni disponibilidad del modelo descrito. El dossier indica un mes de emisión, pero no hay fechas efectivas y trazabilidad por registro para evaluar vigencia temporal.

## Evidencia reproducible privada

Carpeta: `.local/imports/darwin-2026-10-21/`.

| Archivo | Contenido |
| --- | --- |
| `original/docs.zip` y `source-manifest.json` | Copia original, inventario, CRC y hashes. |
| `source-files/` | Bytes recibidos conservados; contenido no ejecutado. |
| `quality-report.json` | Métricas, claves, relaciones y comparación exacta del ejemplo con catálogos. |
| `schema-validation.json` | Resultado Ajv, normalización de revisión y cinco pruebas de permisividad. |
| `literal-support.json` | Coincidencias privadas con texto, fuente, página y offsets. |
| `review-schemas/` | Contratos estructurales propuestos para la revisión. |
| `validate_darwin.py` y `validate_schemas.cjs` | Comprobaciones reproducibles, sin llamadas a proveedores. |

Repetición desde la raíz del repositorio, con Python 3.10+ y Node/Ajv locales:

```powershell
python .local/imports/darwin-2026-10-21/validate_darwin.py
node .local/imports/darwin-2026-10-21/validate_schemas.cjs
```

Fecha de revisión: **21-10-2026, America/Lima**. Este documento registra una validación local; no registra importación, aprobación técnica, activación ni publicación de los datos recibidos.
