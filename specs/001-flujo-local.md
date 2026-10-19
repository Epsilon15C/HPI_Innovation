# 001 · Informes locales desde OT y evidencia

Pedido y diagrama de Bryan: 19-10-2026, America/Lima. Estado: especificación de esta primera implementación local. No certifica formato industrial aprobado.

## Alcance actual (azul)

Entrada → OT y cabecera de componente/máquina → operación y campos del informe → ordenar imágenes por página/componente → completar datos → tipo de informe y gráficos → exportar pendiente de aprobación.

R01: iniciar en clon independiente y rama local. Conservar código histórico y análisis del otro clon.
R02: React/Vite y Fastify en TypeScript existentes; PostgreSQL 17 aislado. Docker Compose espera salud real de la base y migraciones antes del API. Publicar solamente en loopback. No usar claves de IA.
R03: importar todos los PDF del EDA por SHA-256, sin duplicar por nombre ni por OT. OT del encabezado y nombre pueden diferir: conservar ambos, marcar discrepancia. Guardar texto íntegro por página, fecha original e interpretación, campos detectados y fuente. Datos extraídos no son datos aprobados del ERP.
R04: importar fotos con bytes/hash/página; cada imagen mantiene tipo y componente pendientes de clasificación. Las imágenes del PDF pueden incluir logos y esquemas. No llamar a ese inventario una base clasificada.
R05: borrador versionado con cabecera, componentes dinámicos, observación original, recomendación, trabajo propuesto, trabajo realizado, mediciones (valor literal y unidad/criterio opcionales), fotos y posición. Sin valor no equivale a cero. Nunca completar tolerancia ni unidad por suposición.
R06: edición transaccional y control de concurrencia por revisión. Un guardado obsoleto responde 409 y no pierde cambios. Persistencia confirmada por servidor antes de mostrar éxito. API valida tamaño, identificadores, números y referencias de fotos.
R07: tipo evaluación/reparación y gráfico ninguno/lecturas. Gráfico sólo compara mediciones numéricas con unidad explícita y homogénea; sin criterio no muestra conformidad. Formato local de borrador, separado de plantilla oficial pendiente de elección.
R08: exportar crea snapshot inmutable, hash SHA-256 real, revisión y estado `pendiente_aprobacion`; descarga JSON y HTML autónomo con fotos y texto completo. HTML imprimible para guardar PDF. Exportar no aprueba ni demuestra reparación. Nueva edición conserva el snapshot anterior.
R09: carga manual inicial sin ERP: crear OT/informe, componentes, texto y mediciones; subir imágenes PNG/JPEG conservando hash. Integración ERP queda como contrato de importación, sin conexión ni escritura externa.

## Preparación posterior (verde)

R10: corpus JSON versión 1: fuente/hash/página, texto literal de conclusiones, comentarios/recomendaciones y maquinados/recuperaciones, estado `pendiente_revision`, extractor y límites. Bloques por encabezados, sin afirmar clasificación técnica ni diagnóstico. No embeddings, RAG ni modelos activos. Futuras evaluaciones separan entrada, salida de modelo, referencia humana y partición por documento/OT para evitar fuga.
R11: reimportación idempotente no sobrescribe borradores editados, páginas ni imágenes. Corpus privado queda fuera de Git y de capas Docker. No enviar documentos a terceros.

## Contrato y almacenamiento

Esquema `local_hpi`, separado del heredado: `sources` (documento/hash y metadatos), `source_pages` (PK fuente/página), `evidence` (hash y ruta relativa), `reports` (OT, revisión, contenido JSONB), `exports` (snapshot/hash/estado), `corpus_chunks` (bloques literales trazables). El JSON del borrador tiene estructura validada; no reemplaza la identidad y claves relacionales. Importar no deduce estado técnico de una palabra.

API `/api/local`: salud; listar/crear/obtener/guardar informes; imágenes de evidencia; subir imagen al informe; crear y descargar exportación; consultar corpus. Guardado usa `{expectedRevision, content}`. La exportación usa la revisión actual explícita. JSON importable desde ERP requerirá mapeo HPI acordado antes de conectar un ERP real.

Estados del borrador: `borrador` y `pendiente_aprobacion`. Los datos históricos importados empiezan `borrador` aunque el PDF original esté firmado: el estado describe este nuevo documento local. No implementar aprobación ficticia.

## Matriz de aceptación TDD

