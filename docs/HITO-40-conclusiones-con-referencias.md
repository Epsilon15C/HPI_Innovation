# Hito 40 · Conclusiones con referencias

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R146](../specs/030-madurez-asistencia-segura.md). Continúa el objetivo completo de madurez.

## Uso

En **Repuestos y cierre → Conclusiones técnicas**, abrir **Sugerir conclusiones**. Elegir una pieza, revisar los literales y sus citas, marcar uno o varios y pulsar **Añadir selección**. La apertura busca y prepara una selección literal local; cambiar pieza o Buscar de nuevo son acciones explícitas. No hay nueva búsqueda al escribir o aplicar. Se conservan las conclusiones manuales, la escritura libre y las fotografías.

**Deshacer conclusiones añadidas** restaura lista y procedencia mientras ambas sigan iguales al resultado aplicado. Es una acción temporal de la ficha abierta; no se promete tras recargar. **Fuentes de conclusiones añadidas** vuelve a consultar las citas guardadas, sin regenerar texto. La asistencia permanece cerrada por defecto y funciona en pantalla estrecha. No es aprobación técnica.

Redactar con IA sólo aparece con configuración privada habilitada y exige otro clic. En esta validación permanece deshabilitado; no hubo llamadas reales a Jev ni OpenAI. La selección literal no usa tokens de un LLM.

## Contexto y persistencia

La base exacta de conclusiones se conserva dentro del contexto inmutable local para deduplicación y procedencia. El paquete y el proveedor reciben sólo su SHA-256, la pieza elegida, observación, recomendación y hasta tres referencias, con máximo de 6.000 bytes. La estimación de tokens por bytes es orientativa. No se incluyen el encabezado del cliente ni fotos, ni se copia la lista completa en cada metadato del informe.

El snapshot del informe guarda `appliedReportSuggestions` con párrafos seleccionados, IDs de contexto/propuesta/citas, modelo y huellas de listas anterior/posterior. Guardar valida la pertenencia y los valores contra registros inmutables, con revisión esperada, bloqueo de Finalizado y rollback existentes. Rechaza metadatos extra antes de la normalización del esquema. Las copias no heredan estos vínculos y la proyección del cliente no expone metadatos internos. Las ediciones posteriores conservan el antecedente; no se atribuyen automáticamente al proveedor.

La QA detectó una referencia general que nombraba Vástago al seleccionar Camisa. Recomendaciones y conclusiones ahora admiten los nombres de otras piezas del borrador para omitir referencias enteras con menciones explícitas. El alcance cambia las huellas y la caché; fuera del servidor sólo se envía su huella. La salida de una propuesta y su selección también se comprueban. Se conservan los contextos anteriores sin reescribirlos.

Este filtro compara palabras, acentos, alias separados por barra y plurales simples. Es conservador: puede omitir una mención válida de conjunto/contenedor y no detecta sinónimos implícitos. No demuestra que una referencia sea mecánicamente aplicable. Las fuentes recuperadas siguen pendientes de revisión humana.

## Validación

