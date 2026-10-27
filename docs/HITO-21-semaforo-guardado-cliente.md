# Hito 21 · Semáforo guardado y franjas en el cliente

24-10-2026, America/Lima. Rama `codex/flujo-informes-local`. Construcción y comprobación local con Docker.

Bryan pidió asignar colores a un informe real, guardarlo y reabrirlo desde el panel del cliente. Aclaró combinar amarillo + rojo por punto y destacar mejor la pieza seleccionada y la acción Mostrar todas las piezas. [Contrato R122/R123](../specs/028-apartados-vacios-referencias-3d.md).

## Resultado

El estado neutro ahora se llama **Sin clasificar**. Las observaciones y recomendaciones pueden existir sin una clasificación visual; no se deduce la carga de trabajo a partir de palabras. Buen estado es exclusivo; Trabajo menor y Requiere trabajo pueden seleccionarse juntos. La combinación se guarda como `workAssessments: ['minor','work']` y mantiene `workAssessment: 'work'` como nivel principal compatible con los datos anteriores.

Las flechas, indicadores de la lista y detalle muestran los niveles y sus franjas. El modelo combina los niveles asignados a la pieza y sus puntos; no añade verde cuando hay trabajos pendientes. La selección tiene fila y flecha destacadas, marca de selección y contorno de la geometría. El botón Mostrar todas las piezas es una acción visible. Al cambiar de color simple a franjas, el material se actualiza inmediatamente; la comprobación visual detectó y permitió corregir una pieza blanca transitoria.

Compartir sólo ofrece Añadir esta entrega al panel para la versión guardada que se está mostrando. Las entregas anteriores conservan sus valores y no representan cambios de una nueva versión.

## Recorrido con fuente real

Se utilizó la copia de comprobación existente **INF-000009 / EV-2330 / OT 2321 / San Martin**, identificada como QA en el nombre de la OT. Se reabrió V2 conservando su historial; V3 habilitó edición, V4 guardó los estados y V5 cerró esa revisión. No se creó un informe con fotos o diagnósticos inventados. Los colores son asignaciones para comprobar la interfaz, pendientes de clasificación técnica real.

| Elemento | Asignación de comprobación |
|---|---|
| Cilindro / camisa | Requiere trabajo; modelo con franjas por sus puntos |
| Vástago | Requiere trabajo |
| Tapa principal | Trabajo menor |
| Pistón / émbolo | Buen estado |
| Punto 1 de camisa | Trabajo menor + Requiere trabajo |
| Punto 2 de camisa | Trabajo menor |
| Punto 3 de vástago | Requiere trabajo |

Se guardó y reabrió desde Informes guardados antes de finalizar; después se generó una entrega V5 y se añadió al panel existente del cliente. Con la sesión del trabajador cerrada, se buscó OT 2321, se abrió V5, se seleccionaron sus tres puntos y se recargó la entrega. Persistieron estados, franjas y separación mínima 0. El cliente no muestra controles de clasificación ni edición. Punto 1 abre Image50.jpg y sus vistas Original/Detalle guardado.

## Evidencia y límites

- TDD rojo por ausencia de niveles combinados; verde final **166/166** en PostgreSQL efímero nuevo. Herencia, niveles contradictorios/duplicados/extraños/vacíos, compatibilidad, proyección, guardado, reapertura y limpieza comprobados. API y las tres entradas web compilan en Docker.
- Comparación PostgreSQL V2/V5: contenido idéntico al excluir sólo nombre de comprobación y campos de clasificación. Se conservaron 15 fotos incluyendo llegada, 3 puntos, sus coordenadas/vínculos y 4 recetas. Versiones 1–5 disponibles y entregas anteriores inmutables.
- Móvil 391 px: 5 etiquetas dentro del área, sin solapamiento ni desbordamiento horizontal. Escritorio: modelo con franjas, selección y fotos inspeccionados. Consola observada: 0 errores y 4 advertencias heredadas de Three.Clock.
- PDF V5 generado por la app, lector de 8 hojas y descarga real desde el panel. Archivo `Informe_OT-2321_EV-2330_V5.pdf`, 3.392.688 bytes; SHA-256 descargado idéntico al archivado: `0c97105f8d26e0b7e6df18e23c6824330bcd970353e55e603243d681072d8a7f`. El semáforo no altera el formato impreso original.
- Respaldos anterior `delivery-20261024-154956` y posterior `delivery-20261024-160015`, restaurados en tmpfs aislado: 37 tablas y 6 secuencias idénticas en ambos casos. Sin tocar otras bases ni eliminar volúmenes.

Pruebas, capturas y archivos privados en `.local/validation/semaphore-*`; respaldo en `.local/backups/`. Fuentes, fotos, claves, tokens y enlaces de acceso permanecen fuera de Git. Esta verificación no aprueba técnicamente el estado de las piezas ni constituye despliegue externo.
