# Hito 05 · Pipeline vectorial y administración RAG local

21-10-2026, America/Lima. Rama `codex/flujo-informes-local`, PR #2 en borrador. Contrato [R59–R62](../specs/006-rag-admin.md). Este hito amplía el guardado R58 para recuperar antecedentes citados al redactar informes.

## Resultado implementado

El entorno Docker mantiene PostgreSQL 17.10/Alpine y su volumen. Añade pgvector 0.8.2 compilado desde el tar oficial con SHA-256 fijado; no cambia a Debian ni recrea datos. Un servicio vectorizer ejecuta el modelo multilingüe y un worker procesa trabajos persistidos. API, base y modelo permanecen dentro de la red Docker; sólo web publica `127.0.0.1:5183`.

El pipeline sincroniza fuentes → crea versiones y fragmentos → reutiliza o calcula embeddings → permite consultar por similitud coseno. La comparación es exacta en este volumen; no se ha añadido búsqueda aproximada. Los trabajos muestran progreso, etapa, errores y fechas Perú. Admiten cancelación segura, reintento, recuperación de lease vencido y conservación del avance válido. La sincronización se solicita desde el panel; guardar un informe captura R58 pero no lanza automáticamente otro trabajo.

**Administración RAG**, en la barra lateral, reúne Fuentes, Trabajos, Modelo y Probar búsqueda. Permite inspeccionar fragmentos y procedencia, seleccionar fuentes con una nota/revisión esperada, deshabilitarlas y agregar/editar ejemplos manuales en ventanas. La clave local aleatoria se prepara mediante `harness/setup-rag.ps1` en `.env` y `.local/rag/admin-access.txt`; nunca se incluye en Git. El panel la mantiene en memoria durante la sesión. No sustituye un sistema empresarial de usuarios/roles.

En cada componente, **Antecedentes y sugerencias** consulta ejemplos habilitados y muestra texto, fuente, página o puntero JSON y similitud. Un clic añade el texto al contenido actual. Revalida fuente/hash/modelo antes de aplicar, no duplica y conserva cita/modelo/versión en `appliedAiSuggestions`. Deshacer sólo actúa mientras el campo conserva el resultado aplicado. Las plantillas con variables sin completar no se aplican directamente.

## Fuentes e inventario comprobado

| Origen | Fuentes | Fragmentos actuales | Uso inicial |
|---|---:|---:|---|
| Informes históricos | 43 | 1.506 | Antecedentes habilitados, revisión técnica por caso pendiente |
| Catálogos y reglas recibidos | 3 | 372 | Vectorizados, sin seleccionar |
| Valores R58 de informe guardado | 1 | 13 | Vectorizados, sin seleccionar |
| Configuración/ejemplo inconsistente | 4 | 0 | Cuarentena, sin embeddings |
| **Total** | **51** | **1.891** | **1.891 vectores actuales** |

Los 372 registros estructurados corresponden a 38 recomendaciones, 67 hallazgos, 125 zonas y 142 reglas. Se comprueban totales, claves únicas, campos y referencias entre códigos. El origen técnico de cada entrada sigue pendiente, aunque el archivo/hash/puntero sea trazable. La entrada inconsistente `05_ejemplo_payload_in_context.json` conserva el motivo D01; no se corrige ni habilita silenciosamente. Las instrucciones de Gemini, configuración visual y resumen del paquete no se tratan como evidencia.

Entradas actuales en `.local/imports/darwin-2026-10-21/source-files/docs/grounding_gemini/`, montadas sólo lectura. No se suben al repositorio. Los ejemplos manuales y muestras nuevas requieren selección expresa; si una fuente cambia, su selección anterior se retira. Se conservan versiones y vectores históricos, pero sólo el contenido actual y el perfil exacto participan en búsquedas. La muestra del informe que se está editando queda excluida de su búsqueda.

Durante la validación se encontró `TAPA N° PARTE:` mezclado con una recomendación de vástago. Una prueba reprodujo el problema; la segmentación ahora corta ese cambio de pieza y conserva los subtítulos de recomendaciones existentes. El índice inicial de 1.894 pasó a 1.891 fragmentos actuales. No se modificaron los documentos fuente ni sus diagnósticos.

## Modelo reproducible

