# Hito 55 · Elegir evidencia antes de redactar

Implementado/validado localmente el 25-10-2026, America/Lima. Rama codex/flujo-informes-local; objetivo completo activo.

## Resultado

Las recomendaciones permiten incluir/excluir referencias antes de Unir referencias o Redactar con IA. Todas aparecen incluidas inicialmente, conservando el recorrido directo de usar un texto. Sin referencias elegidas, preparar queda deshabilitado. Conclusiones y trabajos reutilizan sus casillas: Redactar selección con IA recoge sólo las fuentes citadas por los párrafos elegidos. Esta acción sigue oculta mientras la generación externa esté apagada; no se activó para probarla con datos reales.

Comparar con evaluación abre observación/recomendación actuales en dos columnas, una en ancho reducido. Está plegado por defecto, sin repetir esos textos abiertos ni añadir confirmaciones. El técnico puede contrastar la zona/objeto antes de incluir un antecedente. No se infiere ni aprueba pertinencia mecánica.

## Contrato y conservación histórica

POST proposals acepta referenceIds opcional: 1–3 UUID únicos del contexto. El servidor ordena según el contexto, rechaza IDs ajenos/repetidos/vacíos y crea un paquete mínimo con esas referencias. Guarda política/IDs/huella, contexto de origen y conteos/bytes comparables. Alias r1/r2/r3 se reasignan al subconjunto y se resuelven contra él tanto al mostrar citas como al guardar procedencia. Una referencia que originalmente era segunda puede ser r1; nunca se vincula a la primera del contexto por ese cambio de alias.

La clave de caché incluye el subconjunto canónico; invertir el orden de IDs no vuelve a ejecutar. Omitir referenceIds mantiene la clave/mapeo anteriores y la lectura de propuestas históricas. Se revalidan fuentes seleccionadas antes/después de preparar y al resolver. Una fuente excluida que cambie no invalida por sí sola el subconjunto; cambiar una elegida sí. Persistencia de procedencia ya aplicada mantiene sus reglas históricas. Contextos/búsquedas/políticas de recuperación y presupuesto de 6.000 bytes/tres referencias conservados.

## SDD y TDD

[SDD R161](../specs/030-madurez-asistencia-segura.md#r161--elegir-evidencia-antes-de-redactar) previo al código. Rojo HTTP 400 al enviar referenceIds; verde final **338/338** en PostgreSQL hpi_test tmpfs nuevo/retirado. API y tres entradas web compiladas. Pruebas de subconjunto, IDs inválidos antes de modelo, orden/caché/legado, bytes menores, transporte simulado que recibe sólo la segunda referencia como r1, citas/guardado/reapertura correctos y fuentes excluidas/elegidas obsoletas. Ayudantes de lectura/citas comparten casos de mapeo; se rechazan huella/paquete alterados. Cero llamadas externas reales.

## Prueba nativa con fuentes reales

- OT 2321, copia QA existente INF-000014/V1, Pistón. Las referencias recuperadas incluyen horquilla, diámetro exterior y alojamiento: no se asumió equivalencia por similitud. Se excluyeron primera/tercera; selección vacía deshabilita preparar; al elegir sólo la segunda, quedó un párrafo literal de pulido de diámetro exterior con cita OT 2351/p8 correcta. Aplicar añade sin borrar lo escrito; Deshacer devuelve la recomendación anterior. Sólo ensayo de interfaz, sin guardar el informe en servidor ni convertirlo en etiqueta técnica. Al salir se conservó el borrador local; no se descartaron cambios del navegador. INF-000001 tenía cambios previos en navegador: se canceló abrirlo para preservarlos.
- OT 2325, copia QA existente INF-000044/V1, Camisa. Se excluyó la referencia intermedia y se prepararon primera/tercera; la segunda cita del resultado corresponde a la tercera original, OT 2200/p4. Sin aplicación ni guardado. Tapa sin observación mantiene Buscar deshabilitado; no se rellenó texto inventado para forzar el ensayo.
- Trabajos OT 2325: comparación y casillas existentes funcionando; paquete literal de dos referencias/812 bytes. Redacción externa apagada: envío reducido de trabajos/LLM probado con transporte simulado, no por API remota en navegador.

Paquete mínimo OT 2321: **612→463 bytes** al pasar de tres referencias a una; OT 2325: **760→688 bytes**, de tres a dos. Son tamaños JSON reales comparables; no consumo de tokens ni ahorro económico medidos. Sin llamada a un LLM y sin cambiar la tokenización/búsqueda local. Son decisiones manuales de QA, no pertinencia técnica certificada.

Escritorio con preview verificado. DOM móvil 391 px sin desborde 376/376 y columnas adaptadas; captura del navegador emulado conserva lienzo exterior y no constituye prueba en un teléfono real. Consola sin advertencias/errores observados; sesión/pestaña QA cerradas y viewport restablecido. No se usó Reserva ni se añadieron etiquetas técnicas. Evidencia privada .local/validation/r161-*.

## Auditoría y límites

**49/52 tablas y nueve secuencias idénticas**; sólo cuatro contextos 80→84, cuatro propuestas 8→12 y un índice 5→6 nuevos. Las 80 consultas, ocho propuestas y cinco índices anteriores conservan exactamente sus huellas. Informes, versiones, fotos, archivos Word/PDF, vocabularios, clasificaciones, corpus, vectores, conjuntos y entregas intactos.

Auditorías sin fallos: 24 búsquedas/seis índices/1.843 miembros; tres conjuntos/86 casos/diez grupos sin etiquetas; siete contextos/dos perfiles/una abstención/17 referencias de intención. [Nuevo auditor SELECT-only](../harness/audit-proposal-selections.mjs): 12 propuestas/tres subconjuntos/32 párrafos con citas reconstruibles, sin fallos ni modelos/red. Consulta manual de lectura por columna ot inexistente corregida a content->>ot; no fue un fallo del producto.

Excluir evidencia manualmente mejora control y tamaño del paquete; no corrige automáticamente recomendaciones ambiguas ni sustituye evaluación mecánica. Una referencia de horquilla puede seguir apareciendo entre resultados; no se etiqueta como aplicable por mostrarse. Revisión técnica independiente de objeto/zona/contradicción, calidad/calibración reales Jev/OpenAI y demás frentes del objetivo siguen pendientes. No se cambió compositor ni se generaron Word/PDF en este incremento.

Respaldo `.local/backups/delivery-20261025-122718` restaurado 52 tablas/nueve secuencias, SHA-256 `fc0ff9e15bf4713d5528be984f5b8d481a277cb81a1e432b2f960a30822db8bd`; BD final idéntica. Temporales/dump propios retirados. API/worker `9632d978b9c7066360038139e5fef279e4c5eb17c8313670d0e2f8d88904e13a`, web `1a1e70601e5ea83701796d767b545e2dd86b607b4c915cb475a705194850a3a1`, vectorizador conservado; sólo local. Sin ERROR/FATAL/Unhandled/Traceback observados en 15 minutos de logs API/worker/web. Sin fusión/despliegue externo; secretos/corpus/evidencia/respaldos privados fuera de Git/Docker.
