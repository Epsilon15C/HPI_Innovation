# Hito 22 · Puntos por pieza y clasificación semántica local

24-10-2026, America/Lima. Rama `codex/flujo-informes-local`. [SDD R124–R125](../specs/029-clasificacion-semantica.md).

## Experiencia simplificada

Una sola lista de piezas; la pieza activa muestra sus puntos debajo como Punto 1/Punto 2, sin repetir el nombre completo ni una segunda lista global. La tapa sin puntos no muestra los de camisa o vástago. Se simplifican sólo las etiquetas repetidas, conservando nombres distintos e identidades de datos. Un clic en pieza o punto enfoca su geometría y abre su evidencia; Mostrar todas las piezas recupera el conjunto y las casillas permiten combinarlas. Se retira Sólo esta pieza como paso redundante. Contorno, fila y punto seleccionado conservan su realce y semáforo.

## Motor y PostgreSQL

Clasificar texto usa **multilingual-e5-small q8 local** (modelo/revisión fijados del servicio existente), no asignaciones por OT ni reglas de palabras en React. Compara cláusulas de recomendación con ejemplos configurados; usa observación cuando falta recomendación. Configuración inicial propuesta: similitud mínima 0,82 y margen mínimo 0,025. Pueden resultar varios niveles por objetivo; verde es exclusivo. Cualquier cláusula ambigua deja el objetivo pendiente. Más de 24 cláusulas o alguna de más de 1.500 caracteres queda sin clasificar, sin analizar sólo un prefijo silenciosamente. No se presentan similitudes como probabilidades.

La configuración se lee de PostgreSQL en cada ejecución. Sus ejemplos iniciales son criterios propuestos, pendientes de revisión técnica; no equivalen a un corpus industrial validado. La réplica de resultados no demuestra precisión general sobre daños nuevos.

Migración idempotente `170_work_classification.sql`:

- `work_classification_configs`: versiones y configuración activa, ejemplos/umbrales/procedencia. No contiene OT/clientes/IDs de informes. Cambiar criterios requiere insertar otra versión de datos y activar esa versión; el código lee los cambios sin modificaciones TypeScript.
- `work_classification_runs`: entrada literal/hash, informe, motor, perfil exacto del modelo, versión de configuración, resultados y ejemplos/similitudes por objetivo. Ejecuciones/error conservados, idempotencia para un resultado equivalente y fuentes históricas inmutables.
- `work_classification_report_links`: vínculo entre ejecución e informe/revisión y niveles efectivamente guardados. Texto obsoleto devuelve 409 y revierte el guardado; las correcciones manuales retiran el vínculo automático del borrador.

La acción aplica el resultado al borrador y Guardar lo persiste. Funciona con un informe nuevo. Si cambia el texto durante la petición o se cierra el visor, no se aplica una respuesta tardía; se conservan cambios visuales/fotográficos simultáneos. Sin motor, se conserva el borrador y se permite reintentar. Cliente de sólo lectura; el clasificador no modifica entregas ya archivadas. Los metadatos internos de ejecución no se proyectan al cliente.

## Comprobación real y replicación

**INF-000009 / OT 2321**: nueva V7 guardada y V8 finalizada desde UI. Su texto produjo amarillo para camisa/tapa/pistón por bruñido, limpieza o pulido, y rojo para vástago por Fabricar vástago. Los tres puntos conservaron fotos/recetas y recibieron niveles desde sus textos/recomendaciones disponibles. Los valores manuales de prueba V5 permanecen en su entrega histórica; no se trasladaron como resultados semánticos.

Se creó además una copia nueva con la misma fuente real, **INF-000014 V1**, Borrador, identificada como réplica QA. Clasificar texto generó otra ejecución para su nuevo ID; guardar creó su vínculo propio. PostgreSQL confirmó resultados idénticos, con ejecuciones distintas, sin añadir casos por nombre/OT al código. No se entregó esa réplica al cliente.

Cliente sin sesión de trabajador: abrir V8 desde su panel, recargar, seleccionar tapa/camisa/punto, revisar foto/observación y descargar PDF. Tapa queda sola y sin puntos ajenos; camisa presenta sus dos puntos y destaca el elegido. Móvil 391 px: ancho 391, sin desbordamiento, sin lista global antigua. Separación inicial 0 y cliente sin edición conservados.

## Validación y conservación

- TDD rojo real: endpoint ausente/404. Suite final **168 aprobadas, cero fallos**, con PostgreSQL efímero nuevo. Configuración dinámica, otro informe/OT, combinación, ambigüedad parcial, vacío, inválidos, guardado/vínculo, revisión obsoleta, perfil cambiado y fallo del modelo incluidos.
- La prueba con embeddings reales detectó límite de ocho textos por lote del vectorizador; se corrigieron ambos lotes y se añadió el contrato al doble de prueba. No se aplicaron resultados al fallar; el error previo queda como ejecución fallida trazable. Compilan API y tres entradas web en Docker; Nginx válido.
- Comparación PostgreSQL V2/V8: contenido igual al excluir nombre de comprobación, campos de semáforo y referencia de clasificación. Se conservan 15 fotos, 3 puntos, 4 recetas, medidas, observaciones y recomendaciones. Versiones/archivos anteriores intactos.
- PDF `Informe_OT-2321_EV-2330_V8.pdf`, lector de 8 hojas; 3.392.688 bytes descargados desde el cliente y SHA-256 idéntico al archivo: `cf7d36f21220c426143988918b0ed1be88e84880ccc2b41660541f5c48ef0a68`.
- Antes de migrar: respaldo `delivery-20261024-161008`, 37 tablas/6 secuencias restauradas. Después: `delivery-20261024-162333`, 40 tablas/7 secuencias restauradas e idénticas al origen de ese respaldo. Las tres tablas nuevas corresponden al clasificador.

Evidencia privada en `.local/validation/semantic-*` y `grouped-*`; fotos, fuentes, PDF, credenciales y enlaces privados fuera de Git. Todo local/Docker, sin despliegue externo ni aprobación técnica. No se entrena un modelo ni se evalúa precisión industrial en este incremento.

## Siguiente adaptación

El SDD define la salida común para un adaptador de visión/LLM/multimodal. OpenAI Responses API permite texto e imagen y Structured Outputs admite un JSON Schema de salida; fuentes oficiales enlazadas en el SDD. No se activó una API externa ni se enviaron los informes. El término «jev» queda pendiente de identificar antes de seleccionar una tecnología concreta.
