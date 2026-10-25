# Hito 58 · Vínculo documental del informe

Implementado y validado localmente el 25-10-2026, America/Lima. Rama `codex/flujo-informes-local`. El objetivo completo de madurez continúa activo.

## Resultado

Un informe guardado sin documento de origen podía recuperar textos del mismo PDF como si fueran antecedentes independientes. Administración → Probar búsqueda → Desde informe permite ahora **Vincular documento**, con comparación de fotografías por SHA-256, selección explícita y guardado de una nueva versión. La OT y el nombre del archivo no establecen el vínculo. Si no hay coincidencias exactas, no se asigna un origen.

La comparación muestra documento, cantidad de imágenes distintas y páginas. La respuesta no contiene fotografías, base64 ni comprobantes internos completos. Requiere sesión de trabajador y acceso administrativo. Consultar/cancelar no escribe ni llama modelos. Confirmar exige revisión esperada y huella de la comparación vigente; un cambio concurrente devuelve 409. Finalizado permanece protegido con 423 y no se reabre automáticamente. Repetir la misma confirmación no crea otra versión.

El servidor conserva un comprobante `exact-photo-origin-v1` con fuente/huellas/páginas y fotos coincidentes. Un PUT normal no puede introducir, quitar ni falsificar ese comprobante, ni cambiar el documento de un vínculo protegido. El guardado común actualiza el informe existente sin consumir otro número INF. Fotos, textos, cotas, puntos, recetas y colores se conservan. El editor local no se sustituye desde administración; mantiene sus controles de revisión al guardar.

Las consultas históricas permanecen inmutables y reproducibles. Si el vínculo actual cambia su alcance, generar o resolver textos desde una consulta anterior recibe 409 antes de modelos/escrituras y requiere buscar de nuevo. No se borran ni reescriben propuestas/textos históricos ya guardados. El panel diferencia una consulta de V1 del informe actual V2 para evitar confundir el alcance anterior con el vínculo nuevo.

## Evidencia documental y preparación Docker

Antes de la prueba había nueve informes sin `sourceId`. Se vinculó sólo **INF-000014**, copia QA del informe real OT 2321, V1 → V2, todavía Borrador. Dos de sus 15 JPEG coinciden exactamente con fotografías de `local_hpi.evidence`, página 2, del documento de origen. El PDF original se verificó por SHA-256. El comprobante usa esas dos coincidencias, sin reglas por OT ni colores/casos fijados en código.

Los otros trece JPEG proceden de recortes históricos recomprimidos: **no coinciden por bytes** con los PNG del manifiesto privado. Se revisaron visualmente trece pares, equivalentes en composición; eso no demuestra igualdad de píxeles ni una coincidencia algorítmica. No se añadieron coincidencias aproximadas ni se declararon exactas esas fotos. Los otros ocho informes continúan sin vínculo; requieren evidencia propia.

`harness/build-source-photo-proofs.py` prepara un índice privado opcional desde manifiestos. Verifica PDF, identidad de fuente, imágenes y `asset-hashes.json`; confina rutas a DATA_DIR, limita tamaño/entradas, escribe atómicamente y conserva la copia anterior ante error. El servidor sólo acepta entradas cuyo UUID/SHA corresponden a la fuente PostgreSQL. Este índice representa procedencia local verificada; no es una firma de terceros ni una aprobación técnica.

El servicio opcional `photo-proof-index`, perfil `tools`, fija Python por digest, no tiene red/puertos/credenciales y sólo copia el script público a la imagen. Corpus y resultados se montan desde `.local/data`, excluido de Git y capas Docker. Ejemplo para el manifiesto existente:

```powershell
docker compose --profile tools run --rm --build photo-proof-index --manifest /data/original-preview/manifest.json --data-dir /data --output /data/source-photo-proofs.json
```

La primera preparación creó 13 entradas para los PNG verificados. No se usaron para declarar exactos los JPEG recomprimidos. Repetir mediante Docker devolvió `entries:13, added:0, reused:true`; índice idéntico, SHA-256 `6c6823fcaa8f496e01766aa61328b15726b5c35fb9f8b54b436b73d0face9c88`. El respaldo incluye este archivo opcional y comprueba su conservación antes/después de restaurar PostgreSQL.

## TDD y prueba del recorrido

