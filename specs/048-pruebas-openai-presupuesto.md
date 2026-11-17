# 048 · Pruebas OpenAI para HPI con presupuesto acotado

Pedido vigente de Bryan: proyecto exclusivo hpimanufacturing, máximo autorizado USD 20 para pruebas de RAG, propuestas y clasificación de texto/fotos. No activar modelos remotos en producción.

## Preparación y condiciones

- Clave creada mediante el conector seguro en el proyecto exclusivo y guardada en .local/providers/openai.env, excluida de Git y Docker. No copiarla a JSON, documentación, navegador o logs.
- No ejecutar llamadas pagadas hasta verificar el límite del proyecto. El conector no ofrece modificar Spend y los botones del MCP App no abren sus ajustes en este entorno. Pendiente acción del usuario en Project settings / Limits / Spend, USD 20 con Enforce a hard limit. No modificar el límite general de la organización.
- El límite del proveedor puede tener demora de aplicación. Añadir un control local antes de las pruebas: reserva conservadora por petición, máximo por ejecución, consumo acumulado persistido, precio/modelo/versiones y cierre ante uso incierto. No anunciar un techo exacto por clave basándose sólo en un presupuesto mensual.
- El proyecto dedicado contiene estas pruebas; no reutilizar su clave en otros proyectos. La clave anterior creada en Default no quedó guardada; no está comprobada su revocación y no debe usarse.

## Matriz inicial de pruebas

| Caso | Implementación existente que se reutiliza | Evidencia exigida |
| --- | --- | --- |
| Clasificación de texto | DecisionGateway, decisiones y dataset independiente | Observación/recomendación literales, documento/OT/hash, probabilidades, abstención y revisión humana |
| Inyección de instrucciones | text-safety y guardas de decisiones/generación | Casos hostiles controlados, entrada tratada como datos y rechazo sin herramientas |
| RAG y propuesta | ProposalGateway y selección de referencias | Citas literales, respuesta estructurada, negativa cuando falta evidencia, aprobación antes de aplicar |
| Imágenes | Pool fotográfico con procedencia, original y zona seleccionada | Comparar clasificación revisada y probabilidad; no inferir tolerancias ni diagnóstico mecánico certificado |
| Comparación futura de embeddings | Índice separado por proveedor/modelo/dimensión | No mezclar OpenAI con el índice local de 384 dimensiones |

Primero recolectar y revisar ejemplos de informes originales. Separar por documento/OT los ejemplos y los casos de evaluación; no usar las proyecciones modificadas de QA como etiquetas de referencia. Empezar con un lote pequeño dentro del presupuesto, registrar tokens/coste/latencia sin claves y mantener el resto detenido si falta evidencia del gasto. Esta especificación no afirma que el límite, controlador o pruebas remotas estén implementados o ejecutados.

## Autorización puntual posterior · 29-10-2026 America/Lima

Bryan responde «bien úsala para pruebas puntuales y configurar la skill». Esto permite reutilizar la clave ya guardada en el proyecto dedicado y ejecutar un piloto pequeño aun sin confirmar el hard limit nativo. No equivale a que el límite del proveedor esté configurado.

Contrato del primer piloto: máximo USD0,25 reservados por lote, reserva conservadora USD0,02 por petición, acumulado local máximo USD20 sin reinicio automático. Reservar/persistir antes de cada envío con exclusión mutua. Conservar reserva ante timeout, error o uso desconocido, sin reintento automático. Permitir sólo api.openai.com/v1/decisions y /v1/responses, modelo gpt-6-luna, cuerpos acotados y salida Responses<=800tokens; cancelar resto ante fallo HTTP, cuota, modelo o credencial. No emitir credenciales en resultados. El cálculo por tokens es estimado y no sustituye la facturación oficial ni un límite nativo.

La skill local hpi-openai-pruebas ejecutará el modo de preparación sin red por defecto y requerirá --execute para usar la autorización vigente. Casos con datos literales/huellas de los originales, texto sin clientes/contactos/cabeceras, foto elegida del pool sin modificación y referencias con página/hash. No tocar informes, clasificación guardada, base o despliegue. Clasificación y visión pendientes de revisión; no calcular exactitud sin etiquetas independientes. Prueba RAG inicial con preselección léxica declarada; no afirmar vectorización PostgreSQL si no se ejecutó.

## Ampliación R186 · 29-10-2026 America/Lima

Pedido de Bryan: ampliar ejemplos reales de bruñido, verificar referencias por pieza, explicar el fallo de propuesta y repetir con la skill sin bajar umbrales ni descuidarUSD20.

