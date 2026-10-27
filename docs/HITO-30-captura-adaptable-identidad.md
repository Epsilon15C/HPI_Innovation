# Hito 30 · Captura adaptable e identidad de informes

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R134–R135](../specs/030-madurez-asistencia-segura.md). El objetivo completo de madurez permanece activo.

## Resultado

Al reducir una ventana de escritorio a 900 px o menos, se pliega el preview; a 780 px o menos, también la barra lateral. Si el foco estaba dentro del panel, vuelve a su botón. La ficha, pestaña y cambios permanecen. Abrir manualmente el preview en móvil sigue permitido; un cambio de ancho dentro del mismo rango no lo cierra. Volver a escritorio no reabre por sí solo los paneles. Las dos columnas pueden encogerse antes del límite sin imponer un mínimo que desborde.

Los informes guardados muestran primero su código INF en Resumen, Evaluaciones, captura y lector. EV se conserva como referencia histórica. Una consulta protegida y ligera enlaza códigos por UUID; no adopta el INF de un EV coincidente, ni sustituye contenido/revisión del borrador. Si falla esa lectura, la captura local sigue disponible con aviso y reintento. Los borradores sin INF se identifican como Sin guardar, con referencia local adicional cuando se repite el EV. No se renumeraron históricos ni cambió el nombre de los archivos.

La prueba reveló una etiqueta Borrador obsoleta en una copia cuyo informe estaba Finalizado en PostgreSQL. La fila, su filtro y los contadores ahora usan el estado confirmado del índice. Abrir un informe conocido siempre comprueba su estado actual contra el servidor; Finalizado abre sólo lectura. El Resumen distingue informes de este navegador, en edición, finalizados y sin guardar. No describe toda la base ni presenta aprobación/emisión técnica como pasos activados.

## Verificación

- TDD: dos regresiones de identidad y una de estado confirmado fallaron antes de la corrección. Verde **197/197** en PostgreSQL efímero nuevo. Incluye EV coincidente ajeno, UUID correcto, contenido/revisión sin mutación y prioridad de Finalizado sobre Borrador local.
- API y tres entradas web compiladas en Docker. API/rag-worker activados con la misma imagen `sha256:8c50c5cf2debcc26dcb41d6c7785e62c661cdea47ed4931fe6f5ce951c934812`.
- Cotejo de los **15 informes guardados**: todos reciben su INF propio por UUID. EV-2332 existe en INF-000011/OT 2328, INF-000014/OT 2321 e INF-000030/OT 2325; conservan identidades distintas.
- Navegador: búsqueda INF-000030 abre la OT 2325 y mantiene ese código en captura/lector/diálogo de salida. INF-000010 abre OT 2323 en sólo lectura, aparece Finalizado y queda fuera del filtro Borrador. El diálogo de reapertura de INF-000011 muestra OT 2328/V8; se canceló, sin habilitar edición.
- Ventanas 1280 → 901 → 391 px: sin desborde horizontal; preview/barra se pliegan, foco en Mostrar vista previa y texto temporal conservado. La pestaña Componentes evaluados también permanece tras reducir. Preview abierto manualmente se mantuvo entre 391/410 px, y cerrado no reapareció al volver a escritorio.
- Campo temporal restaurado; sin Guardar avance ni nuevas versiones en esta prueba. INF-000030 sigue V8. Las **42 tablas y 7 secuencias** conservan todas sus huellas al cerrar sesión. Consola de la compilación final sin errores observados.

Evidencia privada fuera de Git en `.local/validation/`: `identity-red.log`, `identity-status-red.log`, `identity-final-green.log`, `identity-final-web.log`, `identity-real-proof.json`, `identity-pg-comparison.json`, `identity-final-native.json`, capturas `identity-search-inf30.png`, `identity-summary-final.png` e `identity-final-mobile-current.png`. El código fuente y pruebas son portables; estas evidencias contienen datos reales y permanecen locales.

## Límites y siguiente frente

La lectura del índice es una consulta, no una suscripción en tiempo real. Recargar actualiza los metadatos y abrir vuelve a comprobar el estado; el guardado conserva sus comprobaciones de revisión y cierre. El fallo del índice tiene manejo de error, pero no se interrumpió el servicio compartido para probarlo en el navegador. Los controles de móvil se verificaron en este recorrido, no en cada pantalla de la app.

EV continúa siendo una referencia local/histórica; no se implementó un correlativo central ni se descargaron todos los contenidos guardados al navegador. El índice sólo presenta identidad/estado y no adelanta la revisión esperada para guardar. Los datos y las exportaciones anteriores no cambiaron; no se regeneraron PDF/Word en este frente.

Siguiente: adaptadores comparables local/Jev/OpenAI y evaluación reproducible de clasificación/guardas, generación tipada con contexto y medición de uso. No se activaron APIs externas ni se enviaron corpus o documentos. UX, RAG, seguridad/operación y análisis/3D conservan el alcance del objetivo completo.
