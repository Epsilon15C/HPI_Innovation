# R112 · Pool privado de casos fotográficos

Pedido de Bryan, 24-10-2026, America/Lima: trabajar más imágenes reales para reunir casos tras el realce específico R111.

## Contrato previo

- Preparar al menos 20 casos con fotografías distintas de varios informes existentes. Seleccionar manualmente una zona que contenga el rasgo visible; no asignar diagnósticos por texto ni tratar el resultado de un filtro como verdad de daño.
- Por caso: identificador estable, OT, nombre/ID/SHA-256 de fuente, página, ID/ruta/SHA-256/dimensiones de imagen original, orientación, zona normalizada, rasgo visual, limitación y revisión técnica pendiente. El contexto literal de la página se conserva separado de la descripción visual; no se atribuye automáticamente a una foto.
- Mantener los bytes de imagen originales. Usar el mismo motor TypeScript `applyPhotoRecipe` de la app sobre una copia orientada y limitada a 1600 px. Exportar zona sin filtro, detalle filtrado, receta JSON y comparación. No ampliar la resolución nativa para fingir información nueva.
- Manifest JSON, CSV y JSONL privados para ampliar el pool y automatizar futuras comparaciones. Deduplicar originales por SHA-256; varias recetas de una foto no cuentan como casos distintos. Recetas deterministas y huellas de salidas para reproducir/verificar.
- Galería local de lectura con original/zona/detalle, selección de caso, filtro por rasgo/OT/herramienta y descarga de receta. Diseño adaptativo, textos breves y procedencia consultable. No añade otra etapa al formulario ni modifica informes guardados.
- Datos en `.local/data/inspection-cases/v1/`, fuera de Git/capas Docker. La API sirve sólo manifiesto, galería y archivos de casos con nombres permitidos; no admite rutas arbitrarias. Ausencia del pool responde 404 con mensaje legible.

## Aceptación TDD y verificación

- Pruebas rojas/verdes para la lectura del pool y rechazo de nombres/rutas ajenos. No requiere PostgreSQL para esas rutas ni escribe en la BD.
- Pipeline verifica hash de fuente/imagen y receta; corta antes de publicar si falta procedencia, se repite una foto o falla el motor. La repetición produce los mismos hashes de archivos y no modifica fuentes.
- Revisión visual de casos de distintos tamaños/rasgos, incluyendo límites de filtros. Galería comprobada en navegador de escritorio y móvil; sin convertir la revisión visual en medición de sensibilidad/especificidad.

Fuera de este incremento: clasificación automática, dataset etiquetado por experto, entrenamiento, nuevas emisiones de informes, publicación externa y portal de clientes.
