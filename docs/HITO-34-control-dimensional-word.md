# Hito 34 · Control dimensional editable en Word

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R139](../specs/030-madurez-asistencia-segura.md). El objetivo general de madurez permanece activo.

Checkpoint funcional `e3f4050`, publicado y verificado en la rama y el [PR #2](https://github.com/Epsilon15C/HPI_Innovation/pull/2), abierto en borrador y sin fusión. Las fuentes privadas y los archivos QA permanecen fuera del commit.

## Resultado y uso

En **Informes guardados → Ver y descargar → Descargar Word**, la hoja dimensional ahora contiene los cuatro esquemas originales: camisa y vástago a ancho completo, tapa principal y pistón juntos debajo. Los dibujos son imágenes separadas; las 32 cotas base, sus nombres y unidades son texto editable de Word. A1–A4 comparten fila. La hoja se conserva también cuando no hay lecturas.

El exportador usa los recortes locales del mismo formato empleado en el visor 2D. Si un esquema no carga, la descarga falla con un error; no sustituye el dibujo con otra foto. Las unidades vienen de la captura; no asigna unidades a datos históricos. Un literal que supera el ancho real de su celda lleva un asterisco y permanece completo en la continuación canónica. Los campos adicionales y las unidades también se conservan en esa continuación. Los cuerpos intermedios mantienen tablas propias según las etapas y tablas seleccionadas.

Se reconstruyen los bloques editables sobre las referencias de la geometría compartida; no se rasteriza la hoja completa ni se declara una copia pixel a pixel del PDF o de todas las casillas auxiliares de la plantilla. Las referencias adicionales con datos se exportan completas en continuación. El cotejo integral de esos campos auxiliares y de los demás apartados sigue dentro del objetivo general.

## Pruebas y documentos

- Rojo de negocio: la hoja sin lecturas carecía de bloques dimensionales. Verde final: **216/216 pruebas**, sobre PostgreSQL efímero nuevo, separado de la base de trabajo. Incluye unidades explícitas, cero, caracteres XML, textos largos, campos adicionales, etapas/capacidad y ausencia de mutación de la entrada.
- Primer render de la corrección: nueve páginas, porque tapa/pistón saltaron a otra hoja. La cuadrícula heredada alteraba el interlineado; se fijó el espacio de los párrafos dimensionales. El verificador offline falla sobre ese archivo y exige ocho páginas/cuatro bloques en una hoja sobre el corregido.
- Segunda regresión: una medida corta cabía en Word pero recibía el límite más estrecho del PDF. Rojo reproducido y corregido; el ancho Word descuenta etiqueta y márgenes. La prueba real final muestra `A4 125,3 mm` y `1/2 pulg` en sus celdas, sin mandarlas innecesariamente a continuación.

| Caso de exportación desde la app | Word | PDF | Comprobación |
|---|---|---|---|
| INF-000030, OT 2325, V10, sin lecturas | 8 páginas; 201 nodos de texto; 18 medios | 8 páginas | Cuatro esquemas en página 6; 13 fotos conservadas. |
| Mismo informe, captura temporal con medidas, unidades y tres etapas/dos cuerpos | 11 páginas; 289 nodos; 20 medios | 11 páginas | Hoja base en página 6, cuerpos en 7/8 y literal largo/unidades en 9. |

Las medidas del segundo caso son **entradas de QA, no mediciones de campo**. No se guardaron en PostgreSQL ni se entregaron a clientes. Las tablas y lecturas se retiraron después de la captura local; el navegador conserva un borrador sin lecturas con claves vacías, que no es una restauración byte a byte de V10. El lector de Guardados volvió a mostrar V10 y sus ocho páginas originales. Se detectó que Editar prioriza ese borrador local; falta una opción explícita para recuperar la versión del servidor conservando la copia anterior.

Se renderizaron y revisaron Word/PDF completos fuera de línea, con LibreOffice 7.4.7.2 y el renderer de Documents. Los PNG de las 13 fotos del Word coinciden por SHA-256 con la exportación previa; los esquemas se añaden aparte. El último ajuste sólo cambia el texto de la página dimensional: las otras diez páginas del caso multietapa conservan el texto renderizado anterior. No hubo errores/advertencias en la consola del recorrido final. Esto no es una prueba en Microsoft Word de escritorio ni una validación mecánica de las cotas.

## Conservación y reproducción

El informe guardado sigue en V10: fila, contenido/hash, fotos, colores, puntos y recetas idénticos antes/después. No cambia ninguna versión o entrega. Se añadieron sólo tres archivos y tres eventos: ARC-000025 conserva el primer Word de diagnóstico con nueve páginas, ARC-000026 el PDF de ocho y **ARC-000027 el Word corregido de ocho**. Los anteriores siguen inmutables. Tras cerrar la sesión QA, 44 tablas tienen huellas idénticas; las otras dos reproducen todas sus filas previas al excluir esos tres archivos/eventos nuevos. Sólo avanza la secuencia de archivos, 24→27.

Respaldos previo `delivery-20261025-022302` y final `delivery-20261025-023753` restaurados: 46 tablas/7 secuencias idénticas en cada caso. SHA-256 del último dump: `7589d9b3fb43848989bca074a6443d6fbf8fa4a51850d602e6839de40cacb330`. Evidencia privada en `.local/validation/dimword-*`; fuentes, fotos, documentos y respaldos fuera de Git. No se llamó a Jev/OpenAI ni se activó un proveedor externo.

El verificador opcional se construye con `docker build -f harness/Dockerfile.document-check -t hpi-document-check:local .`. Acepta `--expect-pages N`, `--expect-dimensional-sheet` y `--expect-text-file` junto a los argumentos anteriores. Ejecutarlo sin red, con entrada montada sólo para lectura, salida QA separada y `/tmp` efímero. No es un servicio de producción. API, trabajador y web se compilaron y activaron en Docker local.

Continúan recuperación explícita del guardado frente al borrador local, cotejo de campos auxiliares, revisión técnica del conjunto independiente, comparación/calibración real de clasificadores y guardas, otras secciones de generación, operación y análisis/3D del objetivo completo.
