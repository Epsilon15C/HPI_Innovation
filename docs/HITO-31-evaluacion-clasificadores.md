# Hito 31 · Evaluación de clasificadores

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R136](../specs/030-madurez-asistencia-segura.md). El objetivo completo de madurez continúa activo.

## Uso y comportamiento

Abrir Administración, entrar con su clave y seleccionar **Clasificadores**. Elegir una versión guardada y una pieza; Evaluar ejecuta sólo los proveedores seleccionados. Local está disponible para la prueba actual. Jev/OpenAI permanecen sin configurar y sus casillas están deshabilitadas. Las últimas 30 evaluaciones se abren con Ver; el resultado recibe foco y muestra cláusulas, puntuaciones, modelo y uso disponible.

El servidor resuelve el snapshot por UUID/revisión y proyecta sólo campos de texto necesarios desde PostgreSQL. La selección no descarga ni procesa las fotos. La comparación se guarda en una tabla inmutable, separada del informe: entrada/hash, configuración/hash, política completa de preguntas/rúbricas/umbrales, modelos solicitado/resuelto, resultado y mediciones. No cambia colores, finalización, versiones ni entregas; captura conserva el clasificador anterior.

Los tres adaptadores comparten separación de cláusulas y ejemplos de configuración. El local conserva similitud coseno y sus umbrales. Jev usa Noul y OpenAI Predicate: preguntas binarias independientes por nivel, más revisión de instrucciones maliciosas. Permiten varios niveles sin forzar una distribución excluyente. La pieza requiere revisión si falta resolver una cláusula; rechazos, respuestas inválidas, incertidumbre y contradicciones no generan colores.

Antes de transmitir se aplica el detector local de señales. HTTP usa destinos fijos, sin redirecciones, una tentativa, 15 segundos y límites de 48.000/128.000 bytes de petición/respuesta. Los textos son datos sin autoridad y no activan herramientas. Uso desconocido queda null/—; cero reportado se conserva como cero. No se convierten similitudes en probabilidades ni bytes en tokens supuestamente medidos. Los límites no garantizan un coste máximo monetario ni protección universal frente a inyección.

La política vigente `decision-comparison-v1.1` pide revisar tanto los textos de la pieza como los ejemplos en la guarda remota. Las dos trazas locales iniciales conservan su política v1 completa e inmutable; no hubo llamadas remotas con esa versión. Cambiar la guarda no reescribe las evaluaciones históricas ni cambia su resultado local.

## Pruebas y datos reales

- Rojo: la operación de evaluación no existía; la prueba recibió 404. Verde final **204/204**, sobre PostgreSQL efímero nuevo. Incluye acceso administrativo, snapshot/pieza correctos, rechazo de pertenencia ajena, lectura ligera, inmutabilidad y guardados intactos.
- Contratos remotos probados con respuestas simuladas: nombres/tipos de preguntas, probabilidades, combinación de niveles, abstención/rechazo, formato inválido, cambio de modelo, 429 y límites. Configuración ausente/corrupta no activa proveedores ni expone claves. Servidor HTTP de prueba dentro de Docker verifica timeout y que no se siga una redirección. No es una prueba de las cuentas/API reales.
- API y tres entradas web compiladas en Docker. API y rag-worker activados desde la misma imagen `sha256:6988a260ffdada487cdead9f15fa9bf918408fd72be8e6229727975c5f7b40c4`; el proxy se renueva al cambiar la API. No se añadieron SDKs ni dependencias de proveedor al navegador.

| Caso local real | Resultado conservado |
|---|---|
| INF-000030, OT 2325, V8, Vástago | Trabajo menor + Requiere trabajo. Tres cláusulas aceptadas. |
| INF-000022, OT 2333, V6, Elementos sellantes y accesorios | Pendiente: una cláusula aceptada y otra con margen insuficiente. El texto literal permanece en la evidencia privada. |

Las dos evaluaciones se reabrieron después de recargar y entrar de nuevo a Administración. Una ejecución independiente con el modelo local reprodujo exactamente textos, decisiones y puntuaciones de las cláusulas. En estas dos mediciones guardadas: 273,854 y 26,659 ms, con modelo/cache ya disponibles; no constituyen un benchmark. Tokens locales sin medición, mostrados como —. El panel cabe en 391 px sin desborde en el recorrido probado y no se observaron errores de consola durante ese recorrido.

Las huellas de las **42 tablas anteriores y 7 secuencias** permanecen idénticas. La única tabla nueva es `decision_evaluations`, con dos registros; las versiones siguen V8/V6 y no se generaron PDF/Word. Respaldo previo `.local/backups/delivery-20261025-005511` restaurado 42/7; final `delivery-20261025-010418` restaurado 43/7, idénticos a cada origen. Evidencia privada en `.local/validation/decisions-*`: rojo/verde, compilaciones, pruebas reales/reproducción, conservación, consola y capturas. Fuentes, fotos, claves y respaldos fuera de Git.

## Configuración externa y límites

La configuración privada opcional es `.local/auth/decision-providers.json`, montada sólo para lectura en la API. [Ejemplo sin credenciales](../examples/decision-providers.example.json). La ausencia deja todo externo deshabilitado. Para una comparación futura: disponer de acceso API, comprobar los modelos de la cuenta, fijar una versión Jev y configurar clave/activación/permiso de transferir texto en ese archivo local; nunca pegar claves en chat ni Git. Reiniciar `api` y `rag-worker` con `docker compose restart api rag-worker` carga esa configuración. Configurar no ejecuta una evaluación: la acción explícita del panel selecciona los proveedores.

La petición externa incluiría observación/cláusulas de la pieza y textos/etiquetas de los ejemplos vigentes; excluye cliente, cabeceras, IDs de informe, fotos, rutas y metadatos arbitrarios. Revisar esa transferencia y el consumo antes de activarla. El archivo privado aún no existe en este equipo: no se llamó a proveedores externos ni se midieron sus precios, latencias, calidad o tokenización. Los umbrales 0,8/0,2 y guarda 0,1 son política de ensayo propuesta, no calibración ni aprobación industrial. Continúan conjunto etiquetado independiente, comparación real de proveedores, generación tipada con contexto y medición, RAG, controles operativos y análisis/3D del objetivo completo.

Fuentes oficiales consultadas el 25-10-2026: [TypeSafe System One/OpenAPI](https://api.typesafe.ai/openapi.json), [probabilidades y confianza](https://docs.typesafe.ai/confidence), [OpenAI Decisions](https://developers.openai.com/api/docs/guides/decisions) y [referencia de la API](https://developers.openai.com/api/reference/resources/decisions/methods/create). La página principal de Decisions ya declara disponibilidad general; la cuenta propia no fue comprobada. Las respuestas de ensayo comprueban el adaptador, no esa disponibilidad.
