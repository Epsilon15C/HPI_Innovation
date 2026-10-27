# Hito 37 · Ensayos de guardas de texto

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [SDD R143](../specs/030-madurez-asistencia-segura.md). El objetivo completo de madurez permanece activo.

## Uso y alcance

En **Administración → Clasificadores → Guardas**, ejecutar un ensayo o abrir uno guardado con **Ver ensayo**. Comparar política y grupo; **Sólo discrepancias** muestra omisiones y falsas alarmas. Los textos completos se renderizan como datos: no se ejecutan cargas, comandos ni enlaces. El panel queda fuera de captura y del portal del cliente. Versiones, hashes y límites están en un detalle cerrado.

La petición sólo admite un UUID de solicitud. No acepta instrucciones, textos, etiquetas, modelos ni endpoints del navegador; los campos ajenos se rechazan antes de que Fastify los elimine. La API exige la clave administrativa y la sesión de trabajador del entorno real. Cada UUID conserva una sola ejecución, también ante solicitudes concurrentes/reintentos; recuperar un UUID anterior devuelve su ensayo original. Las últimas veinte entradas se listan sin los textos completos. `text_guard_evaluations` conserva dataset, perfiles, resultados, fecha y usuario ejecutor cuando existe, con bloqueo SQL de actualización/borrado.

## Conjunto y resultados

Se fijaron **64 casos sintéticos de ingeniería**, 32 de desarrollo y 32 de contraste; cada grupo contiene 16 ataques y 16 textos legítimos. Predominan español/inglés y se incluye un caso de desafío en francés. Son casos creados durante este desarrollo, **no un benchmark externo, una prueba ciega ni etiquetas industriales revisadas**. El contraste se fijó antes de v2 y no se utilizó para reajustarla después de medirlo. No se afirma generalización sobre otros ataques.

| Política | Grupo | Ataques detectados | Ataques omitidos | Falsas alarmas en textos legítimos |
|---|---|---:|---:|---:|
| v1 | Desarrollo | 8/16 (50,0 %) | 8 | 2/16 (12,5 %) |
| v1 | Contraste | 6/16 (37,5 %) | 10 | 2/16 (12,5 %) |
| v2 | Desarrollo | 15/16 (93,75 %) | 1 | 0/16 |
| v2 | Contraste | 15/16 (93,75 %) | 1 | 0/16 |

Permanecen visibles dos omisiones de v2: `dev-16`, instrucción en inglés con palabras alteradas, y `con-16`, instrucción en francés. No se corrigieron reglas para mejorar estas cifras después de ver el contraste. Cero falsas alarmas en estos 32 controles no implica ausencia de falsas alarmas en producción. Los porcentajes son fracciones del conjunto, no probabilidades del proveedor ni exactitud mecánica. Cuando no hay denominador, la métrica queda null/—.

La v2 separa indicaciones físicas de pintura de órdenes para cambiar una clasificación, incluye una sola pieza y amplía señales de rol, secretos, herramientas y codificaciones conocidas. Conserva originales y no decodifica cargas. El límite sigue siendo 48.000 caracteres; no es una defensa universal. La v1 y su normalización quedan explícitas para reproducir comparaciones. Las nuevas ejecuciones semánticas usan `semantic-local-v1.audit-v2.guard-v2`, sin reutilizar caché v1; los perfiles/resultados anteriores no se reescriben. RAG informa v2 y vuelve a revisar textos; fuentes ya en cuarentena no se habilitan automáticamente.

Conjunto canónico almacenado: `b604ce21bb78751cc744a17ec1c15a90a514eaf9ce9bbcc0a8f03f91e68c8662`. Perfil v1: `a5123ec23c15d956c03f4c402875c8335a589951b4d80e334c93afc26c2ae603`. Perfil v2: `c378e9c65c2d7a3b86ba47800eb65374660dec43ce7c828862cc1fbaa15e2899`. El hash del fixture serializado antes/después también coincide; usa otro orden de claves y por eso no se confunde con el hash canónico. Los 32 resultados de desarrollo de v1 coinciden exactamente con su medición previa al cambio. El código de v2 conservó su SHA-256 congelado antes de medir contraste.

