# 016 · Cotas sobre el dibujo y unidades

Corrección vigente de Bryan · R90, 23-10-2026: sustituye las llamadas exteriores de R88 por lecturas directamente junto a las líneas originales. Sin cuadros, puntos ni conectores añadidos; sin bandas vacías fuera del recorte. Conservar proporción y actualizar desde la tabla al editar valor o unidad, también en la ampliación y en el modo 2D del visor. No cambiar medidas, exportación ni unidades históricas. Reubicar referencias desalineadas según los píxeles originales. El contraste usa un halo fino del texto, sin paneles. Los valores extensos conservan el literal en título accesible y pie al seleccionar; si no caben junto a una línea, usar hasta dos líneas y una elipsis explícita, sin reducir a texto ilegible. B/B1 siguen separados; una referencia sin posición comprobada sigue en la tabla, sin inventar anclaje.

Aceptación R90: mismo ancho/alto del dibujo, lecturas dentro del recorte próximas a la línea correspondiente, cero/unidades/negativos literales, actualización tras cambios de tabla, sin cajas/conectores externos y sin mutación. Comprobar cuatro piezas y cuerpo intermedio, ampliación, escritorio/móvil, suite aislada y conservación de datos guardados.

Decisión de Bryan, 23-10-2026, America/Lima.

## R88 · Lecturas sobre el esquema original

La vista 2D muestra clave, símbolo, valor literal y unidad registrada sobre el mismo dibujo, con llamadas enlazadas al rótulo original. Distribuir fuera del contorno sin tapar el detalle ni superponer etiquetas; ampliar/zoom conserva las llamadas. Actualizar al editar. El visor 2D no repite el listado de cotas inferior; la tabla editable sigue en Control dimensional y el inspector del 3D conserva su función. No deformar el dibujo, inferir escala ni inventar posiciones para claves ausentes en el recorte. B y B1 permanecen lecturas distintas. Los guiones aislados de ausencia se conservan en los datos, sin añadirles llamadas vacías. Mostrar cero, negativos y textos completos, sin inventar unidades de cotas históricas. La composición del informe y sus exportaciones se conservan.

## R89 · Unidades por clic

mm predeterminada para lecturas nuevas. Ofrecer pulg, cm, m, µm, °, HRC, HB, Sin especificar y OTRO con casilla libre. Conservar unidades literales ya guardadas y su ausencia en lecturas históricas. Al escribir el primer valor nuevo, persistir la unidad visible junto a él; un Sin especificar elegido expresamente se respeta. Cambiar unidad no convierte el número ni modifica las otras lecturas. Sin migración ni relleno retroactivo.

## Aceptación

Rojo previo y verde: valores/ceros/unidades, B/B1, cotas sin anclaje, ausencia de mutación y distribución sin solapamientos. Prueba de unidades nuevas/históricas, elección libre y sin conversión. Compilar API/web, suite test-db, navegador escritorio/móvil y ampliación. Verificar cambios en llamada y preview, conservar registros guardados y fuentes privadas. Un dibujo anotado es consulta visual; no una reconstrucción CAD.

## Evidencia local · 23-10-2026

- Dos contratos rojos antes de implementar las funciones de anotación/unidades; siete pruebas de referencia verdes, incluidos límites de las cinco familias, valores largos, B/B1, cero y unidades históricas. Suite final reconstruida: 110 aprobadas/0 fallos en test-db efímero.
- UI: camisa/vástago/tapa/pistón usan su recorte original con cotas; modo 2D sin inspector duplicado. Edición temporal A1 4.503 reflejada y restaurada a 4.501. Ampliación/Escape conserva el visor padre. Escritorio y móvil 391 px sin desbordamiento global; el dibujo conserva desplazamiento propio para leer las etiquetas.
- Nueva lectura Unidad QA: mm inicial, cero, pulg y OTRO bar sin convertir el valor; retirada al terminar. Las cotas históricas sin unidad siguen Sin especificar. D/E de vástago y campos sin rótulo conservan la tabla; no se les asignó un lugar inventado.
- Veintidós huellas idénticas a las previas a ambos frentes y cero ERROR/FATAL/PANIC en db/API/worker desde 09:05 hasta la comprobación de 09:55, America/Lima. Sin migración ni guardado/finalización de originales.
- Evidencias privadas: cotas-anotadas-{red,green,build-final,suite,conservacion,operational} y capturas desktop/mobile. Compilación API/ambas entradas web y servicios actualizados en localhost. No equivale a validación mecánica ni CAD calibrado.

## Evidencia R90 · 23-10-2026

- Rojo previo: altura extendida de la composición frente al recorte original y ausencia de lecturas directas. Verde: ocho pruebas de referencia, con literales/cero/unidades, cinco familias y conservación de fuentes/valores. Suite final reconstruida: 111 aprobadas/0 fallos en test-db efímero.
- API y ambas entradas web compiladas y activadas. El último ajuste CSS de Ajustar/zoom se compiló y comprobó en navegador; no altera el dominio ni la exportación. Se conserva el aviso anterior del chunk 3D grande, sin fallo de compilación.
- UI: tabla A1 4.501 → 4.503 cambia dibujo, ampliación y celda del preview; restaurada. A2 cero/pulg sin conversión y restaurada. Cuatro piezas sin cuadros ni paths añadidos; viewBox original y cotas junto a sus líneas, sin bandas vacías.
- Móvil 391 px: Ajustar muestra el recorte completo; 200 % permite desplazar sólo el dibujo y volver a Ajustar. Sin desbordamiento global. Escape y foco conservados; viewport retirado. Capturas cotas-directas-desktop.png y cotas-directas-mobile-zoom.png privadas. Consola del navegador sin errores en la comprobación.
- Veintidós huellas SQL iguales antes/después; sin guardar ni finalizar originales. El cuerpo intermedio comparte el compositor y se valida por dominio; en esta corrección no se repitió un alta multietapa en el navegador ni un render de Word, cuya composición no cambia.
