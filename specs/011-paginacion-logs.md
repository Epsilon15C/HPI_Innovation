# R78–R79 · Paginación y logs distinguibles

22-10-2026, America/Lima. Pedido: mejorar estética de paginación e investigar errores de BD/logs.

R78: mismo control compacto en preview/lector completo. Separar contador actual/total del título, flechas claras, selector accesible y foco visible; móvil sin desbordamiento. Conservar orden, título completo/continuación, límites y edición. El lector pasa a hoja individual al navegar. No cambiar contenido, geometría ni exportación. Revisar también el paginador del listado. Validación visual de primera/última hoja, selección directa, lector y salida sin guardar; no pruebas que sólo comparen CSS/texto.

R79: identificar origen antes de intervenir. Los negativos de hpi_test no se ocultan ni se atribuyen a hpi_local. Próximas suites en servicio PostgreSQL exclusivo test-db, perfil test, base hpi_test, tmpfs, sin volúmenes de trabajo ni puerto de host. Runner efímero apunta a test-db y directorio temporal, aplicación hpi-tests. Recrear sólo ese servicio desechable, guardar sus logs privados antes de retirarlo y conservar códigos de fallo.

Rojo comprobado: 60 ERROR de tres suites mezclados en db; inmutabilidad, duplicados y triggers QA coinciden con pruebas existentes. hpi_local no tiene funciones QA y cinco jobs terminados, sin jobs fallidos. Verde: suite aislada, negativos en logs test-db, cero ERROR nuevos en db/API/worker durante esa ventana y huellas conservadas. No borrar logs históricos, desactivar validaciones ni bajar nivel de errores.
