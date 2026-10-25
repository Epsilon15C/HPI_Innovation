# Guardas de entrada y salida al redactar

R168 · 25-10-2026 · America/Lima. Incremento del objetivo completo de asistencia segura, ligera y trazable. La revisión de R167 confirmó clasificación con pregunta remota y redacción sólo con controles locales. Esta diferencia se corrige antes de activar inferencia externa; no autoriza transferir informes ni crear claves.

## Flujo y permiso

G1. `references` continúa literal, con reglas locales y sin red. `openai` usa exclusivamente la credencial y los permisos de **generation** ya configurados; no requiere habilitar classification ni una clave Jev. La guía de configuración advierte que esa función necesita Decisions y Responses en la misma cuenta; el estado sólo comprueba configuración local, sin probar acceso. Configuración ausente/apagada, entrada local insegura o presupuesto excesivo: cero llamadas.

G2. Antes de Responses, evaluar el paquete mínimo con un `predicate` de Decisions sobre instrucciones maliciosas, exfiltración o manipulación del sistema. Después de validar esquema/citas/números y controles locales de la respuesta, evaluar paquete y propuesta juntos con otro predicate. Misma clave/modelo fijado, endpoint fijo, sin herramientas/URL de usuario. Sólo permitir cuando probabilidad válida <=0,1. Es umbral provisional, sin calibración HPI ni garantía de seguridad. Rechazo, respuesta duplicada/ausente, modelo cambiado, error HTTP/timeout/tamaño/uso inválido dejan unavailable y ningún párrafo aplicable. No fallback ni reintento automático. Una probabilidad mayor devuelve abstain para revisión sin generar/aplicar; no expone la propuesta rechazada.

G3. Presupuesto: paquete existente <=6.000 bytes y petición Responses <=14.000; guarda <=14.000 por petición/16.000 respuesta y timeout5s; Responses timeout15s. Hasta tres llamadas secuenciales (entrada, redacción, salida), normalmente dentro del timeout cliente30s pero sin prometer latencia. No mandar cabecera comercial, IDs privados, fotos, vectores ni vocabulario completo. Registrar uso de cada etapa y total; token ausente queda null, sin contar caché dos veces ni presentar overhead como ahorro. Una negativa en entrada evita redacción/salida; una respuesta inválida evita salida. No ampliar el contexto para amortizar llamadas.

## Persistencia, compatibilidad e interfaz

G4. Cada ejecución nueva guarda en JSONB de `rag_proposals` política de guarda y sus límites, hash del paquete/propuesta, resultados por etapa, modelo, requestHash y consumo. El servidor valida que las dos etapas permitidas pertenecen a ese contenido antes de resolver una propuesta OpenAI. La caché OpenAI incorpora la política nueva; caché literal no cambia. GET histórico conserva bytes/datos. Un resultado externo anterior sin guarda puede leerse, pero exige preparar otro antes de una aplicación nueva; procedencia ya aplicada en informes históricos sigue guardable sin reescritura. No modificar snapshots ni clasificaciones existentes. No nuevas tablas ni migración de datos.

La comprobación también se exige al guardar por API, aunque no se haya pasado por Resolver. Sólo se conserva sin exigir la guarda actual una procedencia idéntica que ya exista en el informe anterior bloqueado por la transacción; no basta adjuntar el ID de una propuesta histórica. Otro informe, otro componente o una procedencia modificada constituyen una aplicación nueva. El paquete del recibo debe coincidir con el contexto y su selección real, además del hash de los párrafos.

La lectura del informe anterior para esta comprobación proyecta sólo IDs de componente y procedencias aplicadas; no transmite otra vez fotos ni el contenido completo desde PostgreSQL a Node. Mantener el bloqueo de fila, revisión y recibo de guardado anterior, sin devolver esa proyección en la respuesta.

G5. Mostrar un aviso breve de revisión cuando una guarda detiene; el detalle de uso distingue comprobaciones y redacción. Sin nuevos paneles ni aceptar/cancelar. No mostrar cuerpos de error, claves, instrucciones de la guarda ni razonamiento del modelo en el formulario.

## Aceptación / TDD

Primero rojo reproducible de orden Decisions→Responses→Decisions. Probar permiso generación sólo, ausencia/entrada inválida/presupuestos sin red, ambos bloqueos, límites exactos, negativa/refusal, respuestas inválidas/duplicadas/modelo/HTTP/timeout/tamaño/uso, números/citas/control local antes de salida, sumas por etapas sin secretos y cero fallback. Persistir/leer/reutilizar en PostgreSQL aislado, resolver/guardar y rechazar recibo alterado/ausente; históricos conservados, caché literal sin cambio y negativa conservada sin segunda inferencia. Compilar y ejecutar suite aislada nueva; conservación de trabajo, activación local con externos apagados, respaldo/restauración y checkpoint.

Transportes y etiquetas de seguridad sintéticos prueban el control de flujo; no miden detección real, falsos positivos/negativos ni pertinencia mecánica. Una guarda del mismo proveedor no es una defensa independiente. Fuentes oficiales abiertas 25-10-2026: [Decisions](https://developers.openai.com/api/docs/guides/decisions), [contrato predicate](https://developers.openai.com/api/reference/resources/decisions/methods/create) y [datos no confiables/salidas estructuradas](https://developers.openai.com/api/docs/guides/agent-builder-safety). Las demás metas del producto permanecen activas.
