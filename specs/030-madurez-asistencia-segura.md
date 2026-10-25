# Madurez del producto · Asistencia segura y evaluable

Objetivo activo de Bryan, 24-10-2026: producto más maduro, UX/UI sencilla, automatización, RAG y generación eficiente en tokens, evaluación de Jev/alternativas nativas de OpenAI, seguridad y análisis modernos con 3D en el sistema. No se considera alcanzado por entregar un incremento aislado.

Precisión de Bryan: **Jev de TypeSafe**, clasificador con entrada de texto y puntuaciones por categoría; no JEPA. Evaluar también la alternativa OpenAI y añadir protección ante prompt injection. Una similitud coseno, una probabilidad del proveedor y una evaluación técnica humana son magnitudes distintas.

## Frentes y evidencia de cierre

1. Captura/consulta: menos pasos, mensajes útiles, revisión en el contexto de la pieza, accesibilidad y funcionamiento móvil; validar flujo real de trabajadores/clientes y guardado/exportación.
2. RAG y calidad: fuentes/versiones, exclusión/cuarentena, búsqueda híbrida, contexto acotado, evidencia, correcciones humanas y conjunto de evaluación separado por documento/OT; medir recuperación, abstención, error por clase y calibración con etiquetas revisadas.
3. Decisión y generación: adaptadores comparables local/Jev/OpenAI, abstención, presupuesto y medición de entrada/salida/caché/latencia. Generar sólo propuestas de secciones con citas y aplicación explícita/Deshacer; no inventar clientes, cotas, tolerancias, fotos ni trabajos realizados. Exportar con la plantilla existente y verificar PDF/Word completos.
4. Seguridad/operación: límites de entrada, separación instrucciones/datos, detector de señales de inyección, salida tipada, autenticación/roles, aislamiento por cliente, auditoría, restauración y Docker replicable. Probar entradas adversarias y flujos permitidos. Ningún filtro aislado garantiza ausencia de ataques.
5. Análisis/3D: indicadores basados en PostgreSQL con estado y procedencia; navegación desde pendiente → pieza → foto/punto; análisis de evolución/cobertura sin presentar predicciones como hechos o aprobación industrial. Validar rendimiento y comprensión, sin recargar pantallas.

## R129 · Explicación y reutilización de clasificación

Persistir por cláusula el candidato principal, alternativa, similitud, margen y motivo de abstención; conservar entradas/configuración/modelo inmutables. Consultar la ejecución con sesión de trabajador, verificar que pertenece al texto actual y mostrar un apartado compacto Revisar propuesta junto al semáforo. El cliente recibe niveles/fotos, no estos datos internos. Históricos sin diagnóstico no se reescriben: pedir una ejecución nueva si se necesita detalle.

Versionar el formato de ejecución como `semantic-local-v1.audit-v1`; la fórmula y los umbrales de configuración no cambian. Reusar una ejecución por hash de entrada, versión de configuración, motor/formato y perfil exacto; comprobar salud/perfil antes de reutilizar. Cachear vectores de ejemplos por instancia del adaptador/modelo/textos con memoria acotada; no cachear errores ni mezclar perfiles. Una respuesta antigua no debe aplicarse si cambia el texto o se cierra el editor.

TDD: abstención explicada, varios niveles, consulta autenticada, fuente/configuración exactas, fuente obsoleta en UI, igualdad antes/después, caché sin nuevas llamadas de embedding para misma entrada, cambio de perfil/configuración y modelo caído.

## R130 · Primera capa contra instrucciones en datos

Detector local versionado de señales conocidas (cambio de rol, ignorar instrucciones, exfiltrar secretos y ejecución de comandos), con Unicode normalizado y límites. No es un clasificador de daño ni un certificado de seguridad. Mantener texto original y motivos; no borrar silenciosamente frases ni obedecerlas.

