# Hito 23 · Prueba semántica con otras OT reales

24-10-2026, America/Lima. Rama `codex/flujo-informes-local`. Bryan pidió clasificar textos distintos de informes reales, guardar y reabrir las entregas del cliente para verificar estados y puntos propios. [SDD y corrección R126](../specs/029-clasificacion-semantica.md).

## Resultado observado

La persistencia y la separación de evidencia por pieza se comprobaron. La configuración semántica inicial **no tuvo cobertura suficiente** para asignar niveles a todos los textos de estos informes. No se modificaron sus diez ejemplos, umbrales ni perfil para forzar colores.

| Caso | Entrega comprobada | Resultado del clasificador | Puntos manuales |
|---|---|---|---|
| OT 2323 / INF-000010 | V7 | 4 componentes y 2 puntos Sin clasificar | Camisa / Vástago |
| OT 2328 / INF-000011 | V5 | 4 componentes y 2 puntos Sin clasificar | Camisa / Tapa principal |
| OT 2321 / INF-000009, control anterior | V8 existente, sin modificar | Amarillo y rojo conservados | Punto 1 de camisa amarillo; punto 3 de vástago rojo |

Los dos informes nuevos incluyen recomendaciones distintas: rellenado/barrenado, pulido de alojamientos, cromado, maquinado y rectificado de roscas. El modelo reconoció algunas cláusulas como Bruñido mínimo y Fabricar vástago, pero el resto no superó los criterios de separación. La política vigente exige resolver toda la recomendación y deja el objetivo pendiente si alguna cláusula es ambigua. Los 12 objetivos pendientes son abstenciones, no aprobaciones ni clasificaciones verificadas. Esta prueba no demuestra precisión industrial ni generalización satisfactoria.

## Recorrido real

Ambos informes ya estaban guardados desde sus fuentes reales y entregados al mismo cliente, San Martin. Se conservaron las versiones anteriores y se reabrieron para editar. No tenían puntos manuales: se añadieron dos por informe mediante clic sobre el esquema y se vinculó una fotografía existente de su propia pieza. La observación del punto hereda el texto literal del componente; no se inventó un diagnóstico ni una coordenada física exacta. Sus anclajes son referencias esquemáticas aproximadas.

Se ejecutó Clasificar texto, se esperó el resultado y se guardó el vínculo a la ejecución PostgreSQL. Se finalizaron las revisiones y se generaron nuevas entregas/PDF para el panel existente. No se introdujeron estados manuales para la prueba.

Con la sesión del trabajador cerrada, se buscó cada OT y se abrió la entrega nueva en el cliente. Se seleccionaron ambos puntos de cada informe y se recargó la página. Estado, fotografía y observación del punto seleccionado coincidieron antes/después. Vástago de 2323 sólo muestra su Punto 2; tapa de 2328 sólo muestra su Punto 2. Cliente sin controles de clasificación, visor en 3D y sin errores de consola observados; siete avisos heredados Three.Clock registrados. El control OT 2321 conservó rojo y amarillo tras recarga, lo que distingue la falta de cobertura semántica de una pérdida de colores al guardar.

## Fallo encontrado y corregido

Al crear el primer punto, la referencia general de la pieza era sustituida por la del punto. Durante un fotograma, los anclajes anteriores podían contener el ID retirado y AssemblyAnnotations accedía a una referencia inexistente. El visor caía a 2D.

R126 filtra inmediatamente anclajes contra las referencias y piezas visibles actuales antes de componer etiquetas. TDD rojo real por etiqueta retirada → verde **169/169** en PostgreSQL efímero nuevo. Casos de sustitución, anclaje nuevo y ocultación incluidos. API y tres entradas web compilan en Docker. Se comprobó la nueva compilación y se repitió creación/guardado de puntos sin caída de WebGL. Se conserva el error previo como evidencia; no se ocultó para declarar la prueba verde.

## Conservación y archivos

Los textos, lecturas y bytes de las 26 fotos de componentes más la foto de llegada de 2328 se conservaron. La comparación estricta detectó además metadatos añadidos por el editor: snapshot del cliente existente sin nuevos atributos, nombre marcado como escrito y rotation explícita en fotos con modo auto. Se documentaron esas diferencias; la comparación técnica, excluyendo sólo esas normalizaciones y los cambios autorizados de nombre QA/clasificación/referencias, dio igualdad en ambas OT. No se afirma igualdad literal de todos los JSON.

- OT 2323: `Informe_OT-2323_EV-2331_V7.pdf`, 3.227.589 bytes; SHA-256 descargado/archivado idéntico `829d4c57b32c6a9462e7d7e57d75f5dc2bc77156dabe97903bdcb9447b17fe53`.
- OT 2328: `Informe_OT-2328_EV-2332_V5.pdf`, 3.802.260 bytes; SHA-256 descargado/archivado idéntico `2d33cac1a617f2bcb2c86709ec5ffb6e81748abef93cc328a1fabbb9d1cec5e6`.
- Configuración PostgreSQL con huella idéntica antes/después. Ejecuciones y vínculos a las revisiones finales comprobados. Todas las fotos de cada punto pertenecen a su pieza.
- Respaldos previo `delivery-20261024-173434` y final `delivery-20261024-174932`: restauración aislada en tmpfs, 40 tablas y 7 secuencias idénticas al origen de cada respaldo. Versiones y entregas anteriores intactas.

Evidencia privada en `.local/validation/other-*`, `semantic-other-*` y `.local/backups/`. Fotos, textos completos, PDF, credenciales y enlaces de acceso permanecen fuera de Git. No se conectó una API externa, no se entrenó un modelo ni se desplegó fuera de localhost.

Siguiente trabajo necesario para mejorar cobertura: ampliar y validar ejemplos de estos tipos de trabajo y evaluar nuevamente los informes; no se hizo ese ajuste dentro de esta prueba. La conservación de estados/puntos está comprobada y la cobertura semántica sigue pendiente.