- Extraer cada bloque entre encabezados de pieza del PDF original; conservar SHA del PDF, página, encabezado literal, observación, recomendación y huella del bloque. No arrastrar texto de la pieza siguiente, pie de página, maquinados o control dimensional. Páginas sin encabezado inequívoco quedan fuera.
- Distinguir camisa, vástago, tapa, pistón y cuerpo intermedio por etapa. Referencia admitida sólo si su identidad coincide con la pieza consultada y proviene de otro documento. Ninguna asignación desde la pieza de la consulta a un texto histórico sin comprobar.
- Ejemplos de bruñido mínimo con procedencia real y nivel propuesto conforme a la política vigente; conservar pendiente de revisión técnica. Bruñido regular sin etiqueta confirmada es caso ambiguo, no convertirlo automáticamente en trabajo menor. ReservarOT2321/2323/2328 como documentos de prueba; detectar también coincidencias textuales para no afirmar independencia por cambiar sólo OT.
- Mantener aceptación0,80/rechazo0,20/inyección0,10 y pertinencia0,80. Registrar predicciones, incertidumbre y negativos de pieza. La referencia negativa se excluye antes de generar.
- Diagnosticar respuestas Responses conservadas con el validador existente y motivos precisos; mantener citas/números/negaciones/contrato. No aceptar un JSON previamente rechazado por relajar validaciones. La causa histórica inicial sólo puede afirmarse si existe evidencia, no reconstruirla desde una ejecución posterior.
- Conservar libro de presupuesto y reservas previas. Piloto sin imágenes repetidas ni infraestructura nueva, máximoUSD0,25 por lote y sin reintentos automáticos. No actualizar informes, DB, colores o despliegue.

Hallazgo comprobado R186: la respuesta conservada response-08.json de la ejecución22:22UTC repite dos veces la misma cita r1. El validador rechaza correctamente por unicidad de alias. Se restringe el esquema remoto a los alias presentes y a tantas citas como referencias disponibles, con instrucción explícita de unicidad. No se cambia validateProposal ni los umbrales. La respuesta histórica del primer piloto no existe: este hallazgo reproduce el mismo error, no demuestra el contenido exacto de aquella respuesta perdida.

## Ampliación R187 · 29-10-2026 America/Lima

Bryan pide revisar las ambigüedades OT2323/2328 y bruñido regular con más informes reales, mejorar ejemplos y repetir mediante la skill sin bajar umbrales y conservandoUSD20.

Se incorporan ejemplos contrastivos sólo si una etiqueta ya existente coincide con fuenteSHA/página/texto de un bloque de pieza del PDF. No etiquetar por mera presencia de «rectificar»: el corpus distingue repasado con macho de operaciones de recuperación/maquinado. Etiquetas operativas heredadas pendientes de revisión técnica. Excluir los documentos de evaluación y conflictos entre etiquetas para una misma frase. Registrar frases repetidas y ejemplos por familia de trabajo.

La búsqueda completa en43PDFs encontró una sola mención explícita de bruñido regular (OT2115p4). No inventar nuevos casos ni una etiqueta confirmada. Añadir comparación de bruñido sin intensidad declarada y conservar revisión técnica requerida, diferenciándola de la probabilidad que dé el modelo.

Nuevo modo de pruebas contrastivas: clasificación únicamente, sin repetir imágenes, RAG o generación. Comparar además cláusulas aisladas contra sus informes completos con las mismas observaciones; distinguir posible influencia de otras cláusulas de una mejora de ejemplos. Mantener aceptación0,80/rechazo0,20/inyección0,10/pertinencia0,80 y los límites del libro. No forzar clasificación positiva ni publicar cambios.

Aclaración directa R187: Bryan confirma que «Rectificar rosca de agujeros roscados» de OT2328 es «Repasar con macho». Guardar el método como dato de revisión acotado al SHA del documento, bloque de camisa, página y hash de la cláusula. No reescribir la recomendación literal ni generalizar a otros informes. La repetición añade contexto de método con procedencia y deja que el mismo clasificador/umbrales evalúe la acción; no asigna un color en código.

Precisión R187 de captura: la recomendación fuente no se modifica. La acción efectiva de clasificación puede incluir entre paréntesis el método confirmado, en classificationRecommendation, con methodEvidence y sourceObservation separados. Es una normalización de evidencia explícita, no una etiqueta ni ajuste de probabilidad. Probar una cláusula no equivale a validar todo el componente ni permite combinar salidas favorables de distintas ejecuciones.