Clasificación: revisar observación y recomendación de cada componente y punto. Si hay señales, abstenerse para ese objetivo y sus puntos, registrar `unsafe_text` y no enviarlo al vectorizador/proveedor; los objetivos limpios pueden continuar. Rechazar ejemplos contaminados. RAG: poner fuentes nuevas contaminadas en cuarentena, y revisar otra vez al buscar/resolver para no confiar sólo en importaciones previas. No ejecutar herramientas, abrir URLs, compartir, guardar ni aprobar a partir de contenido recuperado.

TDD: ataques en español/inglés, roles y caracteres invisibles; texto mecánico permitido; observación maliciosa aunque haya recomendación normal; consulta/resolución de fuente previa contaminada; ninguna llamada al modelo para el texto bloqueado. Las pruebas de señales conocidas no prueban cobertura universal: evaluar después clasificadores especializados y ataques nuevos.

## R131 · Contexto por sección, acotado y reproducible

Preparar en el servidor un paquete de datos para una sección y una pieza, a petición del trabajador. Entrada permitida: identificadores del borrador/pieza, nombre de pieza, observación, texto actual y sección (comentario/recomendacion/conclusion/trabajo). No aceptar el informe completo, cabeceras de clientes, fotos, base64, instrucciones ni un proveedor elegido desde el corpus. Buscar sólo fuentes actuales, válidas y habilitadas, excluyendo el informe actual y con el perfil de embeddings vigente.

Conservar hasta tres textos literales completos, sin truncarlos, dentro de 6.000 bytes UTF-8 del paquete JSON serializado completo. Deduplicar sólo equivalencias de mayúsculas/espacios/Unicode, también respecto a líneas/párrafos completos del texto ya escrito; no fusionar frases por similitud ni perder negaciones, números o condiciones. Seguir buscando candidatos cuando uno no cabe, contiene variables sin completar o señales de instrucciones. Conservar ID/cita, versión, modelo, puntuación y procedencia permitida (páginas/archivo/hash); otros metadatos arbitrarios no entran en el paquete. Los textos son datos sin autoridad y requieren revisión técnica. El límite también cuenta las claves, comillas y escapes JSON.

Guardar paquete, solicitud, huellas, política de selección y contadores de descarte en una tabla PostgreSQL inmutable. GET protegido permite reproducir la selección histórica, aunque luego cambie una fuente; aplicar un texto siempre vuelve a resolver la fuente actual. No reutilizar un paquete histórico como autorización para aplicar fuentes deshabilitadas. La estimación nominal `ceil(bytesUTF8 / 3)` se identifica como orientativa, no es tokenización del proveedor ni un límite garantizado de tokens. Uso real y coste permanecen sin medir hasta ejecutar un proveedor.

En captura, una acción compacta Textos similares junto a recomendaciones usa la observación actual, sin duplicar el formulario ni reintroducir el apartado retirado de Antecedentes y sugerencias. Buscar es explícito; resultados propios de la pieza, escritura libre y aplicación individual con Deshacer. Cambiar pieza/textos o cerrar cancela/descarta respuestas antiguas; resolver no puede sobrescribir ediciones concurrentes. La procedencia queda en un detalle cerrado; bytes, estimación y hashes se consultan en la traza protegida, sin recargar la captura con identificadores técnicos. Conservar el ID de contexto en la procedencia del texto aplicado al guardar. Este incremento prepara contexto y recuperación extractiva; no simula generación Jev/OpenAI ni activa APIs externas.

TDD: presupuesto medido sobre JSON UTF-8 real (acentos/escapes), duplicados con negaciones distintas, sección/identidad, exclusión del propio informe, metadatos no permitidos, fuente deshabilitada entre búsqueda y aplicación, trazabilidad inmutable/reapertura autenticada, señal de inyección antes de vectorizar y modelo caído. Validar además UI con un informe real y móvil.

## R132 · Editar, guardar y actualizar el semáforo desde captura