[SDD R164](../specs/030-madurez-asistencia-segura.md#r164--vincular-el-documento-de-origen-con-evidencia) previo al código. Dos rojos de negocio: ruta ausente 404 frente a 401, y generación desde contexto antiguo 200 frente a 409 después del vínculo. Resultado final: **347/347 pruebas** sobre `hpi_test` tmpfs nuevo y retirado; cuatro pruebas Python del preparador. API y tres entradas web compiladas. El primer build TS detectó un estrechamiento de tipo incorrecto, corregido antes de activar la imagen.

Los casos aislados incluyen autorización, preview sin escrituras/modelos, fotos duplicadas por bytes, origen sin relación de OT, varias fuentes candidatas, índice inválido, ausencia de fotos, CAS/huella obsoleta, reintento idempotente, número INF conservado, vínculo protegido y cierre. Resolver/generar con alcance anterior falla sin escribir ni llamar modelos; lectura histórica intacta.

Navegador: abrir/cancelar la comparación conserva V1; confirmación explícita crea V2; recarga/reapertura conserva fuente y versión. Nueva búsqueda de Pistón/Recomendaciones excluye el documento propio. Reapertura de V1 muestra aviso histórico; V2 muestra un documento excluido. Verificar búsqueda reproduce 414 candidatos y tres referencias. Descarga nativa después de reabrir idéntica por bytes a la exportación del servidor; SHA-256 `fc1bff4ce0852ae035e799cd4bd2ee811539f1eedf0f9793464f587b18853180`. Escape desde el botón del diálogo devuelve el foco a Revisar origen; consola de la sesión final sin advertencias/errores observados.

Emulación 391×844: diálogo dentro del viewport, sin desbordamiento horizontal medido por DOM, cancelación y foco comprobados. **No es validación visual por captura ni prueba en un teléfono real.** `Page.captureScreenshot` agotó el tiempo en las pestañas de QA, también después de restablecer el viewport y abrir una pestaña nueva; las consultas y controles seguían respondiendo. No se atribuye una causa al fallo de captura. La apertura con el control de panel de Codex quedó en cola; no se automatizó la interfaz nativa de Codex. Pestañas temporales cerradas, sesión QA cerrada y visibilidad anterior restablecida; pestañas del usuario conservadas.

La consulta nueva utiliza el mismo texto de búsqueda que la anterior, con origen actualizado. Paquete de 3.067 bytes, 30 tokens del vectorizador E5 y tres referencias. Son medidas de esta consulta local; no son tokens de un LLM, ahorro de coste ni precisión mecánica. Las referencias aún necesitan revisión de zona/objeto/contradicción; no se aplicaron ni etiquetaron como técnicamente útiles. Entre consultas cambió además cobertura documental en R163: no atribuir diferencias de ranking sólo al vínculo.

## Conservación y recuperación

El contenido de INF-000014, excepto los tres campos nuevos de origen, coincide íntegramente con V1. Las 15 fotografías y la versión anterior coinciden exactamente. La proyección del cliente, descontando la revisión esperada, es idéntica; no expone `originLink`, `sourceId` ni `sourceDocument`.

De 52 tablas, **45 permanecen exactas**; nueve de nueve secuencias sin cambios. Los cambios esperados son el informe V2, su versión, muestra/evento de aprendizaje, vínculo a la misma clasificación, una consulta y un índice. Conservación adicional comprobada de las filas anteriores: 16 informes usando la fila V1 archivada para el único informe cambiado; 78 versiones, 63 muestras, 94 eventos, 32 vínculos de clasificación, 86 contextos y ocho índices. No se reejecutó clasificación ni se aprobó entrenamiento al vincular.

Auditorías finales sin fallos: 27 consultas/nueve índices/3.137 miembros; intención siete contextos/dos perfiles/una abstención/17 referencias; 12 propuestas/tres subconjuntos/32 párrafos; tres conjuntos/86 casos/diez grupos; cobertura documental cinco fuentes/161 fragmentos/118 con pieza/43 generales o sin identificar. Se mantiene la cobertura 5/43 y quedan 38 fuentes pendientes.

Respaldo `.local/backups/delivery-20261025-145240` restaurado en `restore-db/hpi_restore_check` tmpfs: 52 tablas/nueve secuencias exactas, SHA-256 del dump `450ef0ce2c5f4dd5f3a905b6a8037ae8f094e6deda8d034529e7e81ade433b6c`. Índice fotográfico copiado y verificado por el mismo hash antes/después de restaurar. La base final coincide con el respaldo restaurado. Contenedor de restauración y trece scripts/archivos temporales propios de API, más el dump temporal del contenedor DB, retirados; respaldo y evidencia privados conservados.

API/worker activos localmente con imagen `de19d5e06f30`; web con `50aab06948db`; vectorizador conservado. Sin marcadores ERROR/FATAL/Unhandled/Traceback en 35 minutos de logs API/worker/web. Esta comprobación acotada no sustituye seguimiento de producción. El conector GitHub devolvió 404 para el repositorio privado; la CLI configurada confirmó PR #2 OPEN en borrador sobre la rama correcta, sin fusión.

Evidencia privada en `.local/validation/r164-*`: rojos/verdes/builds, recibos, comparación fotográfica, snapshots/exports, replay, conservación y auditorías. No se generaron nuevos Word/PDF ni entregas y no se modificó su composición; su render no se repitió en este incremento. Sin proveedor externo, claves nuevas, fusión ni despliegue remoto.

## Siguiente paso

Revisar pertinencia de las referencias recuperadas por zona/objeto y trabajos, conservar abstención y ampliar cobertura documental con cotejo de fuentes. Los ocho informes sin origen y las 38 fuentes pendientes no se completan por inferencia de OT. Calibración/etiquetas independientes, acceso real Jev/OpenAI, guardas de generación, operación y análisis/3D continúan dentro del objetivo completo.
