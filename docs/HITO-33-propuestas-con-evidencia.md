# Hito 33 · Propuestas de recomendaciones con evidencia

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R138](../specs/030-madurez-asistencia-segura.md). El objetivo general permanece activo; la equivalencia completa del Word no está validada.

## Uso y alcance

En una pieza, abrir **Textos similares → Buscar según observación → Unir referencias**. La propuesta literal muestra hasta tres alternativas, sin casillas marcadas. Seleccionar sólo las que correspondan y Aplicar selección. Las citas y el uso quedan en detalles cerrados. El bloque ocupa el ancho de captura, oculta la lista original mientras se revisa y permite Volver a textos. Los textos frecuentes continúan al costado del campo. Aplicar añade a la recomendación actual; Deshacer restaura el texto anterior sólo si no hubo una edición posterior.

Unir referencias es selección literal local: **no es un LLM ni una simulación de OpenAI**. Redactar con IA se muestra sólo si el servidor tiene configuración externa válida. Jev/Decisions mantienen su función de clasificación. Primer flujo: recomendaciones de una pieza; ampliar otras secciones continúa pendiente.

Cambiar texto/pieza o cerrar descarta respuestas obsoletas; el callback comprueba otra vez la entrada antes de aplicar. El servidor revalida fuentes actuales, modelo local y pertenencia, también antes de reutilizar una propuesta conservada. El informe no se guarda ni finaliza automáticamente y sus colores no se aplican desde este flujo. Editar recomendaciones invalida las propuestas semánticas afectadas conforme a R132.

## Persistencia, proveedor y límites

`rag_proposals` conserva contexto, política/prompt/esquema, paquete mínimo/hash, modelo solicitado/resuelto, párrafos/citas, estado, uso y latencia de forma inmutable. Caché por contexto efectivo/política/modo/modelo; bloqueo PostgreSQL no bloqueante evita llamadas simultáneas idénticas. Rechazos y errores no se reutilizan como éxito. La procedencia en el snapshot remite a propuesta/contexto/selección, con pertenencia y texto verificados al guardar; copiar una pieza/informe retira ese vínculo de la copia y conserva el texto. El portal del cliente recibe el contenido, sin estas trazas internas.

Adaptador OpenAI Responses con JSON Schema estricto, prompt separado de datos, sin herramientas, `store=false`, sin conversación ni truncado automático. Paquete externo: pieza, observación, texto actual y referencias con alias; excluye las cabeceras de cliente, fotos, rutas, títulos y UUID. Esto no elimina posibles datos personales escritos dentro del propio texto: revisar su transferencia antes de activar. Guarda local en entrada/referencias/salida; citas literales exactas, campos limitados y rechazo de números nuevos respecto a observación/texto actual. No prueba fidelidad semántica de una paráfrasis ni criterio industrial: revisión técnica necesaria.

Límites por tentativa: 14.000 bytes de petición completa, 32.000 de respuesta, 800 tokens de salida y 20 segundos; sin redirecciones ni reintentos automáticos. Se rechazan respuesta incompleta, rechazo, modelo inesperado, formato/cita/uso inválidos e instrucciones. No son un presupuesto monetario acumulado ni una garantía universal contra inyección. La prueba de timeout de este adaptador usa un error de transporte simulado; no mide una cuenta remota.

Configuración opcional privada: `.local/auth/generation-providers.json`, independiente de clasificación y montada sólo para lectura. [Ejemplo sin credenciales](../examples/generation-providers.example.json). Ausencia/error/desactivación impiden generación externa; no hay fallback. El nombre publicado/configurado es `gpt-6-luna`; se comprueba solicitado/resuelto, sin afirmar que el nombre fije pesos internos inmutables. Tokens reportados se conservan, desconocidos null y cero reportado cero; local no atribuye tokenización ni consumo a un LLM.

