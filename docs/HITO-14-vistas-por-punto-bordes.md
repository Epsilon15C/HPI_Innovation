# Hito 14 · Vistas por punto y bordes de color

24-10-2026, America/Lima. Contrato previo [R109–R110](../specs/022-vistas-fotograficas-por-punto.md). Rama `codex/flujo-informes-local`.

## Uso y guardado

Abrir un punto del conjunto 3D y pulsar su fotografía. Seleccionar zona y filtros; cerrar la comparación conserva los ajustes en el borrador de ese punto. No hay confirmación adicional. **Guardar avance/Guardar informe** guarda el informe y sus vistas en PostgreSQL con la revisión esperada. Abrir/cerrar sin cambios no modifica la receta.

La siguiente apertura recupera zona, orientación, pasos e intensidades. Cada foto del punto tiene su receta y dos puntos pueden usar la misma foto con zonas distintas. Editar el punto conserva las vistas de las fotos retenidas; desvincular una foto retira su vista de ese punto. Las versiones guardadas anteriores permanecen intactas.

En el reporte completo y en Finalizado se puede explorar temporalmente la imagen. Esos ajustes no reemplazan la receta guardada. El zoom sigue siendo temporal y comienza en 100 %.

## Herramientas de bordes

- Sobre la foto mezcla el color con los bordes de la región seleccionada.
- Fondo uniforme permite elegir color de borde y de fondo. Hay muestras de un clic y selectores personalizados.
- Umbral reduce las variaciones débiles; intensidad controla cuánto se resaltan los bordes. Grises conserva la representación anterior.
- PNG y JSON descargados incluyen la región y la representación elegidas. La original permanece separada y sin filtros.

Son ayudas visuales sobre contrastes, reflejos, textura y contornos; no clasifican ni confirman daños.

## Contrato y validación

`AssemblyPoint.photoViews` es opcional: lista de `photoId` y receta versión 1. Conserva sólo parámetros y referencia de fuente; no duplica PNG/base64. `edgeStyle` opcional contiene modo, colores hexadecimales y umbral. Una receta anterior sin estilo produce el resultado anterior.

El dominio copia las recetas sin mutarlas, mantiene una vista por foto y comprueba que la fuente coincida con una foto vinculada al punto. La API conserva el campo, valida estructura, rangos/colores y pertenencia antes de coerción de tipos. Se heredan versiones, conflictos 409 y bloqueo 423; no requiere migración. El esquema dinámico de saved-evaluations es el contrato de este campo; el JSON de borradores del prototipo `/local.html` no utiliza `assemblyView`.

El worker procesa la copia orientada/acotada como en R108. El cierre conserva la configuración válida incluso si termina antes que el realce; cancela el worker y descarta respuestas antiguas. La original y la composición de PDF/Word permanecen independientes de las vistas.

## Evidencia

- Antes del código: siete fallos nuevos y ocho pruebas anteriores aprobadas; faltaban recuperación de recetas, estilos y sus validaciones. Baseline API contra test-db pierde `photoViews`, comprobado por comparación del registro recargado.
- Verde focal: 15/15. Guardado por punto/foto, recetas independientes, copia, pertenencia, edición/retención, compatibilidad y restablecimiento; bordes de color, zona uniforme, umbral, alfa, determinismo y valores inválidos.
- API/ambas entradas web compiladas; suite completa **139 aprobadas, cero fallos**, con PostgreSQL tmpfs separado de la base de trabajo. Guardado/recarga completo, dos puntos independientes, entradas inválidas, versión anterior inmutable, conflicto y cierre incluidos.
- Navegador real con EV-2325/OT2321, copia de distribución ya identificada: región 200 × 209, bordes/fondo/umbral conservados al cerrar/reabrir y en una sesión nueva del borrador. Otra foto mantiene su configuración independiente. Editar y guardar el punto conserva sus vistas. Sobre la foto/Fondo uniforme y colores personalizados/de un clic comprobados.
- Consulta: cambiar temporalmente umbral de 25 % a 30 %, cerrar y reabrir mantiene 25 %. No sobrescribe la receta. Las pruebas de Finalizado en PostgreSQL rechazan escritura.
- PNG descargado 200 × 209 coincide con JSON: borde `#ffcc00`, fondo `#152238`, umbral 0.25. Original 648 × 449 conservada. No se guardaron/finalizaron informes existentes durante QA; persistencia PostgreSQL comprobada en test-db y reapertura visual en borrador del navegador.
- Pantalla 391 px: controles adaptativos y comparación apilada, ancho 391/391 sin desbordamiento. Override retirado; consola sin errores. Veintidós huellas SQL de trabajo iguales y sin ERROR/FATAL/PANIC nuevos en la ventana operativa revisada.

Evidencia privada `.local/validation/point-views-*`: red/green, integración, compilación, capturas de original/bordes y móvil, descargas, huellas y logs. Sin imágenes ni datos privados en Git. No se reabrió Word de escritorio ni se evaluó detección sobre imágenes etiquetadas; este incremento cambia recetas del visor, no el documento impreso.
