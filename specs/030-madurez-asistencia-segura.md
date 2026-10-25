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

## Opciones investigadas, sin activación externa

Fuentes oficiales consultadas el 24-10-2026:

- [TypeSafe Jev 1.14](https://typesafe.ai/blog/jev-1-14): versión anunciada el 14-10-2026; funciones de imágenes/caja experimentales. [Introducción](https://docs.typesafe.ai/introduction), [API](https://api.typesafe.ai/redoc). Verificar el modelo disponible en la cuenta y fijar su versión antes de medir.
- [OpenAI Decisions](https://developers.openai.com/api/docs/guides/decisions): beta documentada con `gpt-6-luna`, endpoint `/v1/decisions`, preguntas predicate/choice/score y distribuciones. No confundir con generación de párrafos.
- [Responses y Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs) para extraer/generar JSON tipado; [File Search](https://developers.openai.com/api/docs/guides/tools-file-search) implica subir archivos a un servicio alojado. El corpus actual permanece en PostgreSQL/local; no hay subida automática.
- [Prompt caching](https://developers.openai.com/api/docs/guides/prompt-caching): separar prefijo estable y datos variables; medir tokens realmente reportados por proveedor. Caché no sustituye recorte/deduplicación de contexto.
- [Seguridad de agentes](https://developers.openai.com/api/docs/guides/agent-builder-safety): separación de datos y control, validación y defensa en capas. No prometer un filtro infalible.

Comparación posterior con el mismo conjunto versionado y etiquetas revisadas: precisión/recall por clase, matriz de confusión, abstención, calibración de probabilidades, errores de inyección y falsos positivos, latencia p50/p95 y tokens/coste observados. La disponibilidad de cuenta, credenciales, coste y transferencia de datos deben estar identificados; no inventar resultados de APIs no ejecutadas. Integración y prueba local no equivalen a despliegue ni a certificación industrial.
