# R109–R110 · Vista de fotografía conservada por punto

24-10-2026, America/Lima. Pedido de Bryan: recordar zona/filtros en cada punto de fallo y facilitar la observación con bordes de color/fondo diferente. Contrato previo al código.

## R109 · Reabrir sin repetir ajustes

- Cada punto conserva una receta por fotografía vinculada: `photoViews?: {photoId, recipe}[]`. La receta incluye fuente/orientación, región normalizada, herramientas ordenadas e intensidades. Dos puntos que usan la misma foto tienen vistas independientes.
- Cambiar la vista y cerrar la comparación conserva los ajustes en el borrador del punto, sin otra confirmación. Abrir y cerrar sin cambios no modifica el informe. Guardar informe persiste estas recetas en JSONB y su historial, con revisión esperada y bloqueo de Finalizado existentes.
- Reabrir el punto/foto recupera la zona, filtros y orientación guardados. Comparación a 100 %; el zoom es temporal. La fotografía original permanece intacta. No guardar PNG/base64 duplicados ni incluir el realce en PDF/Word automáticamente.
- Sólo se admiten vistas de fotografías vinculadas a ese punto y de su componente. Una receta no puede referenciar otra foto. No duplicar entradas por photoId. Al editar la selección del punto se conservan las vistas de las fotos retenidas y se retiran las de fotos desvinculadas.
- Si falta una foto/componente, conservar el vínculo pendiente sin resolverlo globalmente. Consulta/Finalizado permite explorar temporalmente filtros, pero no cambia la receta guardada. Restablecer es un cambio explícito y puede conservar una receta vacía.
- La orientación de la receta se conserva al reabrir aunque la presentación general de la foto cambie. Se aplica sobre una copia orientada y acotada conforme a R108. No inferir geometría física ni daños.

## R110 · Bordes visibles

- Bordes ofrece Sobre la foto y Fondo uniforme, color de borde, color de fondo y umbral ajustable. La representación y sus valores forman parte de la misma receta y del PNG descargado.
- Sobre la foto mezcla únicamente la intensidad del borde con el color elegido; Fondo uniforme representa intensidad sobre el fondo elegido. El umbral reduce detalles débiles, sin clasificar daños. No añadir bordes artificiales al marco; conservar alfa y píxeles originales por separado.
- Recetas versión 1 anteriores sin estilo mantienen su resultado previo. Validar modo, colores hexadecimales, umbral finito dentro de [0, 0.95], ROI, pasos y pertenencia antes de guardar/procesar. Rechazar valores inválidos antes de coerción de tipos. Sin paquetes nuevos, servicios remotos ni diagnóstico automático.

## Aceptación y TDD

- [x] Rojo/verde de receta separada por punto/foto, copia sin mutación, pertenencia, edición sin perder vistas retenidas y recetas anteriores.
- [x] Rojo/verde de bordes coloreados: borde realzado, zona uniforme con fondo correcto, umbral, alfa, determinismo y parámetros inválidos.
- [x] PostgreSQL aislado: guardar/recargar receta completa, historial inmutable, dos puntos independientes, rechazo de receta ajena/inválida y bloqueo de cierre.
- [x] UI real: seleccionar zona, bordes/color/fondo, cerrar/reabrir, distinta foto y consulta sin guardar; independencia entre puntos comprobada en dominio/BD; descargar PNG/JSON y verificar móvil/errores.
- [x] Compilación API/ambas entradas web y suite aislada; datos de informes existentes conservados. Registrar por separado prueba de BD y borrador del navegador.

Resultado: 15 pruebas focales y 139 de suite completa aprobadas; compilación, navegador/descargas/391 px y 22 huellas conservadas. [Detalle y límites](../docs/HITO-14-vistas-por-punto-bordes.md).
