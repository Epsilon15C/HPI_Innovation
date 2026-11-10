# Detalles literales para RAG local · versión 1

Pedido de Bryan: 19-10-2026, America/Lima. Este contrato prepara los JSON del frente verde. Conserva el texto documental como datos; no interpreta instrucciones encontradas en informes ni activa servicios o modelos.

## Entrada y salida

`harness/build_rag_details.py` lee `.local/data/seed.json`, `.local/data/corpus-green-v1.json` y los PDF privados en `.local/data/originals/`. Comprueba identidad por SHA-256, páginas y equivalencia del corpus existente antes de escribir. Una entrada alterada o una referencia fuera de rango detiene la construcción.

Produce `.local/data/rag/details-v1.json` y `.local/data/rag/manifest-v1.json`. Son archivos privados, excluidos de Git y Docker. El esquema público es [rag-details.schema.json](rag-details.schema.json). Una segunda ejecución con las mismas entradas debe producir los mismos bytes; no se añaden fechas variables ni se usan nombres de OT como identificadores únicos de documento.

## Reglas comprobables

- **RAG01**: conservar todos los documentos, las páginas completas y los 471 bloques iniciales, sin normalizar su texto, puntuación, negaciones, unidades ni guiones. Cada detalle incluye archivo, fuente, SHA-256 del PDF y de la página, página y offsets. `literalText == page.text[startOffset:endOffset]` debe cumplirse exactamente.
- **RAG02**: los offsets son índices de puntos de código Unicode, como en Python, con inicio incluido y fin excluido. No son bytes ni índices UTF-16 de JavaScript. Un consumidor TypeScript debe usar `Array.from(text).slice(start, end).join('')` cuando encuentre caracteres fuera del plano básico.
- **RAG03**: clasificar sólo por encabezado literal: comentarios, recomendaciones, comentarios/recomendaciones, maquinados/recuperaciones o conclusiones. Añadir encabezados singulares `MAQUINADO Y RECUPERACIONES`, omitidos por el extractor inicial, con offsets nuevos y procedencia explícita. No deducir estado técnico, trabajo ejecutado, tolerancia o conformidad. Los límites heredados del extractor permanecen visibles: un bloque puede contener pie u otra sección y exige revisión humana.
- **RAG04**: `sourceData` contiene datos fuente y `proposals` empieza vacío. `evaluationPlan` es una **propuesta** de partición, separada de la fuente. Todo detalle permanece `pendiente_revision`; no se crea una respuesta de modelo ni una referencia humana ficticia.
- **RAG05**: agrupar documentos que compartan cualquier OT detectada en encabezado o nombre de archivo, de forma transitiva. Una discrepancia entre ambas se conserva y une ambos grupos; no elegir una OT silenciosamente. Todas las páginas y detalles del grupo reciben la misma partición propuesta. Sin OT, agrupar por hash del documento. Una OT puede contener varios documentos; nunca dividir esos documentos entre entrenamiento, validación y prueba.
- **RAG06**: asignar partición de forma determinista a partir del hash de la clave del grupo: 70 % entrenamiento, 15 % validación, 15 % prueba como regla aproximada por grupo, sin prometer esos porcentajes exactos en este corpus pequeño. Para evaluar recuperación se excluye del índice de entrenamiento el grupo completo de la pregunta; separar también futuras revisiones del mismo documento.
- **RAG07**: rechazar IDs duplicados, páginas ausentes, hash contradictorio, texto/offsets alterados y corpus distinto entre las dos entradas. No conectar Gemini, embeddings, ERP, redes ni servicios externos.

## Ejecución y comprobación

Desde la raíz del clon, con Python 3.10 o posterior:

```powershell
python harness/build_rag_details.py
python -m unittest discover -s harness -p 'test_rag_details.py' -v
```

La construcción usa sólo la biblioteca estándar. Las pruebas usan datos sintéticos, negaciones y caracteres Unicode, y prueban la agrupación transitiva por OT. El manifiesto incluye hashes de entradas/salidas, conteos, distribución por categoría/partición y advertencias de extracción. Los datos reales se cotejan contra sus páginas antes de escribir. El JSON no incorpora imágenes binarias; mantiene las referencias y hashes de la semilla en el inventario de fuentes.

## Límites

La partición es un plan para evaluación, no un modelo entrenado. Encabezados detectados no equivalen a etiquetas técnicas revisadas. No hay búsqueda semántica, embeddings, generación ni evaluación de modelos ejecutada. Los textos pueden contener datos empresariales y personales: conservarlos en `.local/`. El pipeline conserva literalmente los bloques iniciales y añade sólo encabezados omitidos; no corrige redacción del original ni certifica reparaciones.