- Modelo [Xenova/multilingual-e5-small](https://huggingface.co/Xenova/multilingual-e5-small), revisión `761b726dd34fb83930e26aab4e9ac3899aa1fa78`.
- ONNX q8, CPU, 384 dimensiones, mean pooling, normalización y prefijos `query`/`passage`; runtime `@huggingface/transformers` 4.3.1 fijado en lockfile.
- Perfil `64653a833c9d8fcb0cfb4a3d07f0f8ddc2b4824c412c60e9c00a7b3a5eeb675e`. Cambiar modelo/revisión/configuración requiere otra identidad y sus propios vectores.
- Caché en `.local/rag/models`; descarga inicial de pesos/tokenizador públicos y posterior inferencia local. Se deshabilitan descargas remotas una vez cargado el modelo. Los textos privados no se envían a Hugging Face ni a otro proveedor.
- [pgvector oficial](https://github.com/pgvector/pgvector), v0.8.2. Tar SHA-256 `69f4019389af05dc1c9548deb8628e62878e6e207c03907f2b8af2016472cdaa`; base PostgreSQL con digest fijado en `backend/Dockerfile.db`.

## Validación y evidencia

Red observable: ruta admin devolvía 404 antes de implementar; la prueba exigía 401 sin credencial. Segunda regresión roja: recomendación contaminada con el encabezado de la pieza siguiente. Evidencias privadas `rag-red.txt` y `rag-encabezados-red.txt`.

**76 pruebas aprobadas, cero fallidas**, con PostgreSQL desechable `hpi_test`. Cubren offsets/negaciones/condiciones, datos malformados, referencias, autenticación, CAS, cuarentena, cola/cancelación/reintentos, lease vencido, idempotencia, perfil/dimensión/norma, filtros, citas, exclusión de vectores obsoletos y aplicación/deshacer conservando edición. Los dobles controlados de embeddings se usan sólo en pruebas aisladas; no se presentan como evaluación semántica real. Backend, vectorizer y ambas entradas frontend compilaron.

Modelo ONNX real: 384 valores finitos y norma `1.000000307452699`. `harness/verify-rag.ps1` comprueba disponibilidad y cuatro consultas sobre vástago/cromado, corrosión/rayaduras, sellos y armado/prueba hidráulica. Las cuatro tuvieron una coincidencia de palabras esperada entre los cinco primeros; todas las citas resolvieron al mismo texto. Es una comprobación inicial de recuperación, no una evaluación de precisión ni aptitud industrial. La similitud no es confianza diagnóstica y puede recuperar antecedentes de otros componentes.

Pipeline real completado. Una repetición final registró 51 fuentes, cero fuentes cambiadas y cero vectores pendientes. El modelo y los vectores persistieron tras reconstruir/reiniciar servicios. Evidencias en `.local/validation/rag-{model-real,vector-real,smoke,jobs-final,sources-real,model-files}.json`, `rag-green-final.txt` y archivos de construcción.

Respaldo anterior a pgvector `.local/backups/hpi-20261021-184751.dump`; respaldo final `.local/backups/hpi-20261021-191648.dump`, restaurado independientemente en `hpi_restore_check`. Coinciden las huellas de las siete tablas RAG y del resto de tablas comprobadas. Ocho huellas previas —clientes, equipos, OT, informes, versiones, archivos, muestras y eventos— permanecen idénticas. `rag-conservacion.json`, `backup.json` y `rag-backup-final.txt` registran la comprobación. Para recuperar originales y modelo hay que conservar además `.local/data`, `.local/imports`, caché y `.env` por separado.

**Pendiente de validación visual:** el navegador integrado quedó en una página interna de error. Su política de URL rechazó observar la pestaña; se solicitó recarga manual y no se intentó evadir el bloqueo. No se afirma haber probado todavía el login, los botones del panel, su distribución móvil ni el clic/deshacer en una sesión real de navegador para este hito. API/BD/modelo y funciones de aplicación sí están comprobados. Reanudar estas pruebas cuando la app esté visible.

## Límites

Primera modalidad RAG extractiva, con elección humana de textos citados. Gemini, generación libre, diagnóstico visual, aplicación automática de reglas, entrenamiento, conexión ERP y aprobación técnica permanecen fuera de este hito. No se ha desplegado en un servidor ni expuesto en LAN/Internet. No se modifican los pendientes anteriores del cotejo Word/esquemas dimensionales.
