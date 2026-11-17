# R196 · Fotografías agrupadas por zona y lectura en columnas

Pedido de Bryan, 02-11-2026 America/Lima: agrupar fotos enfocadas en zonas de cada pieza, usarlas como puntos de enfoque, y ampliar Observación/Recomendación en dos columnas.

## Contrato

P1: derivar grupos por pieza y referenceZoneId existente. Varios puntos de la misma zona reúnen sus fotos propias sin duplicarlas; puntos manuales sin zona siguen separados. No combinar piezas distintas. Fotos sin vínculo permanecen en Sin zona y vista Todas las fotos. Fotos retiradas no se resuelven contra otra pieza.

P2: grupos con nombre, cantidad y miniaturas pulsables. Pulsar grupo enfoca un punto existente con foto; pulsar miniatura selecciona esa foto y un punto que realmente la incluya. La galería sólo muestra el grupo activo y permite volver a Todas las fotos. No crear diagnósticos, anclas, enlaces o clasificación desde el contenido visual. Edición sigue usando Añadir punto/Referencia fotográfica/fotos propias.

P3: conservar observación, recomendación, color y receta del punto activo. Una zona con varios puntos no fusiona sus diagnósticos. Cambiar a una foto de otro punto cambia también el punto activo y su evidencia. Un vínculo roto queda vacío/pendiente. Al cambiar de pieza se restablece selección; grupo/referencia de otra pieza no se arrastra.

P4: recorrido y exploración cliente comparten el comportamiento. En escritorio Observación y Recomendación ocupan dos columnas amplias, debajo del conjunto modelo/fotos en recorrido. En celular se apilan; textos largos completos, sin elipsis ni alturas fijas. Sin columna vacía si falta recomendación.

P5: selección inmediata, foco visible y controles de teclado. Reenfoque usa cámara/transiciones existentes, instantáneo por teclado/reduced-motion; no nuevo autoplay/librería. Conservar geometría y clasificaciónR195. No cambio de esquema/API/DB o contratos de exportación.

## TDD y aceptación

Rojo antes del helper: agrupación/orden/deduplicación por zona, foto ajena/retirada, puntos manuales, fotos sin zona y selección de punto propietario. Verde y regresiones previas. Comparar navegador con informe realOT2323: dos zonas de tapa, varias fotos en grupo propio, pulsar miniaturas/marker y comprobar foto/texto; copiar/guardar/reabrir sóloQA. Verificar posición de ambas columnas y móvil con texto largo. Mantener las fotos originales por hash y la escena continua; no declarar persistenciaPostgreSQL o nube.


P6: tarjetas/grupos/miniaturas reflejan exclusivamente semáforo guardado de puntos propios o herencia de pieza. Verde buen estado, amarillo trabajo menor, rojo requiere trabajo, gris pendiente. Amarillo+rojo en franjas si ambos niveles están registrados; etiqueta textual conserva significado. No clasificar por colores/píxeles o inferir trabajo realizado.

Ampliación: exploración manual de varias piezas con desplazamiento visual local y movimiento esquemático/corte para contrastar evidencia. Documentar contrato y pruebas del movimiento antes de implementarlo; no simular o atribuir automáticamente la causa de daño.

## Validación local · 2026-11-02 14:32 America/Lima

Implementado en R196. Resultado y límites en docs/FOTOS-POR-ZONA-Y-EXPLORACION-MECANICA.md y evidencia privada fotos-por-zona/resultado-verificado.json. 25 pruebas pasan; tipos nuevos sin diagnósticos; QA con copia OT 2323 en escritorio y móvil emulado. Guardado de QA en sesión, no acreditación de persistencia PostgreSQL.
