# Catálogo de observaciones e imágenes · versión 1

Pedido de Bryan: preparar imágenes organizadas por clase/problema mediante carpetas o CSV/JSON multietiqueta, con filtros visuales para observar defectos después. Se usa agrupación física por informe/hash y catálogo multietiqueta. Una imagen puede tener varias clases candidatas, sin duplicar sus bytes en carpetas por daño.

`harness/build_observation_dataset.py` genera el conjunto privado `.local/datasets/observaciones-v1/` desde la semilla y el JSON RAG. Usa sólo la biblioteca estándar, sin modelos, conexiones ni transformación de píxeles.

- **IMG01**: indexar todas las evidencias de la semilla, incluso logos, firmas, esquemas y fragmentos. Copiar en `images/<sourceSha256>/` las candidatas por tamaño (`width >= 200`, `height >= 120`), conservando bytes y SHA-256. La regla es selección geométrica; no acredita que sean fotografías técnicas.
- **IMG02**: `annotations.json` y `annotations.csv` tienen una fila por ID de evidencia. Conservar fuente, archivo, OT, página, informe, ruta original, hash, tamaño, grupo de duplicados por hash y ruta copiada cuando corresponda. Recursos idénticos conservan sus ocurrencias y trazabilidad; no se silencian duplicados.
- **IMG03**: `textualLabelCandidates` procede de comentarios literales y conserva detalle RAG, texto, offsets y ámbito de evidencia. `candidateProblemClasses` contiene sólo menciones sin negación ni condición detectadas. Una mención textual sigue siendo candidata: no demuestra que el defecto sea visible en la imagen. La negación `sin corrosión` se conserva con polaridad `negated` y no produce clase positiva `corrosion`. La polaridad es una regla léxica pendiente de revisión, no un análisis clínico/mecánico ni una clasificación humana.
- **IMG04**: `imageVerifiedLabels` permanece vacío y `humanReviewStatus` permanece `pendiente`. Vacío significa sin revisión; nunca conforme ni sin defectos. La relación texto-imagen es de sección cuando se cotejó su disposición o sólo hay un bloque de comentarios en la página; en otros casos es de documento. No trasladar automáticamente un diagnóstico de sección a cada foto como etiqueta verificada.
- **IMG05**: para OT 2321, cotejar el tipo de recurso y su relación documental con las seis páginas: llegada 1, camisa 4, vástago 4, tapa 2, pistón 2. Separar 13 fotos de logos, firmas, esquemas y fragmentos. El cotejo de disposición documental hecho por el agente no sustituye revisión humana del defecto. Los esquemas no son fotos de daño.
- **IMG06**: el CSV representa las listas como JSON dentro de cada celda, con comillas correctas y UTF-8 con BOM para Excel. Debe reconstruir IDs, hashes, clases candidatas y etiquetas verificadas sin pérdida respecto del JSON. Nunca colocar texto de la fuente como fórmula sin protección; los campos directos potencialmente ejecutables se prefijan con apóstrofo y se documentan.
- **IMG07**: presets de brillo, contraste y escala de grises son propuestas de visualización no destructiva. El manifiesto no afirma detección de daños. Los archivos originales y copiados no se alteran; no se guardan imágenes filtradas como evidencia original.

## Uso

```powershell
python harness/build_rag_details.py
python harness/build_observation_dataset.py
python -m unittest discover -s harness -p 'test_observation_dataset.py' -v
```

El manifiesto guarda conteos, hashes de entradas/salidas, duplicados y presets. Repetir con las mismas entradas produce los mismos bytes. Las anotaciones generadas son regenerables; las futuras revisiones humanas deben guardarse aparte y unirse por `evidenceId`, sin editar estos archivos generados. Este trabajo no activa la observación automática ni declara que las clases candidatas sean datos de entrenamiento revisados.