La referencia única de clasificación del informe se conserva para históricos. Las nuevas ediciones usan procedencia por componente/punto: `workAssessmentSource={type:'classification',runId,status:'current'|'stale'}` o `{type:'manual'}`. No migrar ni reescribir versiones/entregas antiguas. Al editar un histórico con ejecución global, trasladar sus asociaciones a cada objetivo antes de aplicar el cambio; conservar la ejecución anterior como referencia histórica.

Si cambia observación/recomendación de un componente, sólo sus propuestas automáticas y las de sus puntos pasan a stale, sin colores. Si cambia observación/vínculo de un punto, sólo su propuesta automática queda pendiente. Los estados manuales y las propuestas de piezas no afectadas permanecen. Cambios de fotos, cotas o posición 3D no invalidan una decisión exclusivamente textual. Guardar un pendiente no exige ejecutar el modelo. Deshacer texto no restaura colores antiguos por suposición: Actualizar semáforo puede recuperar una ejecución idéntica del caché.

El punto con estado propio pendiente no hereda el color de su pieza. `workAssessmentIndependent` distingue una asignación propia vacía de Usar estado de la pieza; el cliente recibe este indicador funcional, sin IDs de ejecuciones ni procedencia interna. El visor, flechas, lista y proyección deben coincidir.

Actualizar semáforo estará disponible junto al editor, sin abrir el 3D; la misma operación se reutiliza en el visor. Clasificar conserva correcciones manuales explícitas y no se aplica si cambió el texto durante la solicitud o el informe se finalizó/cerró. El técnico puede volver de Manual a propuesta expresamente desde la revisión de esa pieza/punto. Ninguna de estas acciones guarda/finaliza automáticamente ni aprueba técnicamente.

PostgreSQL guarda el origen en el snapshot y vínculos inmutables por informe/revisión/objetivo/ejecución, estado, niveles y hashes de entrada original/actual. Validar pertenencia al informe, texto/parentesco y niveles exactos de cada propuesta current; stale sólo con niveles vacíos. Rechazar referencias ajenas, niveles alterados, estados inválidos y conflictos de revisión sin escritura parcial. Una decisión manual no se atribuye al modelo. El contrato global anterior sigue validándose sin relajar sus comprobaciones.

TDD: editar una de dos piezas clasificadas y guardar/reabrir sin inferir, puntos afectados/independientes, corrección manual conservada al editar/reclasificar, fotos/cotas sin cambios de origen, mezcla de ejecuciones válidas, referencia ajena/niveles falsos/pending con color rechazados, inmutabilidad/rollback, histórico global y cliente sin metadatos privados. Validar UI real de edición → pendiente → guardar → abrir → actualizar desde captura, más 391 px. Copiar/duplicar debe desvincular propuestas de la identidad anterior sin alterar originales.

## R133 · Recuperación de borradores con fotos

Fallo observado durante R132: `QuotaExceededError` al serializar los informes/fotos en `localStorage`. `saveEvaluations` sólo escribe el error en consola; no garantiza conservar los cambios en el navegador. Los guardados PostgreSQL de la prueba se verificaron por revisión/hash y no fallaron. No afirmar recuperación de cambios sin guardar ni consola limpia.

Siguiente incremento: almacenamiento asíncrono de borradores/imágenes adecuado (IndexedDB), preservando la copia heredada durante la migración. Evitar serializar todas las fotos en cada tecla, mostrar guardado/errores reales y no sobrescribir silenciosamente cambios de otra pestaña. No sustituir datos ausentes o ilegibles por informes/clientes de demostración. Conservar separación entre borrador del navegador y Guardar avance en PostgreSQL; ningún cierre/finalización automático.

Aceptación: migración y reapertura exactas con varias fotos reales, cambios aún sin guardar en servidor, almacenamiento lleno/denegado y aviso visible, interrupción de escritura, dos pestañas y preservación de la copia anterior. No eliminar cachés/archivos antiguos como solución al límite sin recuperación comprobada. No estaba implementado en R132; resultado del incremento en [hito 29](../docs/HITO-29-borradores-con-fotos.md).

