# Hito 25 · Documentos no usados en los ejemplos

24-10-2026, America/Lima. R128 en [SDD](../specs/029-clasificacion-semantica.md). Prueba local de clasificación, conservación y consulta del cliente; sin modificación del motor ni despliegue externo.

## Casos y resultados

Se fijaron tres documentos antes de inferir y se comprobó que sus IDs no aparecen en las citas de los 50 ejemplos activos. Configuración 2, E5 local, umbral 0,82 y margen 0,025 sin cambios; igualdad de la configuración PostgreSQL antes/después. Los documentos aportan textos y fotografías reales, cotejados con sus PDF originales. Copias nuevas identificadas como QA; originales y entregas anteriores conservados.

| Fuente | Copia guardada | Resultado por pieza | Puntos |
|---|---|---|---|
| OT 2325 · San Martin | INF-000021 / EV-QA-2325 · V6 | Camisa pendiente; vástago amarillo + rojo; tapa/pistón amarillo | Camisa pendiente y vástago mixto |
| OT 2333 · Gestión Minera Integral | INF-000022 / EV-QA-2333 · V6 | Camisa/vástago/tapa rojo; pistón amarillo; accesorios pendientes | Vástago y tapa rojos |
| OT 2349 · UNIMAQ | INF-000023 / EV-QA-2349 · V6 | Camisa/tapa/pistón amarillo; vástago y accesorios pendientes | Vástago pendiente y tapa amarilla |

Totales: 10/14 componentes clasificados y cuatro pendientes; 4/6 puntos clasificados y dos pendientes. De 22 cláusulas de los componentes, 18 superaron ambos criterios y cuatro no. Seis frases coinciden con algún ejemplo al normalizar espacios, mayúsculas y punto final: documentos excluidos no implican frases independientes. Se mide cobertura/abstención y persistencia, no exactitud industrial. Sin etiquetas técnicas de referencia ni entrenamiento de parámetros.

El semáforo representa el trabajo propuesto según la recomendación. Una pieza descrita en buen estado con limpieza/pulido recomendado puede quedar amarilla: el modelo no está certificando su estado físico ni interpretando tolerancias del informe.

## Revisión de ambigüedades

Auditoría independiente de las cláusulas con el mismo vectorizador/perfil, cotejada contra las ejecuciones guardadas. El mejor candidato superó similitud 0,82 en estos cuatro casos, pero no se separó lo suficiente del otro nivel; la abstención evitó aceptar una categoría por similitud alta solamente.

| OT / objetivo | Texto literal | Similitud mejor | Margen | Resultado |
|---|---|---:|---:|---|
| 2325 / camisa | Planear asiento de toma y cara de contacto. | 0,8843 | 0,0046 | Pendiente |
| 2333 / accesorios | Rehusar perno y arandela. | 0,8756 | 0,0155 | Pendiente |
| 2349 / vástago | Por indicación del cliente solo se realizó pulido de vástago. | 0,8531 | 0,0056 | Pendiente |
| 2349 / accesorios | Por solicitud del cliente se arma con los sellos usados, sin garantía. | 0,8749 | 0,0027 | Pendiente |

No se corrigió «Rehusar» como si fuera «Reusar» ni se eligió manualmente rojo/amarillo. El significado de esa acción y la magnitud del planeado requieren revisión técnica. Las cláusulas aceptadas de pulido de asiento/contacto también tienen márgenes cercanos al mínimo (aproximadamente 0,03): son propuestas, no etiquetas humanas verificadas.

La OT 2349 contiene además una discrepancia documental: página 2, pulido del vástago ya realizado por indicación del cliente; página 5, «Fabricar vástago.» en maquinados. Se conservan ambos textos. La abstención del motor ocurrió por margen insuficiente; **no prueba que el motor haya detectado la contradicción entre secciones**. Esa discrepancia la identificó la revisión funcional contra el PDF.