Fuentes oficiales consultadas: [Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna), [estado sin almacenamiento](https://developers.openai.com/api/docs/guides/conversation-state) y [límites/respuestas incompletas](https://developers.openai.com/api/docs/guides/reasoning). El contrato remoto se probó con fixtures, sin claves externas configuradas, llamadas reales ni calidad/consumo remotos medidos.

## Pruebas y datos reales

- Rojo de negocio: POST de propuesta ausente, 404. Verde **212/212** en PostgreSQL efímero nuevo. Cubre esquema/citas/números/guardas, modelo/uso/rechazo/incompleto/tamaño/429/timeout simulado, configuración ausente, ninguna llamada local, contexto/fuente/caché, dos solicitudes simultáneas con una sola llamada de transporte, autorización, inmutabilidad, rollback, guardado/reapertura y copia sin vínculo ajeno.
- API y tres entradas web Docker compiladas. API y rag-worker activos: `sha256:6398dd96de0cff66fda23a3f2e8cbd26f1e24cc6fb797070b653230b96c29682`; web final `sha256:e64e7e98d70e13afb56fa4480bf555a5fa8ff8ad26614b8d8d019b1030073f56`.
- INF-000030 / OT 2325: contexto real, propuesta literal reutilizada, cita de otro informe, selección explícita de un párrafo, aplicación y Deshacer exacto. V9 conserva texto/procedencia al reabrir desde Guardados. Tres contextos nuevos y una propuesta local; **cero llamadas al proveedor**. En 391 px, documento 376 px y propuesta 306 px, sin desborde observado. Consola del recorrido sin errores/advertencias observados; sesión QA cerrada.
- App exportó V9 como PDF ARC-000023 y Word ARC-000024. Ambos tienen ocho páginas. Word contiene 133 nodos de texto editable y 14 medios incrustados; el párrafo figura en su XML y PDF renderizado. Sin recursos externos activos; el enlace mailto del pie coincide con la plantilla. Descargas de la prueba movidas a la carpeta privada HPI tras cotejar hashes.
- Se revisaron las ocho hojas de ambos archivos en mosaico y la página afectada del Word a mayor resolución. El párrafo/fotos se conservan sin recorte en esa página. **Se detectó una discrepancia previa de formato dimensional**, detallada abajo; no presentar esta inspección como equivalencia total de Word/PDF ni como prueba en Microsoft Word de escritorio.
- El contenido original V8 se restauró por CAS en V10: hash y JSON íntegros iguales, 13 fotos, colores/puntos/recetas originales. V9 y sus dos archivos permanecen identificados en el historial QA; no se emitió ninguna entrega a clientes. Reapertura de V10 en navegador con texto original comprobada.
- Las 38 tablas anteriores no afectadas conservan sus huellas. Para las siete tablas con acciones QA, se reconstruyeron las filas anteriores excluyendo sólo los nuevos registros y reemplazando los metadatos de esa copia por su fila original: las siete coinciden exactamente con el respaldo previo. Secuencias de archivos 22→24 y guardados 37→39 por las operaciones registradas; las otras cinco intactas. Sin renumerar informes existentes. Corpus/configuración 2/datasets/evaluaciones de clasificadores/entregas intactos.
- Respaldos previo `delivery-20261025-014716` (45 tablas/7 secuencias) y final `delivery-20261025-020359` (46/7) restaurados idénticos. Evidencia, textos, archivos, renders y copias fuera de Git en `.local/validation/proposal-*`.

## Comprobación documental replicable y siguiente corrección

Windows no tiene LibreOffice. Se renderizó con el script de la skill Documents dentro de un contenedor offline; además queda un verificador independiente del plugin en [check_document.py](../harness/check_document.py) y [Dockerfile.document-check](../harness/Dockerfile.document-check). Sólo es QA de exportaciones propias, no un servicio desplegado. Recibe carpeta de entrada sólo de lectura y una salida acotada, sin red ni escritura del sistema raíz.

Desde la raíz del repositorio, colocar un Word exportado propio en la carpeta privada de entrada y ejecutar:

```powershell
New-Item -ItemType Directory -Force .local/validation/document-input,.local/validation/document-output
docker build -f harness/Dockerfile.document-check -t hpi-document-check:local .
docker run --rm --network none --read-only --tmpfs /tmp:rw,size=1g -v "${PWD}/.local/validation/document-input:/input:ro" -v "${PWD}/.local/validation/document-output:/output" hpi-document-check:local /input/informe.docx --output /output
```

Comprobado en el Word real con un texto esperado privado: LibreOffice 7.4.7.2, ocho páginas, texto editable y párrafo presente. Imagen QA usada `sha256:7f37d3120fe2214b78df66a4e235ebac3ccc1db5656fa2069f6b08573db2495b`. Pip está fijado; una reconstrucción puede actualizar paquetes APT, por lo que se registra versión/digest y se vuelve a validar.

**R139 pendiente:** en esta copia sin lecturas dimensionales, el PDF conserva los esquemas originales y el Word produce una hoja casi vacía con cabecera de tabla. No se introdujo con R138, pero contradice el formato esperado. Corregir el control dimensional Word con esquemas y celdas editables coherentes con el preview, incluidas unidades y piezas multietapa; no ocultar la discrepancia ni sustituir la hoja por una imagen plana del PDF. Después continuar generación de otras secciones, evaluación técnica/API, controles operativos y análisis/3D del objetivo completo.
