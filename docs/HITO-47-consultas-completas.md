# Hito 47 · Consultas completas por partes

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R153](../specs/030-madurez-asistencia-segura.md). El objetivo completo continúa activo.

## Resultado

Las nuevas consultas de sección conservan el texto completo de pieza, observación y recomendación de base de conclusiones. Se elimina el corte a 1.000 caracteres. El vectorizador local planifica con el tokenizador E5 fijado, incluidos prefijo y tokens especiales: hasta ocho partes de 512 tokens, con cobertura exacta y límites Unicode válidos. Comprueba todas las partes antes de inferir; si excede el límite, responde 422 sin truncar ni producir un lote parcial.

Cada candidato se compara con todas las partes. Se conserva la mejor combinación coseno + 0,15 de rango léxico, con desempate por distancia/posición/UUID. El texto léxico por parte se deduplica, sin cortar a 80 palabras. La similitud corresponde a la parte ganadora y ésta se reproduce con los vectores, consultas y ranking conservados. Tomar el mejor valor de varias partes puede aumentar las coincidencias: el resultado no es una probabilidad calibrada ni una medida de precisión técnica.

El recibo `cosine-lexical-segments-v1` conserva texto, rangos, tokens, vectores y política. Repetición y descarga verifican cobertura/perfil/límites/huellas. La ruta anterior `cosine-lexical-v1` conserva su comportamiento para los recibos históricos. Los clientes programáticos sin planificación sólo conservan esa compatibilidad hasta 1.000 caracteres; para textos largos se exige capacidad explícita.

El paquete de generación mantiene **6.000 bytes y tres referencias como máximo**. Los vectores y tokens de consulta permanecen fuera de él. En **Administración → Probar búsqueda → Desde informe → Datos de la consulta** se muestran partes y tokens del vectorizador, separados del presupuesto en bytes. No se añaden formularios ni confirmaciones.

## Pruebas y evidencia

- Rojo de cola ausente tras el carácter 1.000; rojo adicional de perfil ausente que producía error interno. **293/293 pruebas** de dominio/API/datos verdes en `hpi_test` tmpfs nuevo/retirado. Referencia recuperada sólo por la parte posterior, guardas y presupuesto antes de cualquier modelo, cobertura/rangos/tokens/perfil alterados sin guardar, recibos manipulados rechazados, cliente heredado explícito, repetición sin modelos y desempate de parte/UUID/paridad de una parte cubiertos. Los vectores/tokenizador de esos fixtures son controlados; no prueban aptitud técnica del modelo.
- **Cuatro pruebas del planificador** en la imagen activa: texto corto intacto, Unicode/espacios/negaciones sin pérdida, exceso de ocho partes antes de inferir y planificación completa previa a inferencia. API, vectorizador y tres entradas web compilados en Docker.
- Prueba del **tokenizador y E5 reales**, con entrada larga sintética y candidatos de una descarga privada: **3.555 caracteres**, dos partes de **512 y 317 tokens**; **829 tokens locales** en total. Cobertura exacta, ranking repetido y paquete de **5.882 bytes/dos referencias**. No se guardó informe/contexto/índice para esta prueba. Herramienta `harness/check-query-vectorizer.mjs`: clasificación de la entrada como fixture explícita. Lee un pasaje actual sólo para compatibilidad del encoder; el ranking usa la captura congelada.
- Consulta corta contra ambas rutas y contra su vector histórico: diferencia cero. Pasaje ya indexado contra la nueva ruta passage: diferencia Float32 cero. No se reindexó ni modificó el corpus.
- QA nativa **OT 2328 / INF-000011 / V8**, Camisa/Conclusiones: consulta real completa de **418 caracteres, una parte/124 tokens del vectorizador**, 207 candidatos y tres referencias; paquete **3.543 bytes**. Se guardó únicamente el contexto de búsqueda y su índice. Repetición por UI y archivo, recarga/reapertura desde historial y descarga repetida con bytes idénticos. Informe y versión sin editar.
- Repetición v1 histórica y v2 nueva en la imagen final, sin modelos ni corpus actual; auditoría de tres contextos/tres índices/875 candidatos sin fallos. Escritorio/391 px sin desborde (1265/1265 y 376/376), un bloque/control y consola final sin advertencias/errores observados. Capturas privadas inspeccionadas; sesión/pestaña QA cerradas y viewport restablecido.

Los textos guardados inspeccionados alcanzaban **399 caracteres entre observación y recomendación**; por eso el caso largo es un fixture y el ensayo nativo usa un informe real más corto. No se presenta el fixture como informe de campo ni se añadieron etiquetas técnicas.

## Conservación y operación

**48/50 tablas y siete secuencias idénticas** al inicio. Sólo `rag_contexts` 61→62 y `rag_retrieval_indexes` 2→3; todas sus filas anteriores mantienen su huella exacta. Informes/versiones, fotos, archivos, valoraciones, clasificaciones, conjuntos anteriores, corpus/vectores de trabajo, aprendizaje y entregas intactos. Sin nuevas tablas ni migraciones.

Respaldo `delivery-20261025-090643` restaurado en `restore-db/hpi_restore_check` tmpfs: **50 tablas/siete secuencias idénticas**, dump SHA-256 `9a6ea43ff4f09b0b1720b7f74d6e6b7812d325ea138a36ef5072af4df9fb98d0`. Bases temporales retiradas; sin ERROR/FATAL observados en la ventana revisada de 30 minutos. API/worker `a288e97fedb6`, web `fa776746cae4`, vectorizador `c0e79152f7ec`, sólo localhost. Datos/evidencia/credenciales/respaldos en `.local/`, excluidos de Git y de las capas de construcción Docker; copias temporales de validación dentro del contenedor son efímeras.

Repetición privada del ensayo del modelo, desde la raíz del repositorio y con una descarga v1 propia como referencia de compatibilidad:

```powershell
docker compose cp .local/validation/r152-ot2349.json api:/tmp/hpi-historic.json
Get-Content harness/check-query-vectorizer.mjs -Raw | docker compose exec -T api node --input-type=module - /tmp/hpi-historic.json
```

## Límites y siguiente paso

Se conserva el límite explícito anterior de la búsqueda libre y los tamaños de captura de cada campo. Consultas que excedan ocho partes o el presupuesto de contexto se rechazan de forma visible. La división no demuestra que un modelo interprete correctamente negaciones entre partes; hace falta revisión técnica/evaluación de pertinencia. La repetición comprueba reproducibilidad, no aprobación mecánica.

No se activaron Jev/OpenAI ni se midieron tokens de generación de sus APIs. No se cambió el compositor ni se exportó otro Word/PDF. Siguiente: ampliar recuperación/generación útil en otras secciones del informe, conservando citas, aplicación explícita y Deshacer. Mantener revisión técnica/calibración y comparación real de proveedores, UX, análisis/3D y operación dentro del objetivo completo.