- Rojo de sección/base y aplicación ausentes, después rojo del alcance de pieza. Prueba nativa encontró también dos marcas de tiempo distintas que ocultaban Deshacer; rojo adicional y corrección para compartir la misma marca al aplicar/comprobar. Compatibilidad de recomendaciones anteriores conservada.
- **249/249 pruebas aprobadas** en `test-db/hpi_test` nuevo, tmpfs y retirado. API y tres entradas web compiladas en Docker. Se comprueban presupuesto, datos peligrosos antes de embeddings, duplicados, caché, citas, transporte HTTP simulado, base obsoleta, guardado/reapertura, adulteración, rollback, copia, cliente y fuente deshabilitada.
- **INF-000030 / OT 2325**: la búsqueda corregida omitió la mención ajena. Se eligió el literal «Se requiere Bruñido de cilindro.», se deshizo y volvió a aplicar; **V13** guardada/reabierta desde Guardados conserva texto y fuente OT 2129, página 6. Sólo cambiaron conclusiones y procedencia; todos los demás campos son idénticos. No se reclasificó ni se creó una entrega.
- Escritorio y **391 px**: panel de 304 px con scrollWidth 304, documento de 376 px, selección múltiple y cambio de pieza sin conservar marcas anteriores. Sin errores/advertencias de consola observados en el recorrido final. Sesión/pestaña QA cerradas y viewport restablecido.
- **ARC-000030 Word / ARC-000031 PDF**, V13, descargados y hashes/tamaños cotejados con PostgreSQL. Nueve páginas cada uno, todas renderizadas e inspeccionadas. Word: 166 nodos de texto, 22 tablas, sin protección de edición y 18 medios con hashes idénticos al documento anterior, incluidas 13 fotos. Conclusión completa en la última hoja. Renderer Documents/LibreOffice sin red; no se probó Microsoft Word. El PDF de la app continúa compuesto por imágenes, sin texto seleccionable; no afirmar igualdad visual completa entre Word y PDF ni cotejo integral de campos auxiliares.
- **V14** restaura por API autenticada/CAS el contenido original exacto, SHA-256 `b0d0e4411691d7cb225ee7d303fdddf51c74871c59dc9d89d8c262f8160b1aea`. La app reabre cero conclusiones y nueve trabajos. V13 y sus archivos se conservan.
- **39/47 tablas** mantienen huella completa. En las ocho afectadas, todas las filas previas coinciden con el respaldo previo restaurado al excluir sólo las adiciones QA identificadas y la fila actual restaurada. Incrementos: seis contextos, cuatro propuestas, dos versiones, dos muestras, cuatro eventos, doce vínculos de clasificación y dos archivos. Se conserva la consulta inicial que permitió descubrir el fallo. Secuencias: archivos 29→31 e informes 41→43 por INSERT con conflicto; no se crearon informes. Las otras cinco secuencias permanecen iguales.
- Respaldo final `delivery-20261025-055358` restaurado en tmpfs con **47 tablas/7 secuencias idénticas**, dump SHA-256 `a05cc25fe97cb319374129d9ce6f676ccf1485fea422b89d3059448d13d0f67a`. Comparación de filas antiguas contra `delivery-20261025-053230`. Sin ERROR/FATAL observados en la ventana de logs. API/worker `e0bf41017a18`, web `99b67dc36545` activos localmente; sin despliegue externo.

Pruebas, JSON, fotografías, credenciales, capturas, archivos y respaldos permanecen fuera de Git en `.local/validation/conclusion-*` y `.local/backups/`.

## Jev y alternativa OpenAI

Reconsultado el 25-10-2026 a partir de la aclaración de Bryan: **Jev de TypeSafe**, no JEPA. El [catálogo de TypeSafe](https://docs.typesafe.ai/models) identifica `jev-1.14.0` como la versión más reciente. [Noul](https://docs.typesafe.ai/primitives/noul) devuelve la probabilidad de una condición; [Choice/Score](https://docs.typesafe.ai/confidence) añaden distribuciones y confianza derivada. [OpenAI Decisions](https://developers.openai.com/api/docs/guides/decisions) documenta `/v1/decisions` con `gpt-6-luna` y preguntas Predicate/Choice/Score. Acceso propio y resultados reales sin comprobar.

Para combinar trabajo menor y trabajo requerido convienen preguntas independientes por nivel, como los adaptadores de R136; una elección exclusiva perdería la mezcla. Un porcentaje del proveedor no es el porcentaje de aciertos demostrado en HPI. La similitud local, probabilidad y confianza permanecen separadas.

El filtro de instrucciones es otra decisión: guarda local antes de red, pregunta remota separada, salida validada y abstención. El [ejemplo de guardas de TypeSafe](https://docs.typesafe.ai/cookbooks/llm_guardrails) explica el patrón; sus resultados publicados usan caché de Jev 1.12, no son una medición propia de 1.14. [OpenAI recomienda defensa en capas y evaluaciones](https://developers.openai.com/api/docs/guides/agent-builder-safety). Ningún detector ni el mismo proveedor como clasificador/guarda se presenta como infalible o independiente.

Siguiente: ampliar evaluación de recuperación/calidad con casos no usados, etiquetas técnicas independientes y abstención; preparar una comparación real de Jev/OpenAI sólo con cuenta/configuración/transferencia identificadas. Continúan calibración humana, otras secciones RAG/generación, cotejo auxiliar Word/PDF, operación y los demás frentes del objetivo completo. La guarda local v2 conserva sus ensayos y omisiones conocidas; no se reajustó con estos casos.
