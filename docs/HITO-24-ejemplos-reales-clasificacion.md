# Hito 24 · Ejemplos reales y repetición de OT 2323/2328

24-10-2026, America/Lima. Implementado y validado localmente en `codex/flujo-informes-local`. Contrato [R127](../specs/029-clasificacion-semantica.md). Sin despliegue externo ni fusión.

## Resultado

Configuración 2 activa en PostgreSQL: 50 ejemplos, los 10 iniciales conservados y 40 citas nuevas de 19 documentos originales. Cada incorporación conserva documento/ID, SHA-256, página, cita y revisión pendiente. Los documentos fuente de las OT 2323 y 2328 no aportaron ejemplos. Las 40 incorporaciones se cotejaron contra `source_pages`; se excluyeron fragmentos con encabezados ajenos.

Motor `semantic-local-v1`, E5 multilingual-small q8 local, perfil `64653a833c9d8fcb0cfb4a3d07f0f8ddc2b4824c412c60e9c00a7b3a5eeb675e`, umbral 0,82 y margen 0,025 sin cambios. Los ejemplos se vectorizan por el servicio local en cada ejecución; sus citas no participan en el embedding. No hay reglas por OT, cliente o ID ni asignaciones nuevas en React.

Las etiquetas añadidas son propuestas: limpieza/pulido/bruñido mínimo y reposición de accesorios o repaso de rosca como trabajo menor; fabricación/cromado/recuperación con rellenado, barrenado, maquinado o rectificado como requiere trabajo. Necesitan revisión técnica: la magnitud real no se deduce con certeza de la acción escrita. Los dos ejemplos verdes iniciales siguen siendo criterios genéricos, no nuevas citas verificadas.

| Caso | Configuración 1 | Configuración 2 | Revisión nueva |
|---|---|---|---|
| OT 2323 / INF-000010 | 4 piezas y 2 puntos pendientes | Camisa/vástago amarillo + rojo; tapa/pistón amarillo; ambos puntos amarillo + rojo | V10 |
| OT 2328 / INF-000011 | 4 piezas y 2 puntos pendientes | Camisa/tapa amarillo + rojo; vástago rojo; pistón amarillo; ambos puntos amarillo + rojo | V8 |

Cobertura observada: 8/8 componentes y 4/4 puntos frente a 0/8 y 0/4 completos con configuración 1. Se aceptaron las 23 cláusulas de recomendación de los componentes (9 + 14); los puntos heredan esas recomendaciones y conservan su observación/foto propia. Seis cláusulas coinciden literalmente con ejemplos de otros documentos al normalizar espacios, punto final y mayúsculas. Es cobertura de estos textos, **no exactitud, diagnóstico, validación experta ni prueba de generalización**. No se entrenaron parámetros del modelo. El menor margen observado fue 0,03023, cercano al mínimo 0,025; las propuestas deben revisarse.

## Persistencia y consulta

Dos ejecuciones nuevas con configuración 2, entrada/hash, perfil y evidencia por cláusula. Vínculos a revisiones 9/10 de OT 2323 y 7/8 de OT 2328; guardado y Finalizado realizados desde UI. Las tablas `work_classification_configs`, `work_classification_runs` y `work_classification_report_links` conservan la trazabilidad. Las entregas anteriores siguen disponibles.

Trabajador desconectado antes de consultar el cliente. Búsqueda por cada OT, apertura de entrega nueva, selección de sus dos puntos y recarga con la misma selección: texto/estado idénticos. Camisa/vástago en 2323 y camisa/tapa en 2328 muestran sus fotos propias y franjas. Separación inicial 0; consulta de sólo lectura. Consola observada sin errores, con cuatro advertencias heredadas `Three.Clock`.

Comparación de JSON antes/después eliminando únicamente `workClassificationRunId`, `workAssessment` y `workAssessments`: igualdad completa de todos los demás campos. Conservados textos, 26 fotos de componentes más llegada de OT 2328, cotas, posiciones de cuatro puntos, asociaciones fotográficas y recetas. No se corrigieron erratas del documento fuente en esta prueba.

PDF descargados desde el panel y comparados con los bytes archivados en PostgreSQL:

| Archivo | Bytes | SHA-256 |
|---|---:|---|
| Informe_OT-2323_EV-2331_V10.pdf | 3.227.545 | cddf1afcd6ef3a1a2724033f52c2dbf97b553a1b89d907414fd19ef7aa2decb3 |
| Informe_OT-2328_EV-2332_V8.pdf | 3.802.162 | b823582a3caabb36f28f238833eda5ffb347d9701897827b3f0904d32c6de0a1 |

Esta comprobación prueba descarga e integridad; no se cambió la composición ni se repitió revisión visual de cada página PDF/Word.

## Reproducir una ampliación

Preparar en privado un JSON `{expectedVersion,config}`. Conservar motor, umbrales y ejemplos previos; cada ejemplo añadido incluye `id`, `level`, `text`, `reviewStatus: pendiente_revision` y `source: {id,sha256,page}`. Puede añadir nombre de archivo y referencia del fragmento como procedencia. El corpus real permanece excluido de Git.

```powershell
docker compose build api
docker compose run --rm --no-deps api node dist/local/work-classification-import.js /data/classifier-examples-v2.json
```

El archivo de esta prueba vive en `.local/data/classifier-examples-v2.json` y solicita versión activa 1: repetirlo ahora se rechaza porque la activa es 2. Para una ampliación posterior, exportar la configuración activa, conservarla y añadir citas nuevas con la versión esperada correcta. La herramienta comprueba cada cita contra la página/hash en PostgreSQL, bloquea cambios concurrentes y activa una versión nueva en una transacción. Un error revierte todo. No hay endpoint público de importación ni acceso del cliente a las citas internas.

TDD: rojo por módulo aún ausente en la suite, seguido de **170/170 aprobadas** en PostgreSQL efímero nuevo. R127 comprueba cita falsa, hash incorrecto, cambio de umbral, conservación de la versión anterior, activación atómica y versión esperada obsoleta. API compilada/activada en Docker; web sin cambios en este incremento.

Respaldos anterior `delivery-20261024-182229` y final `delivery-20261024-182814`, restaurados en base efímera: 40 tablas/7 secuencias idénticas a cada origen. El dump final incluye configuración, citas, ejecuciones, revisiones, fotos guardadas y PDF. Respaldar también los directorios privados de fuentes/modelos conforme a README.

Evidencia privada en `.local/validation/classifier-v2-*`: rojo/verde/build, activación, páginas fuente, ejecuciones/vínculos, igualdad de contenido, cobertura, descarga/hash, capturas y recarga del cliente. Corpus, manifiestos con documentos reales y enlaces de acceso fuera de Git.

Siguiente paso: revisión técnica de etiquetas propuestas y casos ambiguos antes de medir precisión con un conjunto etiquetado independiente. Ampliación y recorrido local solicitados comprobados; sin bloqueo técnico.
