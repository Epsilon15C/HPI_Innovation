# Hito 16 · Pool privado de casos fotográficos

24-10-2026, America/Lima. Rama `codex/flujo-informes-local`. Contrato [R112](../specs/024-pool-casos-fotograficos.md).

## Resultado local

30 fotografías distintas de 10 informes existentes, seleccionadas tras revisar 156 candidatas. Cinco grupos visuales: marcas/cavidades (7), rayas/surcos (10), textura/manchas (10), recubrimiento (2) y referencia/reflejos (1). Son rasgos visibles, no clases de daño confirmadas.

Galería: <http://127.0.0.1:5183/api/local/inspection-cases/gallery>. Filtros por OT, rasgo, herramienta y búsqueda. Comparar abre original con zona marcada, zona sin filtro y detalle. Receta JSON, PNG y original descargables; procedencia/parámetros y texto literal de página plegables. El texto de la página no se atribuye automáticamente a la fotografía.

Los casos viven en `.local/data/inspection-cases/v1/`. Cada `CASO-NNN` contiene `original.jpg`, `overview.jpg`, `zone.png`, `detail.png`, `comparison.jpg` y `recipe.json`. El manifiesto añade fuente/página/OT/hashes, dimensiones, giro, región normalizada, limitación y estado de revisión técnica pendiente. CSV y JSONL permiten ampliar el corpus. La selección manual está en el archivo privado hermano `selection-v1.json`.

Los originales conservan los bytes del corpus. Los detalles tienen entre 138–632 px de ancho y 110–406 px de alto; no se ha creado resolución nueva. El filtro usa una copia orientada de hasta 1600 px, con el mismo `applyPhotoRecipe` TypeScript de la app. Pillow 12.3.0 sólo decodifica, orienta, recorta para presentación y codifica las salidas. No se ejecutaron modelos.

## Reproducción

Requiere los datos privados existentes, Python con las dependencias de `harness/requirements-seed.txt`, Docker e imagen `hpi-informes-local-api` compilada. En este equipo se utilizó el Python del runtime de Codex; no se modificó el Python del sistema. Ejecutar desde la raíz del clon, deteniéndose ante cualquier salida distinta de cero:

```powershell
python harness/build_inspection_pool.py prepare --selection .local/data/inspection-cases/selection-v1.json --work .local/data/inspection-cases/build
docker run --rm --network none --volume "${PWD}/harness:/harness:ro" --volume "${PWD}/shared:/shared:ro" --volume "${PWD}/.local/data/inspection-cases/build:/pool" hpi-informes-local-api node --import tsx /harness/render-inspection-pool.ts /pool/job.json
python harness/build_inspection_pool.py finish --selection .local/data/inspection-cases/selection-v1.json --work .local/data/inspection-cases/build --output .local/data/inspection-cases/v1
```

`prepare` comprueba procedencia, hashes PDF/imagen, duplicados y región antes de generar entradas RGBA privadas. El renderer valida las recetas completas y produce zona/detalle con el motor compartido. `finish` vuelve a comprobar las fuentes/selección, valida huellas del render, genera archivos y publica el manifiesto al final. El manifiesto registra hashes de la selección y del código del proceso. No se incluyen datos privados en la imagen Docker ni en Git.

Para añadir casos: copiar una entrada de la selección privada, asignar un ID nuevo y una evidencia distinta de `seed.json`, revisar la imagen, definir zona/receta y describir sólo lo visible. Conservar los hashes y la revisión técnica pendiente. No fabricar precios, diagnósticos ni etiquetas a partir de palabras del informe. La selección debe guardarse y respaldarse junto a `.local/data`; el repositorio sólo conserva el proceso.

## Comprobaciones

- TDD: dos fallos funcionales de rutas antes de implementarlas, cinco fallos de procedencia/duplicación/región antes del builder; verdes posteriores. La comprobación de descarga falló por cabecera ausente y quedó corregida con `Content-Disposition` en enlaces de descarga.
- Suite final en `test-db` nuevo/tmpfs: **148 aprobadas, cero fallos**. Cinco pruebas Python adicionales aprobadas. Las nuevas rutas se prueban sin PostgreSQL; rechazan casos/nombres ajenos, traversal y enlaces simbólicos fuera del pool. Sólo sirven archivos permitidos y no tienen operaciones de escritura.
- Dos ejecuciones independientes del pipeline: **184/184 archivos con SHA-256 idéntico**, incluido manifiesto. 180 huellas de recursos correctas; 30 originales iguales a los bytes del corpus; CSV/JSONL con 30 filas cada uno. 12 917 647 bytes en el pool publicado.
- Navegador real: OT/búsqueda/filtros combinados/vacío, comparación, originales y detalle. JSON/PNG/original y CSV descargados por la UI coinciden byte a byte con los archivos preparados. Escritorio y 391 px sin desbordamiento (documento 391/391, diálogo 336/336); tres imágenes del caso móvil cargadas, override retirado. Consola sin avisos ni errores.
- API/db saludables y web activo. **22 huellas SQL antes/después idénticas**, incluida la copia EV-2329; no se crearon ni editaron informes. Sin cambios en composición PDF/Word ni nueva prueba de escritorio Word. Logs de la ventana operativa sin errores nuevos.

Evidencia privada: `.local/validation/pool-*`, hojas de contacto/revisión y dos carpetas de render separadas. Las fotos, fuentes, selecciones y resultados quedan fuera de Git. El código y la especificación son portables; reproducir el corpus requiere su respaldo privado.

## Límite de la evaluación

La revisión visual local registra 20 detalles visibles, 9 casos de contraste limitado y 1 referencia de iluminación. Estas cifras describen la utilidad visual de las comparaciones, no sensibilidad, especificidad ni ausencia de daño. Los filtros pueden responder a textura, geometría, marcador, compresión, suciedad y reflejos. Todos los casos conservan `diagnosis: null` y revisión técnica pendiente. Un técnico debe confirmar las etiquetas antes de utilizarlas como verdad de referencia para entrenar o evaluar un detector.
