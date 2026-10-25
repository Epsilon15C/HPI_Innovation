# Hito 29 · Borradores con fotografías

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. Contrato: [R133](../specs/030-madurez-asistencia-segura.md). El objetivo completo de madurez continúa activo.

## Resultado

La copia de trabajo usa IndexedDB nativo por informe, con transacciones y revisión local. Migra la lista heredada una sola vez sin escribir ni borrar sus claves de localStorage. Espera 350 ms después de editar y escribe sólo los informes que cambiaron; abrir/reconstruir un objeto con los mismos valores no crea una revisión. Las fotos no se serializan junto con todos los informes en cada tecla.

La captura muestra guardado pendiente, confirmado o fallido. Un conflicto entre pestañas conserva la edición anterior y ofrece reintentar o descargar la copia en memoria. Conservar en navegador y salir espera la transacción y permanece en el editor cuando falla. Guardar avance sigue siendo una operación PostgreSQL distinta. Una lista vacía queda vacía; no se inventan informes de demostración. Guardados funciona aunque no haya copia local.

## Pruebas y evidencia

- Rojo inicial: se ocultaba el fallo de escritura y se sustituía la lista vacía por demostraciones. Rojo adicional observado en UI: abrir sin editar provocaba una escritura innecesaria. Regresión añadida antes de corregir.
- Verde: **194/194** en `hpi_test` efímera y reconstruida. Migración atómica, copia heredada intacta, reapertura, conflicto, rollback al segundo registro, reintento, lista ilegible/vacía, no eliminar registros ajenos y escritura del único informe modificado. `fake-indexeddb` 6.2.6 es sólo dependencia de pruebas; no entra en el navegador.
- API y las tres entradas web compiladas en Docker. API y rag-worker activados con la misma imagen `sha256:1ed7be5bc3160bc84010708a6363cdd298ee8516ce58da28003091d3f86fb89d`.
- Navegador real: 16 registros heredados migrados; se abrió INF-000030/OT 2325, creando su copia local número 17. Se editó Referencia del cliente sin guardar en servidor, se recargó y se recuperó el valor. Foto de llegada visible e igual.
- Dos pestañas sobre ese informe: abrir sin editar permitió la siguiente edición; un cambio posterior desde la pestaña desactualizada mostró el conflicto. Descargar copia produjo JSON legible. Conservar en navegador y salir permaneció en el diálogo al fallar. La primera edición siguió presente tras recargar. Al terminar se restauró el campo original.
- Los dos JSON descargados contienen las **13 fotos** con datos idénticos a PostgreSQL y componentes, textos, puntos, recetas, colores y fuente iguales. Los guardados de limpieza fueron idempotentes: INF-000030 sigue en V8. Las **42 tablas y 7 secuencias** conservaron sus huellas; ninguna entrega ni informe anterior cambió.
- Las dos consolas de la compilación final no mostraron errores. Sesión del trabajador cerrada y pestañas propias retiradas.

Evidencia privada excluida de Git en `.local/validation/`: `drafts-red.log`, `drafts-noop-red.log`, `drafts-green-final.log`, `drafts-noop-web-final.log`, `drafts-native-proof.json`, `drafts-pg-comparison.json`, los dos JSON de recuperación y capturas `drafts-native-recovered.png`/`drafts-final-conflict.png`. Los archivos contienen material real y permanecen locales.

## Límites y continuación

Los fallos de cuota, denegación e interrupción se inyectaron en el emulador. La prueba nativa comprueba este perfil y estas fotografías, no una cuota garantizada ni retención permanente. El navegador puede retirar datos locales; Guardar avance en PostgreSQL y sus respaldos siguen siendo necesarios. La descarga JSON permite conservar y revisar datos, pero aún no tiene importación ni fusión automática.

Al estrechar una ventana de escritorio ya abierta, el preview conserva su estado y puede superponerse a la captura. El aviso mide 328 px sin desbordar en viewport 391 px, pero esa captura móvil no demuestra que quede visible sobre el preview. Este frente continúa pendiente; no se certifica el recorrido móvil completo.

No cambió el esquema PostgreSQL ni la exportación del informe, por lo que no se regeneraron PDF/Word. Las fuentes y fotos se cotejaron con el servidor. No se activó Jev/OpenAI ni se enviaron documentos a servicios externos. Continúan identidad visible EV/INF, comparación de proveedores y evaluación independiente de clasificación/guardas, generación tipada y los demás frentes del objetivo.
