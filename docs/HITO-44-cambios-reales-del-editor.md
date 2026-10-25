# Hito 44 · Cambios reales del editor

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R150](../specs/030-madurez-asistencia-segura.md). El objetivo completo continúa abierto.

## Resultado

Si editar y revertir, o aplicar una sugerencia y **Deshacer**, devuelve el contenido a la misma versión guardada conocida, el editor permite salir sin el aviso de cambios. Volver a abrir ese informe tampoco exige elegir entre dos copias iguales. Una edición real sigue mostrando el aviso y conserva las opciones de guardar o mantenerla sólo en el navegador.

La comparación incluye todos los campos persistibles: fotos y orientación, cotas, textos, decisiones, procedencia y recetas. Sólo excluye los cuatro metadatos raíz de almacenamiento y el mapa legado `componentes` que la API no envía. Identidad, código, revisión y estado se comprueban aparte. Propiedades en distinto orden y `undefined` opcional son equivalentes; listas, `null`, texto y campos nuevos siguen siendo relevantes.

Las bases conocidas quedan en memoria, con referencias a las estructuras inmutables y caché por objeto/base. No se serializan ni copian fotografías para comprobar cambios. Una base conocida no acredita que el servidor no haya cambiado entretanto: la lectura y el guardado mantienen su revisión esperada y conflictos originales. No se guardan cambios automáticamente.

El conjunto del editor se actualiza primero contra sus valores más recientes y React refleja ese resultado. Un guardado confirma su snapshot y fusiona el recibo con las ediciones que llegaron después, sin descartarlas. Una respuesta anterior no rebaja una base/revisión más reciente; un recibo de otro informe se rechaza. Recuperación, copia previa y bloqueo de Finalizado conservan sus contratos. El mensaje de recuperación distingue una copia pendiente de otra que coincide con el guardado conocido.

## Pruebas

- Rojo reproducido: después de Deshacer el texto, `savedAt` seguía ausente. Ocho pruebas nuevas cubren recuperación del estado de guardado, datos/fotos/campos futuros, listas y valores ausentes, identidad/revisión/estado, borradores nuevos, actualizaciones antes del render, guardado demorado con cambios pendientes o ya revertidos, recibo ajeno/atrasado, reapertura y caché invalidada. La comparación de una foto de 5 MiB pasa sin permitir `JSON.stringify`; no es un benchmark de capacidad.
- **268/268 pruebas** en PostgreSQL `hpi_test` tmpfs nuevo/retirado. API y tres entradas web compiladas. Sólo la web local fue actualizada; API/worker y esquema de trabajo permanecen sin cambios en este incremento. Web final `b34c42390df9`.
- Navegador real, INF-000030 / OT 2325 / V14: cambiar cliente muestra aviso; Cancelar y restaurar el cliente permite salir directamente. Reapertura sin elección redundante. Aplicar una referencia produce dos propuestas pendientes; Deshacer restaura texto/semáforo y permite salir sin aviso. Contacto editado/revertido en 391 px, sin aviso falso y sin desborde (376/376).
- Recarga de la web final y recuperación de una copia V14 idéntica: el mensaje reconoce la igualdad y permite salir sin aviso. Se conservó primero otra copia local, total 6→7. Descarga por UI de esa copia anterior a recuperar: contenido persistible completo idéntico al servidor, incluidas las 13 fotografías, decisiones, puntos, procedencia y cotas; `savedAt` recuperado. Sin guardar otra revisión en PostgreSQL.
- El caso de guardar mientras se edita se validó en el modelo de estado con una promesa controlada; no se retrasó artificialmente una petición ni se guardó un informe real para esa prueba. Los conflictos/persistencia de API se cubren en la suite aislada. Consola del recorrido nativo sin advertencias/errores; viewport restablecido y sesión/pestaña QA cerradas.

## Conservación y límites

**47 de 48 tablas y las siete secuencias idénticas** al inicio. Sólo `rag_contexts` 58→59 por la búsqueda explícita del ensayo; los 58 contextos previos conservan su huella exacta. Sin informes/versiones/archivos, propuestas, valoraciones, aprendizaje, corpus, vectores ni entregas nuevos. V14 conserva SHA-256 `b0d0e4411691d7cb225ee7d303fdddf51c74871c59dc9d89d8c262f8160b1aea`.

Respaldo `delivery-20261025-073111` restaurado en tmpfs: **48 tablas/siete secuencias idénticas**, SHA-256 del dump `4522771b0f2c7218d72380f146a3c58b56896f08bc4416d561c73307cc7b83ec`. Sin ERROR/FATAL observados en logs desde activación. Los temporales se retiraron; la consulta diagnóstica coincidió con el retiro del contenedor de restauración, sin reiniciarlo ni tocar la base de trabajo.

Evidencia privada `.local/validation/r150-*`. Sin nuevo formato/compositor ni exportaciones PDF/Word; no se hizo otro cotejo documental. Jev/OpenAI permanecen sin configuración ni llamadas externas. El objetivo completo incluye aún evaluación independiente del RAG/clasificación, generación/tokens, formato y operación; este cambio no lo completa.

Siguiente: preparar salida reproducible de contextos/valoraciones para comparar recuperación por documento/OT, excluyendo QA y conservando el estado pendiente de revisión técnica.
