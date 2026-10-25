# Proveedores de clasificación, guardas y redacción

Actualización R168: la redacción incorpora guardas Decisions antes/después, con la credencial del rol generation, recibos y consumo por etapa. Sustituye las referencias a guardas de generación pendientes de implementación en los incrementos anteriores; acceso/calibración real continúan pendientes. [Contrato vigente](033-guardas-de-redaccion.md).

Diseño solicitado por Bryan, 25-10-2026, America/Lima. Preferir una sola clave OpenAI si su alternativa a Jev está disponible; conservar adaptador TypeSafe para una comparación opcional. Este documento no activa proveedores ni autoriza enviar informes.

## Disponibilidad verificada

OpenAI anuncia disponibilidad general de Decisions desde el **22-10-2026**. La API usa `POST /v1/decisions` con `gpt-6-luna`, admite texto/imágenes/JSON y preguntas Predicate/Choice/Score con probabilidades. Fuentes oficiales consultadas y abiertas el 25-10-2026: [changelog](https://developers.openai.com/api/docs/changelog), [guía Decisions](https://developers.openai.com/api/docs/guides/decisions), [referencia del endpoint](https://developers.openai.com/api/reference/resources/decisions/methods/create).

La autenticación usa una clave estándar de aplicación en el servidor. Esa clave puede servir para las solicitudes de aplicación habilitadas en el proyecto; permisos y acceso al modelo se deben comprobar en la cuenta. La existencia de la API no demuestra ese acceso. Para administrar uso organizacional se necesita otro tipo de clave; el producto puede conservar el uso devuelto por cada solicitud sin incorporar esa función administrativa. [Autenticación oficial](https://developers.openai.com/api/reference/overview#authentication).

Decisions clasifica; para generar texto libre estructurado se usa Responses. Esta separación permite un mismo proveedor/credencial con funciones distintas. No equivale a que una sola llamada resuelva todo ni a precisión mecánica demostrada. [Guía Decisions](https://developers.openai.com/api/docs/guides/decisions).

## Estructura propuesta

| Función | Opción principal | Alternativa | Estado actual |
|---|---|---|---|
| Embeddings/recuperación | E5 local + PostgreSQL | Evaluación futura | Implementado y probado localmente |
| Clasificar texto y probabilidades | OpenAI Decisions | Jev de TypeSafe | Adaptadores existentes; llamadas reales deshabilitadas sin configuración |
| Evaluar posibles instrucciones | Guarda local + decisión remota opcional | Jev opcional | Ensayos locales/simulados; no detector infalible |
| Redactar borrador con citas | OpenAI Responses | Selección literal local | Gateway existente; redacción externa deshabilitada sin configuración |
| Exportar Word/PDF y mostrar 3D | Código local | Ninguna clave externa requerida | Flujo local existente |

La elección de OpenAI es por simplificación operativa de la credencial, no por una calidad/coste medidos frente a Jev. TypeSafe no será requisito de la configuración base. Una comparación explícita con Jev sí requiere su propia clave. No se recurrirá silenciosamente a otro proveedor ante errores.

```mermaid
flowchart LR
    W[Trabajador] --> P[Política de entrada y contexto mínimo]
    P --> L[Guarda local]
    L --> R[Registro de proveedores]
    S[Una credencial OpenAI privada] --> R
    J[Credencial TypeSafe opcional] -. comparación explícita .-> R
    R --> D[Decisions: clasificación y preguntas de seguridad]
    D --> C[Validación, abstención y revisión]
    C --> G[Responses: redacción con citas cuando se solicite]
    C --> B[(PostgreSQL: resultados y versiones)]
    G --> B
```

## Una credencial y permisos separados por función

El registro debe resolver la credencial sólo en el servidor y separar tres decisiones: proveedor/modelo fijado, permiso de transferencia y función habilitada. Añadir una clave no activa clasificación, guardas remotas o redacción. Cada función conserva activación explícita y límites independientes.

Contrato propuesto del registro:

- `CredentialStore`: una referencia privada por proveedor. OpenAI comparte su referencia entre Decisions y Responses; TypeSafe sólo existe si se configura.
- `ProviderRegistry`: capacidades, modelo solicitado/resuelto, disponibilidad verificada y selección explícita por función. Ningún secreto en la respuesta de estado o navegador.
- `ClassificationProvider`: entrada acotada y decisiones tipadas; probabilidades separadas de similitud local y de acierto medido.
- `InputGuard`: señales locales y, cuando se habilite, evaluación remota antes de usar una decisión para ejecutar acciones o redactar. Rechazo/ambigüedad conduce a abstención.
- `ReportWriter`: sólo contexto seleccionado con citas, límite actual de 6.000 bytes/tres referencias, salida validada y aplicación manual. No recibe todo el corpus por defecto.
- `DecisionRecorder`: PostgreSQL con huellas de entrada/política, proveedor/modelo, salida validada, motivos, uso y latencia; sin guardar claves. Perfiles y evaluaciones anteriores no se reescriben.

Las preguntas independientes pueden compartir entrada para evitar repetir contexto. Las decisiones dependientes deben respetar el resultado previo. Mantener presupuestos/uso por solicitud y evaluar caché sólo cuando la política y el prefijo coincidan; no asumir ahorros ni latencia sin medirlos con HPI.

## Situación anterior a R160

`DecisionGateway` ya dispone de local/TypeSafe/OpenAI y usa `/v1/decisions` para OpenAI. `ProposalGateway` usa Responses con la misma forma de configuración OpenAI. Al comenzar R159, los permisos se cargaban de **dos archivos privados separados**, `decision-providers.json` y `generation-providers.json` bajo `/run/hpi-auth/`; todavía no existía un registro único de secretos por referencia. R160 implementa ahora el registro2 compartido y conserva v1 cuando no existe registro2.

La migración propuesta debe evitar duplicar físicamente la clave entre archivos y mantener los permisos independientes. Debe ser compatible con la configuración v1 existente, rechazar combinaciones ambiguas y no habilitar redacción al habilitar sólo clasificación. No se crean archivos reales con claves o permisos activos como parte de este diseño. Las credenciales siguen fuera de Git, imágenes Docker, logs, base de informes y bundle web.

## Validación necesaria antes de uso real

- Carga compartida/roles/compatibilidad implementados y cubiertos por TDD R160 (336 pruebas finales). Repetir sus regresiones al modificar la configuración; la evaluación real de cuenta/calidad sigue pendiente.
- Comprobar acceso de la cuenta a Decisions con una entrada sintética no sensible y consentimiento/configuración explícitos. La documentación general no sustituye esa prueba.
- Evaluar ejemplos independientes en español, casos ambiguos y ataques/controles benignos; medir clasificación, omisiones/falsas alarmas de seguridad, abstención, uso y latencia. No ajustar con Reserva ya inspeccionada ni equiparar probabilidad con precisión.
- Mantener guardas locales, contenido no confiable separado de instrucciones, herramientas no habilitadas para clasificar, salida estricta y revisión humana. La guarda del mismo proveedor no constituye una defensa independiente ni garantiza ausencia de prompt injection.
- Sólo después comparar el modo OpenAI con Jev, si se desea y existe la segunda credencial. Mantener proveedor y política identificables y reabribles en PostgreSQL.

Resultado de esta revisión: **la API alternativa de OpenAI sí está publicada y en GA; la configuración base puede diseñarse para una sola clave OpenAI**. El acceso de la cuenta y el rendimiento real en HPI siguen sin comprobar. Jev permanece preparado como alternativa, sin activación automática.

## R160 · Registro compartido y carga coherente

Incremento 25-10-2026: implementar el registro privado `provider-registry.json` en el montaje existente `/run/hpi-auth/`, esquema 2. Una credencial por proveedor, identificada por referencia y sólo en servidor; los roles `classification` y `generation` resuelven la misma referencia OpenAI sin duplicarla en archivos. TypeSafe sólo puede usarse para clasificación. La guarda remota actual forma parte de la evaluación de clasificación; no se añade una guarda de generación ni se afirma independencia.

Contrato: `credentials` es un mapa de referencias con `{provider,apiKey}`; `roles` contiene clasificación/redacción opcionales con `{externalTextAllowed?,providers?}`. Cada proveedor tiene `{credentialRef,model,enabled?}`. Transferencia y enabled ausentes significan false; tener una clave no habilita una función. OpenAI fija gpt-6-luna y Jev versión explícita. No permitir URLs arbitrarias, funciones desconocidas, referencias cruzadas, dos claves del mismo proveedor, claves vacías/con controles, campos extra ni archivos mayores de 16.000 bytes. Error de configuración deshabilita ambas funciones externas; local sigue disponible. Los errores/status no contienen rutas, claves ni valores recibidos.

Carga una sola vez al arrancar API: obtener ambos roles del mismo snapshot; no realizar lecturas independientes para clasificación/redacción. Registro ausente permite archivos v1 anteriores. Registro presente junto a cualquier archivo v1 es ambiguo y se rechaza, aunque el registro esté corrupto: nunca hacer fallback silencioso. Archivos v1 con claves contradictorias para el mismo proveedor se rechazan; la configuración v1 válida sin registro conserva sus permisos separados. Carga por ruta explícita de las funciones antiguas sigue disponible para compatibilidad/pruebas. No migrar ni escribir claves automáticamente.

Aceptación/TDD: prueba roja que demuestra que las cargas actuales no comparten el esquema2; luego ausencia, transferencia/enabled por defecto, clasificación sola, redacción sola y ambos roles con una referencia, TypeSafe opcional, errores/campos extra/tamaño/duplicados/referencias/modelo/mezcla v1-v2 y compatibilidad v1. Transporte simulado debe comprobar una misma autorización OpenAI en ambos endpoints, cero red para rol apagado/entrada rechazada y ninguna clave en resultados/disponibilidad/errores. Validar arranque real sin archivos externos, endpoints administrativos deshabilitados, BD exacta, restauración aislada y corpus/fotos/archivos conservados. No llamar APIs reales ni crear configuración privada activa. Ejemplos públicos sólo con placeholders deshabilitados y guía de migración reversible.

Resultado R160: registro compartido implementado, carga única en servidor y wrappers compatibles; 336/336 pruebas aisladas, transporte simulado, verificador sin secretos/red y guía reversible. Sin configuración privada externa creada: arranque real conserva local disponible/OpenAI-Jev apagados. Las 52 tablas/nueve secuencias de trabajo permanecen idénticas. [Hito54](../docs/HITO-54-registro-proveedores.md). No se comprobó acceso/calidad real de los proveedores ni se añadieron guardas de generación; continúa el objetivo completo.

## Decisión confirmada con Bryan · 25-10-2026

Pedido vigente: preparar ambos proveedores y comprobar si la alternativa OpenAI ya permite usar una sola clave. Reconsulta oficial de la guía y referencia de Decisions confirma su disponibilidad general y `gpt-6-luna`. La base será **OpenAI con una credencial compartida**; Jev queda opcional para comparar resultados. No exigir una segunda clave para usar el producto con OpenAI. Esto confirma el diseño y el registro R160 existentes; no activa solicitudes externas.

| Responsabilidad | Contrato del adaptador | Estado comprobado en código |
|---|---|---|
| Clasificación OpenAI | `/v1/decisions`, preguntas `predicate`, respuesta `probability` | Implementado en `DecisionGateway` |
| Clasificación Jev | `/v1/systemone`, preguntas `noul`, respuesta `noul` | Implementado en `DecisionGateway`; modelo versionado configurable |
| Credencial compartida | `credentialRef` resuelta en servidor para clasificación y redacción | Implementado en `ProviderRegistry`; ejemplo público deshabilitado |
| Redacción con fuentes | `/v1/responses`, salida estructurada y citas verificadas | Adaptador existente; permisos separados de clasificación |
| Señales de inyección | Guarda local y pregunta remota `unsafe` sobre los textos de clasificación | Implementado para evaluación de clasificación; no implica una guarda remota de todo el flujo de generación |
| Comparación y trazabilidad | Entrada, política, modelo, probabilidades, abstención y uso asociados a la evaluación | Persistencia existente en PostgreSQL; calidad real de proveedores pendiente |

Para combinar amarillo y rojo, conservar preguntas independientes por cláusula; no reducir la pieza a una elección excluyente. Probabilidad de una condición, confianza de Choice/Score, similitud local y precisión medida siguen siendo métricas distintas. Los umbrales actuales son una política provisional de ensayo, no calibración demostrada sobre informes HPI.

La siguiente validación de proveedores será: comprobar acceso con texto sintético no sensible; evaluar el conjunto independiente revisado en español; medir errores, abstenciones, falsas alarmas/omisiones de la guarda, uso y latencia; y sólo entonces decidir activación por función. Un error, rechazo o respuesta incompleta no habilita automáticamente otro proveedor. Antes de ampliar automatización de redacción, especificar y probar su propia cobertura de guardas. No considerar las probabilidades ni la separación de instrucciones como garantía de inmunidad a prompt injection.

Revisión de este pedido: documentación oficial y código inspeccionados; sin llamadas de inferencia, claves creadas, configuración activada ni cambios de base de datos. Las cifras de TDD R160 anteriores son evidencia histórica de ese incremento, no una nueva ejecución en esta revisión. [Configuración práctica y ejemplo](../docs/CONFIGURACION-PROVEEDORES.md).