| Requisito | Evidencia requerida |
| --- | --- |
| R03/R10 | corpus 43 fuentes, 286 páginas; hashes coinciden; negaciones intactas; bloque sin encabezado no inventado |
| R05/R06 | pruebas: null distinto de cero, rechazo de unidad ausente para gráfico, IDs duplicados, revisión obsoleta, estructura inválida |
| R06/R11 | PostgreSQL: segunda importación deja conteos y edición; fallo transaccional sin escritura parcial; reinicio conserva datos |
| R08 | exportación inmutable; hash comprobado; edición posterior no altera snapshot; HTML sin inyección y con fotos incrustadas |
| R09 | alta manual + imagen + componente + medición + guardado + exportación con API real |
| R02 | Compose saludable; compilaciones frontend/backend; puertos loopback; comprobar salud DB |
| R07 | control de unidades y gráficos; revisión de interfaz y limitación explícita si navegador no disponible |

## Decisiones y referencias

## Precisión UX de Bryan · 19-10-2026

R12: desactivar Gemini explícitamente también en las rutas heredadas. No debe ejecutarse fallback presentado como IA. Salud local confirma IA desactivada.
R13: mostrar vista previa a la derecha, actualizada con cambios del borrador sin esperar guardado. El estado sin guardar debe verse. Esta vista no crea una exportación ni equivale a aprobación.
R14: pulsar una imagen abre editor flotante con imagen ampliada, componente, página y comentario. Permitir trasladar el comentario a observación mediante acción explícita. Al cerrar, conservar la edición del borrador; guardar confirma persistencia. No se implementa detección automática.
R15: botones de selección y desplazamiento de componente en vista previa y editor; cerrar con Escape y conservar enfoque accesible. En pantallas pequeñas, abrir vista previa como panel flotante.

## Corrección posterior: base original primero

Pedido que prevalece: restaurar **tal cual** la interfaz original en la raíz, con su Sidebar y Topbar; no continuar rediseño allí antes de esa recuperación. El modo de trabajo implementado queda en `/local.html`. La raíz usa la interfaz y datos de demostración originales, sin conectarlos silenciosamente al esquema nuevo. La integración del flujo azul en esa interfaz queda como siguiente frente.

R16 implementado en las fichas: nombre editable de OT. Si no existe en el documento, generar una sugerencia legible desde número/componente/modelo/archivo, marcada como generada y sin inventar identidad del equipo. Aún no existe maestro compartido entre informes de la misma OT.
R17 pendiente: separar OT, tarea e informe. Una OT puede tener varias tareas e informes. Las revisiones y exportaciones pertenecen al informe. La muestra EDA no impone unicidad de informe por OT. Actualmente la tabla de informes permite repetir el texto OT, pero aún no hay entidades ni interfaz de tarea/agrupación.

## Páginas, checks y confirmación · precisión de Bryan

R18: vista previa de hojas dentro de la interfaz original. Actualizar al editar, con control de revisión por página. Rojo indica obligatorio faltante según las reglas existentes del formulario; amarillo indica contenido/revisión pendiente; verde indica mínimos completos y check vigente. Editar el contenido de la página invalida su check. Un check nunca permite saltar un obligatorio. No equivale a aprobación técnica ni estado de emisión.

R19 **pendiente de implementar**: aprobar, emitir, enviar a revisión, reabrir y otros cambios relevantes de estado requieren ventana flotante propia de la aplicación, con **Aceptar** y **Cancelar**. Mostrar OT, identificador del informe, revisión, acción y efecto. Abrir la ventana no modifica datos. Cancelar o Escape cierra sin efecto; restaurar foco. Aceptar comprueba revisión y requisitos vigentes, ejecuta una sola vez y espera confirmación persistida antes de mostrar éxito. Ante conflicto o fallo conserva el estado previo y explica el motivo. No reemplazar esta ventana por una aprobación inferida al navegar o por un botón que cambie el estado de inmediato.

Aceptación R19: Cancelar conserva estado, revisión e historial; doble clic en Aceptar no duplica la acción; revisión obsoleta devuelve conflicto; un requisito faltante mantiene el bloqueo; completar correctamente produce exactamente una transición auditada. El componente flotante debe permitir teclado, tener título claro y contener el foco durante la confirmación. La planificación no afirma que las transiciones heredadas ya cumplan este contrato.

Se conserva el stack existente. El modo local añade una entrada separada sin activar rutas IA históricas. Se pospone el generador Python/DOCX porque este flujo exige conservar componentes arbitrarios y su contrato actual pierde datos; HTML+JSON son la salida inicial verificable. Word, plantilla final y aprobación por roles quedan pendientes y visibles.

PostgreSQL JSONB permite índices y contenido estructurado; mantener texto fuente literal aparte: https://www.postgresql.org/docs/17/datatype-json.html . Compose con dependencia `service_healthy`: https://docs.docker.com/compose/how-tos/startup-order/ . Consultadas 19-10-2026.