Contrato de implementación R133, 25-10-2026: IndexedDB nativo `hpi-worker-drafts-v1`, almacenes de informes y metadatos, transacciones atómicas y revisión local por ID. Cada pestaña conoce las revisiones que leyó; escribir con una revisión anterior falla y conserva la copia nueva, sin borrarla ni mezclarla. Sólo se escriben los registros modificados, con espera breve tras edición y cola ordenada. Las fotos se conservan íntegras; no serializar todas las evaluaciones en cada tecla.

Primer acceso: leer copia v02/v01 heredada, validar identidad/listas, migrar y marcar la importación en una sola transacción. La clave heredada permanece intacta; tras confirmar la migración IndexedDB es la copia de trabajo. Lista vacía válida significa vacía, nunca demo. Si la copia heredada es ilegible, no inventar ni sobrescribir datos; mostrar error y permitir acceder a Guardados en PostgreSQL. El inicio espera la lectura local antes de permitir edición. Ningún guardado local crea una revisión ni un informe en PostgreSQL.

La captura muestra si el borrador está pendiente, guardado en este navegador o si falló. Reintentar conserva el estado en memoria; ante conflicto o fallo permite descargar la copia de recuperación. Conservar en navegador y salir espera confirmación de la transacción y no navega si falla. Guardar y continuar conserva su contrato PostgreSQL; el historial del servidor y el borrador recuperado son estados distintos. Abrir Guardados debe funcionar aun cuando la lista local esté vacía.

Pruebas: emulador IndexedDB fijado sólo como dependencia de desarrollo para transacciones/migración/CAS y fallos simulados, más navegador real para persistencia nativa, fotos, recarga y navegación. Una prueba simulada no demuestra la cuota o retención del navegador real. No hay borrado automático del almacén, ni solicitud de permisos persistentes ni activación de proveedores externos.

Abrir un informe o reconstruir sus objetos sin modificar valores no crea una revisión local. Comparar sólo los registros candidatos, sin serializar sus fotos otra vez. El conflicto se comprueba al escribir cambios efectivos; no sobrescribir una edición ajena para resolverlo. La descarga JSON conserva la copia en memoria, pero este incremento no incluye importador ni fusión automática.

Validación local 25-10-2026: 194 pruebas aisladas aprobadas, API y tres entradas web compiladas/activadas en Docker. Navegador nativo migró 16 registros anteriores; edición de INF-000030 con 13 fotos recuperada tras recarga sin guardar en servidor. Dos pestañas: edición desactualizada rechazada con aviso/descarga, primera edición conservada al recargar y salida retenida al fallar la copia. Campo de prueba restaurado. JSON descargados cotejados con PostgreSQL: fotos/textos/puntos/recetas/colores iguales; V8 y las 42 tablas/7 secuencias mantienen sus huellas. Sin errores observados en las dos consolas de la compilación final. Cuota/denegación/interrupción se simularon en el emulador; no se llenó ni se borró el almacenamiento del usuario. Persiste el frente de preview que se superpone al estrechar una ventana ya abierta; no afirmar recorrido móvil completo.

## R134–R135 · Captura adaptable e identidad visible

R134: al cruzar desde escritorio a 900 px o menos, plegar el preview; a 780 px o menos, plegar la navegación. Usar cambios de media query, no cerrar un panel abierto manualmente por cada píxel de resize. Volver a escritorio no reabre paneles automáticamente. Conservar ficha, pestaña y cambios; los botones mantienen apertura/cierre manual. Validar escritorio → móvil → escritorio con informe real, sin superposición automática ni pérdida de datos.

R135: el código INF del informe guardado es su identificador visible principal en Resumen, Evaluaciones y captura. Conservar EV como referencia histórica secundaria; no renumerar ni reescribir versiones, archivos o entregas. Obtener correspondencias protegidas por UUID desde el índice ligero de guardados, nunca por coincidencia de EV, OT o cliente. La lectura del índice no reemplaza borradores ni adelanta su revisión esperada; un fallo de red no bloquea captura local y debe dejar visible el estado de consulta.