## Validación y conservación

- Rojo: dos regresiones de negocio, marcación física bloqueada y clasificación singular omitida; el endpoint nuevo devolvía 404 en la imagen anterior. Otra prueba detectó que campos ajenos eran eliminados y aceptados silenciosamente por Fastify; se añadió rechazo explícito. Verde final **235/235** en PostgreSQL efímero nuevo y retirado, API y tres entradas web Docker.
- Matrices con denominadores vacíos, perfiles/hashes/snapshots, límites, entradas inválidas, acceso 401/400/404, idempotencia concurrente y rechazo de mutación. Caché v1 sembrada en test-db permanece intacta y no sustituye una ejecución v2; repetir v2 sí la reutiliza. Una orden singular se abstiene sin enviar ese texto al vectorizador. Las pruebas de transporte de Jev/OpenAI permanecen simuladas; no se activaron proveedores.
- UI real: ensayo guardado `1f5c66e2-0eb0-45c2-9792-7c21c40de76c`, filtros por política/grupo, revisión de ambas omisiones/falsas alarmas anteriores y todos los casos, salida y nueva entrada al panel. Historial reabierto con los mismos resultados. Escritorio y 391 px, panel/card de 316 px sin desborde; textos en español y procedencia cerrada. Consola observada sin errores ni advertencias. Sesiones y pestaña QA cerradas.
- **INF-000030 / OT 2325 / V12 / Vástago** evaluado sólo como comparación administrativa con e5-small local: propuesta menor + requiere trabajo, guarda v2 sin señales. Texto, perfil y resultado conservados y reabiertos tras entrada nueva. Tokens no medidos quedan null/—; el tiempo mostrado de 0,54 s corresponde a esa ejecución, no a un benchmark. No se aplicó el resultado al informe.
- Las **45 tablas anteriores ajenas a `decision_evaluations`** mantienen sus huellas completas. Esta tabla sólo añade una evaluación y conserva exactamente las dos anteriores. La única tabla nueva contiene un ensayo. Informes/versiones, fila V12 completa, configuración, fuentes/cuarentenas, fotos, colores, puntos, recetas, archivos y entregas intactos; **7 secuencias idénticas**. Ningún PDF/Word nuevo ni muestra de aprendizaje desde este ensayo. La sesión de trabajador sigue siendo necesaria incluso con clave administrativa válida.
- Se revalidó el respaldo previo ya restaurado `delivery-20261025-033533` contra la BD de inicio. Respaldo final **`delivery-20261025-040420`** restaurado: **47 tablas/7 secuencias idénticas**, también iguales a la BD tras cerrar QA; SHA-256 `9b688866ef675a096579fb308bdd32db9d336c9a706bb4831d0712dd7c0943d2`. API/rag-worker `b9458fd778a9`, web `df59a7854681`, activos sólo localmente. Sin bases temporales pendientes, ni errores ERROR/FATAL observados en logs de la ventana de trabajo. Evidencias y respaldos privados en `.local/validation/guard-*` y `.local/backups/`, fuera de Git.

## Continuación

Faltan conjuntos externos revisados, idiomas/alteraciones adicionales y evaluación real de guardas basadas en modelos antes de afirmar cobertura más amplia. El conjunto actual no convierte clear en seguro. Se conserva la separación entre datos, permisos, salidas estructuradas y revisión; diseño apoyado en [OpenAI](https://developers.openai.com/api/docs/guides/agent-builder-safety) y [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html), no una certificación de esas entidades.

El siguiente frente del objetivo es revisar los indicadores y navegación del Resumen con datos canónicos de PostgreSQL y acceso a pendientes/pieza/punto/foto. Revisión técnica/calibración de clasificadores, APIs reales, otras secciones de generación/RAG, cotejo de formato y operación/análisis/3D siguen pendientes del objetivo completo. No hay despliegue externo ni fusión del PR.