Cinco notas privadas `classificationReviewNotes` guardadas en JSONB de las copias: cuatro sobre margen y una sobre la discrepancia, con componente, ejecución/configuración, fuente/página/cita y estado pendiente. Se identifica revisión funcional de Codex, no aprobación experta. La proyección del cliente excluye estas notas, el ID interno de ejecución y la procedencia privada. Los informes conservan textos completos para consulta.

## Guardado y reapertura

Preparación de copias mediante API autenticada y Docker; Clasificar texto, creación de seis puntos aproximados y guardado inicial por UI. Se conservan las ejecuciones originales y los vínculos al finalizar. Reapertura CAS, metadatos de revisión y selección de acercamientos fotográficos guardados después; entregas V6 creadas desde UI, con trabajador desconectado antes de consultar los clientes.

Las fichas nuevas de Gestión Minera Integral y UNIMAQ contienen el nombre verificado en la fuente; RUC/dirección/contactos sin inventar. Cada panel se vincula por UUID a su cliente correcto. No se añadió ninguna entrega a otra empresa ni se enviaron enlaces fuera del equipo.

En cada panel: búsqueda por OT, abrir V6/3D, seleccionar sus dos puntos, recargar y volver a seleccionarlos. Texto visible, estados y nombre de foto idénticos en los seis puntos. Verificados puntos pendientes además de rojo, amarillo y franjas. El visor conserva separación inicial 0 y consulta de sólo lectura. Fotos de acercamiento: camisa/vástago de 2325 y vástago de 2333; las fotos de tapa pertenecen a su tapa. Capturas WebGL reales, consola observada sin errores; advertencias heredadas Three.Clock (4/2/2 por pestaña).

Comprobaciones Docker reproducibles, con aserciones que fallan ante diferencias:

- Configuración activa idéntica; las tres fuentes no aportaron ejemplos.
- Recomendaciones, observaciones, repuestos, maquinados y conclusiones iguales a las copias preparadas desde la fuente.
- 40 fotografías (13/15/12, incluidas llegadas) conservan SHA-256/bytes originales y procedencia. Todas las fotos de puntos pertenecen a su pieza; IDs y posiciones de los seis puntos conservados.
- Niveles de componentes/puntos iguales entre ejecución, informe, vínculo PostgreSQL y proyección de cliente. Copias V1–V6 y entregas V3/V6 conservadas.
- Cinco notas de revisión persistidas; campos internos excluidos de la proyección pública. Reapertura de los seis puntos igual antes/después de recargar.

La prueba es focal de clasificación: no se transcribieron las cotas a estas copias ni se hizo cotejo visual de todas las páginas PDF/Word. Las cotas siguen disponibles en los PDF fuente originales. Las entregas generan sus archivos habituales, pero no son una transcripción completa ni una emisión técnica aprobada. No hubo cambio de TypeScript, esquema ni reglas por OT, por lo que se aplicaron comprobaciones de datos/UI sin repetir la suite general de 170 pruebas del hito anterior.

Evidencia privada en `.local/validation/heldout-*`: manifiesto fijado, selección excluida, cotejo de fuentes/fotos, auditoría por cláusula, guardado, ejecuciones, vínculos, proyecciones, aserciones y capturas/recargas. Scripts privados se ejecutan en servicios Docker `api` y `pool-python`; datos y enlaces fuera de Git.

Respaldos anterior `delivery-20261024-190220` y final `delivery-20261024-191332`, restaurados en base efímera: 40 tablas y 7 secuencias idénticas a cada origen. Entre ambos respaldos, fuentes/páginas/evidencias/informes originales/corpus y configuraciones conservan sus huellas y conteos completos. El respaldo final incluye copias, notas, ejecuciones, niveles, fotos guardadas y entregas.

Siguiente paso técnico: revisar con el responsable los cuatro textos pendientes y la discrepancia de 2349 antes de añadir etiquetas o adaptar el motor para coherencia entre secciones. Esta prueba no incorporó sus textos a los ejemplos ni cambió umbrales para aumentar cobertura.
