# R105–R107 · Conjunto 3D básico y puntos de hallazgo

24-10-2026, America/Lima. Contrato previo al código. Bryan autoriza implementar en local algo sencillo como la interacción de Nira: reunir piezas esquemáticas, mostrar una o varias y colocar puntos que abran fotos/observaciones. No requiere reconstruir el cilindro real ni desarrollar todavía el portal.

## R105 · Una o varias piezas

- Abrir desde el formulario o el reporte completo. Mismo visor básico, editable en borrador y de consulta en el reporte/Finalizado.
- Representar las cuatro familias existentes y un cuerpo intermedio genérico opcional. Esta nueva autorización permite una forma básica ilustrativa para el intermedio; sustituye la postergación de ese modelo en R101. Sin CAD real, escala ni dimensiones inferidas.
- Vincular instancias con IDs de componentes, permitiendo varias piezas de una misma familia. Añadir una instancia visual con familia, nombre y vínculo opcional al componente; no crear un componente físico del informe por añadir una forma.
- Controles sencillos: mostrar/ocultar cada pieza, Sólo esta/Todas, separación visual, giro/zoom/restablecer y apertura ilustrativa de camisas. Ajuste de posición visual opcional para superponer/desplazar piezas; sin unidades ni medición mecánica.
- Ocultar/aislar o mover la cámara no modifica las fotos, cotas ni posiciones guardadas. Las marcas de piezas ocultas también quedan ocultas. Conservar lista de hallazgos y alternativa 2D/fotos si no hay WebGL.

## R106 · Marca manual → fotos y observación

- Seleccionar pieza vinculada a componente y Añadir punto; pulsar una superficie de esa pieza, elegir una o varias fotos propias y guardar el punto en el borrador. No inferir fallos ni colocar marcas automáticas por palabras.
- ID estable de instancia/punto, revisión de geometría básica y coordenada local de la pieza. Girar, desplazar o separar no cambia el anclaje. Listado accesible y selección por teclado equivalentes al clic en el punto.
- Clic abre foto ampliable, galería, observación literal y recomendaciones del componente. Permitir texto específico del punto; si se deja vacío, mostrar el comentario vigente del componente. No modificar el texto original al crear una marca.
- No enlazar fotos de otra pieza. Si se retira una foto o componente después, conservar la marca y señalar el vínculo pendiente, sin buscar una foto con el mismo nombre en otra pieza. No usar marcas pendientes en una futura entrega externa.

## R107 · Persistencia y alcance

- `assemblyView` opcional en Evaluation, con versión, instancias y puntos. Se guarda explícitamente con el informe en JSONB y su historial, bajo los mismos conflictos CAS y bloqueo de Finalizado. Sin migración destructiva ni escritura al abrir/consultar.
- Validar estructura, números finitos, IDs únicos, familia y referencias. Rechazar fotos que sólo pertenecen a otro componente; los vínculos retirados quedan pendientes para revisión. Límites de captura acotados, sin ampliar acceso a archivos ni ejecutar contenido de modelos.
- Abrir reporte completo/Finalizado es sólo lectura. PDF/Word conservan el formato actual; no añadir renders ni marcadores impresos. No publicar enlaces, crear usuarios ni activar el portal en este incremento.

## Aceptación

- [x] Pruebas rojas/verdes: duplicados de familia independientes, evidencia propia, coordenadas locales y datos sin mutación; estructura inválida y guardado/recarga/revisión/Finalizado en test-db.
- [x] UI con informe real: conjunto, una/varias piezas, añadir quinta forma, separación, punto manual sobre pieza y varias fotos/observación. Cerrar/reabrir conserva el borrador.
- [x] UI de consulta, móvil y fallback; no edición de Finalizado. Guardado real sólo en informe QA explícito si es necesario; originales conservados.
- [x] API/ambas entradas web compiladas, suite aislada, PDF/Word sin cambio de composición y huellas de datos existentes conservadas.

Evidencia final: [hito 13](../docs/HITO-13-conjunto-hallazgos-realce.md). 131 pruebas aprobadas en PostgreSQL aislado, UI de escritorio/391 px y 22 huellas conservadas. Sin prueba de pérdida de GPU; alternativa 2D mediante control visible.
