# Hito 11 · Paginación y separación de logs de pruebas

22-10-2026, America/Lima. [Contrato R78/R79](../specs/011-paginacion-logs.md).

La vista previa y el lector completo comparten `PageNavigator`: contador actual/total, flechas con iconos, título/continuación en selector y foco visible. Primera/última hoja deshabilitan su flecha correspondiente. El listado de evaluaciones incorpora botones uniformes, página activa, filas por página y adaptación a pantalla estrecha. No se modifica el motor de composición ni las hojas exportadas.

## Diagnóstico de logs

La revisión inicial de 90 minutos encontró **60 ERROR** en tres ventanas de pruebas: 27 rechazos de inmutabilidad, nueve duplicados, nueve fallos de captura QA, seis fallos de archivo de oferta, seis de archivo SOL y tres de vínculo QA. Sus mensajes y tiempos coinciden con contratos negativos de la suite. El harness usaba hpi_test dentro del mismo contenedor `db` que hpi_local, mezclando sus logs. Ampliar a las últimas 6.000 líneas disponibles encontró 320 mensajes de esas mismas familias; no se observaron otras familias ERROR/FATAL/PANIC en ese recorte. Los duplicados son rechazos esperados; no eliminan la necesidad de investigar cualquier fallo nuevo.

En hpi_local no hay funciones QA de rechazo inducido; los cinco trabajos del índice están terminados. No se borran históricos ni se desactivan restricciones, excepciones o logs de errores.

## Corrección operativa

`test-db`, perfil `test`, usa la imagen PostgreSQL/pgvector existente, base hpi_test y tmpfs, sin volumen de trabajo ni puerto host. Los logs identifican BD y aplicación, con hora Perú. El runner API es efímero: fuerza host test-db/base hpi_test, nombre hpi-tests y DATA_DIR temporal. El harness recrea sólo test-db, conserva `test-db.log` privado, propaga fallos y retira su contenedor. No se reinician db/API/worker ni se toca el volumen pgdata.

## Validación

- Rojo previo: mezcla de los negativos en los logs del servicio db, registrada antes de cambiar el harness en `pagination-initial-logs.txt`.
- **98 pruebas aprobadas/0 fallos**, base efímera nueva. Veinte ERROR intencionales quedan en `test-db.log`, todos identificados `db=hpi_test app=hpi-tests`. En la misma ventana, **cero ERROR nuevos** en db/API/worker. `pagination-isolated-green.txt` y `pagination-log-isolation.json`, privados.
- Las **21 huellas** de filas/versiones/archivos coinciden con el respaldo del hito 10; `pagination-db-conservation.json`. No se creó ni guardó un informe para este cambio.
- Backend y ambas entradas frontend compilados. Una variable de índice sin uso fue detectada por TypeScript y retirada antes de la compilación final. Web local activada; aviso de tamaño del paquete 3D previo conservado.
- Navegador: listado página 2/2 con tres registros y siguiente deshabilitado; preview 1/10 y 10/10, flechas y selección directa. Lector: selección de continuación cambia de todas las hojas a una sola; las diez hojas de exportación siguen montadas. Cierre sin guardar y retorno al editor.
- Móvil 391 × 844: raíz de 391 px sin desbordamiento global, modal 375,2 px y paginador 351,2 px. La hoja a zoom 100 % conserva desplazamiento dentro del lector; Ancho de página sigue disponible. Override retirado. Capturas `pagination-{list,preview-desktop,reader-mobile}.png` privadas.

La ausencia de errores se afirma para la ventana observada, no como garantía de operación futura. Los errores históricos de QA siguen en el log anterior del contenedor db. Los próximos negativos ya quedan en su servicio/archivo separado.