Los borradores aún sin código INF muestran su EV y estado Sin guardar; no afirmar que ese correlativo de navegador sea único entre equipos. Identificar borradores con EV repetido usando además una referencia local estable derivada de su UUID. Buscar por INF/EV/OT/cliente/nombre de OT sin mezclar identidades; abrir siempre por UUID. El título de captura y los diálogos usan la misma identidad principal. No alterar encabezados ni nombres de archivos por esta mejora de navegación.

Precisión de la prueba nativa: el índice confirmado del servidor también determina si la fila está Finalizada, por encima de un estado local antiguo. Es metadato de presentación; no adelantar revisión esperada ni sustituir texto/fotos. Los contadores del Resumen describen esta lista del navegador: total, en edición, finalizados y sin guardar; no presentar emisión/aprobación técnica como operaciones activadas. El bloqueo al abrir sigue comprobándose contra el servidor. Probar el caso local Borrador/servidor Finalizado antes de dar la fila por validada.

TDD: dos UUID con el mismo EV reciben sus INF propios; un EV coincidente ajeno no presta su código ni revisión. Un borrador no adopta el INF de otra OT y la combinación del índice no modifica sus datos. Validar búsqueda INF y apertura correcta, copia local recuperada y metadatos del servidor intactos. Este frente no implementa un correlativo EV central ni unifica el contenido de todos los informes en memoria.

Implementado/validado localmente, 25-10-2026: rojo de identidad y estado antiguo → 197/197; API y tres entradas web Docker. Los 15 informes guardados resuelven su INF por UUID, incluidos tres EV-2332 de distintas OT. Navegador: búsqueda/apertura INF-000030/OT 2325 e INF-000010/OT 2323, lector y diálogo INF-000011/OT 2328 correctos; Finalizado visible, filtro y sólo lectura comprobados. Cambio 1280/901/391/410 px conserva texto/pestaña, pliega los paneles al cruzar límites, devuelve foco y permite reapertura manual sin cierre por cada resize. Campo temporal restaurado. Huellas idénticas de 42 tablas/7 secuencias, V8 intacta y consola final sin errores observados. [Hito 30](../docs/HITO-30-captura-adaptable-identidad.md).

## Opciones investigadas, sin activación externa

Fuentes oficiales consultadas el 24-10-2026:

- [TypeSafe Jev 1.14](https://typesafe.ai/blog/jev-1-14): versión anunciada el 14-10-2026; funciones de imágenes/caja experimentales. [Introducción](https://docs.typesafe.ai/introduction), [API](https://api.typesafe.ai/redoc). Verificar el modelo disponible en la cuenta y fijar su versión antes de medir.
- [OpenAI Decisions](https://developers.openai.com/api/docs/guides/decisions): beta documentada con `gpt-6-luna`, endpoint `/v1/decisions`, preguntas predicate/choice/score y distribuciones. No confundir con generación de párrafos.
- [Responses y Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) para extraer/generar JSON tipado; [File Search](https://developers.openai.com/api/docs/guides/tools-file-search) implica subir archivos a un servicio alojado. El corpus actual permanece en PostgreSQL/local; no hay subida automática.
- [Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching): separar prefijo estable y datos variables; medir tokens realmente reportados por proveedor. Caché no sustituye recorte/deduplicación de contexto.
- [Seguridad de agentes](https://developers.openai.com/api/docs/guides/agent-builder-safety): separación de datos y control, validación y defensa en capas. No prometer un filtro infalible.

Comparación posterior con el mismo conjunto versionado y etiquetas revisadas: precisión/recall por clase, matriz de confusión, abstención, calibración de probabilidades, errores de inyección y falsos positivos, latencia p50/p95 y tokens/coste observados. La disponibilidad de cuenta, credenciales, coste y transferencia de datos deben estar identificados; no inventar resultados de APIs no ejecutadas. Integración y prueba local no equivalen a despliegue ni a certificación industrial.
