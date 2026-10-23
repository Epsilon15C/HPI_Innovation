# 016 · Cotas sobre el dibujo y unidades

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
