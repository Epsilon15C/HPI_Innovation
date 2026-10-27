# Hito 20 · Apartados vacíos, flechas 3D y semáforo

24-10-2026, America/Lima (UTC−05:00). Rama `codex/flujo-informes-local`. [SDD R120–R122](../specs/028-apartados-vacios-referencias-3d.md). Pedidos de Bryan: omitir llegada sin foto y conclusiones vacías, probar PDF de nuevo; abrir el visor con separación mínima, añadir flechas aproximadas hacia piezas/puntos y documentar/aplicar semáforo con etiquetas.

## Presentación y PDF

La composición omite la llegada si falta una foto con URL no vacía, incluido un comentario largo que antes podía provocar continuación. La portada conserva datos generales, componente, máquina y pie; se ocultan título y recuadro ya dibujados en el fondo de la plantilla. Los datos del editor permanecen intactos. Con fotografía se conserva la llegada.

Conclusiones vacías o sólo con espacios no generan título, recuadro ni hoja, incluso con maquinado largo. Conclusiones reales siguen R94: compartir si maquinado ocupa hasta media hoja y continuar conservando texto. No se cambia la numeración de los demás apartados ni el formato de Word en este incremento.

Se generaron nuevos PDF desde Compartir para las mismas versiones V2, sin reabrir/modificar los informes. Se archivaron y añadieron nuevas entregas al panel de San Martin; el listado sigue teniendo tres tarjetas y prioriza la entrega reciente de cada revisión. Los anteriores quedan disponibles en Archivos y conservan sus bytes.

| OT | Antes | PDF nuevo | Archivo nuevo |
|---|---:|---:|---|
| 2321 / INF-000009 | 8 páginas | 8 páginas | Informe_OT-2321_EV-2330_V2 (3).pdf |
| 2323 / INF-000010 | 8 páginas | 8 páginas | Informe_OT-2323_EV-2331_V2 (2).pdf |
| 2328 / INF-000011 | 10 páginas | 9 páginas | Informe_OT-2328_EV-2332_V2 (2).pdf |

Descargados los tres desde las tarjetas del cliente sin sesión de trabajador: SHA-256 coincidente con cada archivo PostgreSQL. Se renderizó/revisó la portada de 2323 sin llegada y la última hoja de 2328 con los maquinados, sin la antigua hoja vacía de conclusiones. La primera página sigue siendo de datos; no se rellena su espacio libre con contenido de otra sección.

## Visor y semáforo

Abre siempre en separación 0. Restablecer también vuelve a 0; el control permite separar temporalmente las piezas. Las etiquetas con flechas se proyectan sobre los puntos guardados o sobre una referencia por pieza con evidencia. Se redistribuyen dentro del área al girar/zoom/ocultar. Clic/teclado muestran las fotos, observación y recomendación propias y acercan esa evidencia a la vista.

Los puntos anteriores conservan posición, fotos y recetas. Las piezas sin puntos pero con fotos/observación reciben sólo una referencia de consulta, sin crear coordenadas de fallos guardadas ni clasificar automáticamente el texto. El encabezado indica esquema sin escala y referencias aproximadas.

El técnico dispone de Semáforo de la pieza o Semáforo del punto en un borrador editable. Punto explícito prevalece sobre pieza; quitarlo recupera la herencia. Buen estado verde, Trabajo menor amarillo, Requiere trabajo rojo y Pendiente de evaluación neutro. Color y texto aparecen en etiquetas, piezas/evidencia y leyenda; cliente de sólo lectura. Valor enumerado opcional en JSONB, validación de entrada y proyección pública permitida, sin migración de tablas. No se rellena el histórico por palabras y no equivale a aprobación o criticidad de seguridad. Los casos existentes permanecen neutros hasta asignación del técnico.

## Comprobación

- TDD con cuatro regresiones iniciales rojas para apartados/referencias, y otra roja para semáforo. Final: **165/165** en PostgreSQL efímero nuevo, incluyendo persistir/reabrir/limpiar estado y rechazar valores inválidos; fuente y puntos sin mutación, etiquetas acotadas y selección conservada. Compilaciones API, trabajador, prototipo y cliente Docker aprobadas; Nginx válido.
- Cliente real OT 2328: cuatro referencias, clic en Vástago y teclado en Pistón con fotos/observaciones correctas. Separación 100 → Restablecer 0 → cerrar/reabrir 0. Flechas cambian de proyección al girar. OT 2321: flecha del punto 1 abre Image50 y su Detalle guardado, conservando la receta existente.
- Móvil 391 px: cinco flechas, dentro de su escenario, sin solapamiento de etiquetas ni desbordamiento. Semáforo de los casos reales sin asignar mostrado como pendiente; las tres clasificaciones y su persistencia se comprobaron con datos aislados, sin introducir juicios mecánicos en los informes reales.
- Antes de archivar: respaldo/restauración aislada `.local/backups/delivery-20261024-152420/`, 37 tablas/6 secuencias idénticas. La comprobación por multiconjunto de huellas conserva **todas las filas previas de 37 tablas**; se añaden sólo 3 archivos, 3 entregas, 3 eventos de archivo y 3 asociaciones de panel. Fuentes, informes/versiones y archivos anteriores intactos.
- Respaldo final `.local/backups/delivery-20261024-153724/` también restaurado con 37 tablas/6 secuencias idénticas; los contenedores aislados de comprobación se retiraron sin tocar el volumen de trabajo.

Evidencia privada en `.local/validation/`: `empty-sections-arrows-red.txt`, `work-assessment-red.txt`, `empty-sections-arrows-final-tests.txt`, `clean-pdf-qa.json`, `clean-pdf-delivery-proof.jsonl`, `empty-sections-preservation.json`, `arrows-client-proof.json`, `arrows-mobile-proof.json` y capturas/renderizados. Corpus, fotos, archivos y enlaces no se incluyen en Git. Implementado y validado localmente, sin despliegue externo ni aprobación técnica.
