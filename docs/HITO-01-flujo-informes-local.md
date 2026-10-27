# Hito 01 · Informes locales editables y cierre de edición

Fecha: 19-10-2026, America/Lima (UTC−05:00).
Rama: `codex/flujo-informes-local`. Base de comparación: `main`, commit `f90e4986b19a2821b2e4014b5799eb00c0c8d4316d`.

Actualización 21-10-2026: este documento describe el hito histórico. El [hito 02](HITO-02-main-ot-clientes-word.md) incorpora main, Word, ficha de clientes/OT e historial de versiones. Sus resultados sustituyen los pendientes de generación Word básica de este registro.

## Resultado del hito

La aplicación conserva React/TypeScript y usa PostgreSQL 17 mediante Docker. Permite completar un informe en cuatro secciones, ver sus hojas dentro de la app, guardarlo con sus fotos, descargarlo y bloquear su edición al finalizar. Es un hito de desarrollo local; no representa aprobación técnica ni integración ERP terminada.

## Alcance implementado

- Editor de cuatro secciones desplegables, con avance manual mediante Siguiente y mini resumen. Sin quinta sección de validación. Tras la cuarta sección se abre Ver reporte completo.
- Preview con cabecera, tablas, esquemas y pie del formato de referencia. Se actualiza al editar; cada sección comienza en una hoja nueva. Comentarios y recomendaciones conservan 12 puntos con textos extensos y continuaciones.
- Fotografías completas, máximo ocho por hoja en dos columnas, marcos limitados y proporciones conservadas. Orientación automática para aprovechar área, giro manual de 90°, ampliación y controles debajo de la imagen. Preview y PDF comparten composición.
- Control dimensional editable por pieza, lecturas adicionales y unidades explícitas. No inferir unidades, tolerancias ni conformidad.
- Selector OT con búsqueda y autocompletado de cabecera desde PostgreSQL, identificación OT/nombre/cliente y Deshacer. Varios informes por OT; las tareas aún no existen.
- Correlativo de cotización local, reserva concurrente e idempotente. No representa el correlativo comercial histórico.
- Diccionario de marcas/modelos y textos frecuentes desde fuentes históricas. Selección explícita, escritura libre, conservación del texto y Deshacer. Gemini desactivado; sin generación automática de diagnósticos.
- Fechas mediante calendario de clics y regla temporal única America/Lima, UTC−05:00.
- Guardado integral explícito de ficha/fotos, versión esperada, conflictos e historial PostgreSQL. Los avances del navegador se conservan ante fallos de guardado.
- Informes guardados: buscar, ver, editar, copiar y descargar. Finalizar bloquea escritura también en el servidor; Volver a editar exige confirmación y conserva versiones. Cancelar no cambia el informe.
- Corpus JSON y catálogo fotográfico con procedencia, hashes y etiquetas candidatas pendientes de revisión, preparados para una futura evaluación RAG. Sin embeddings ni modelos activos.
- Skills locales SDD/TDD, UX, marca y Docker; diagrama original guardado como referencia. Código, especificaciones y recursos portables quedan versionados.

## Comparación de la barra lateral con el original

Comparación directa de `frontend/src/components/Sidebar.tsx` contra `origin/main` en la base indicada.

| Elemento original | Estado de este hito | Trabajo restante |
| --- | --- | --- |
| Resumen | Conservado | Reflejar el cierre de edición en sus indicadores, separado del estado técnico histórico. |
| Evaluaciones | Conservado | Completar jerarquía OT → tareas → informes; abrir un informe guardado respeta el bloqueo de edición. |
| Documentos | El acceso `documentos` muestra ahora Informes guardados | Recuperar un acceso independiente a la gestión DOCX/PDF original cuando su contrato y persistencia estén integrados. `DocumentsView.tsx` se conserva, pero no está conectado al menú. |
| Revisión y aprobación | Oculto en el menú; código heredado conservado | Recuperar como pantalla independiente, fuera de las cuatro secciones, después de implementar R19: confirmación, revisión esperada, persistencia, historial y requisitos/roles definidos. No reactivar botones heredados que cambian estado directamente. |
| Historial | Conservado | Integrar su vista heredada con las versiones PostgreSQL del nuevo guardado; hoy son mecanismos separados. |
| Cerrar menú móvil | Sustituido por Ocultar barra lateral | El control está dentro de la barra; Mostrar barra lateral permite recuperarla desde arriba a la izquierda. |

Estos puntos quedan registrados como pendientes explícitos del PR. La barra no se declara idéntica al original. Recuperar navegación no debe reintroducir una quinta sección ni confundir Finalizado con Aprobada/Emitida.

## Validación comprobada

- Suite de dominio e integración PostgreSQL: **61 pruebas aprobadas, 0 fallidas**. `harness/test-local.ps1` recrea sólo `hpi_test` y conserva `hpi_local`.
- Compilación Docker de backend y de las dos entradas frontend.
- Pruebas manuales mediante la app: formulario desde cero, selección de OT, campos/lecturas, carga de fotos por selector, guardado y recarga, preview/PDF y cierre/reapertura.
- Distribución con 24 fotos distintas de 24 informes: seis verticales, seis casi cuadradas, seis panorámicas y seis horizontales. Casos de 2/8/9/24 fotos distribuyen 2, 8, 8+1 y 8+8+8 por hojas fotográficas. Once giros de 90° en el caso final; fotos preservadas al guardar/reabrir.
- Aplicación y Deshacer en comentarios, recomendaciones, trabajos y conclusiones; no duplicar texto ni sustituir el existente.
- Finalizar, cancelar reapertura, reabrir, editar y volver a finalizar; escritura cerrada rechazada con 423 y revisión obsoleta con 409.
- Listado de guardados sin desplazamiento horizontal a 1003 px de ventana: tabla de 666 px con identificación y acciones visibles.

Las evidencias privadas se conservan en `.local/validation/`: `final-flow-green.txt`, `quick-text-ui-check.json`, `finalization-ui-check.json`, `saved-layout-check.json` y `varied-report-photos/`. No forman parte de Git ni del PR.

EV-2324 es la ficha real de trabajo y permanece en borrador. EV-2326 es un caso visual identificado, con fotografías de otras OT usadas sólo para comprobar distribución; quedó Finalizado para probar el bloqueo, sin constituir diagnóstico, aprobación o emisión.

## Reproducir en local

1. Instalar Docker Desktop y aportar las fuentes/semilla privadas en `.local/data` por un canal autorizado. Git no contiene los informes, imágenes extraídas ni la base de trabajo.
2. Ejecutar `./harness/start-local.ps1` desde la raíz del clon. Crea `.env` local si falta y arranca los servicios. Abrir `http://127.0.0.1:5183/`.
3. Crear evaluación, elegir OT y completar las cuatro secciones. Las fotos se suben mediante el selector de imágenes, no importando un informe PDF al formulario.
4. Abrir Ver reporte completo, guardar y consultar Informes guardados. Finalizar y reabrir sólo el caso de prueba elegido.
5. Ejecutar `./harness/test-local.ps1` para repetir la suite. Si cambió código, reconstruir antes con `docker compose up -d --build`.

`/local.html` conserva el prototipo inicial de importación JSON, corpus y exportación HTML/JSON. No sustituye el editor principal.

## Límites y siguientes trabajos

- [ ] Recuperar las partes de navegación original detalladas arriba, con contratos persistidos y separación del cierre de edición.
- [ ] Jerarquía OT → tareas → informes y contrato real de integración ERP.
- [ ] Aprobación técnica/emisión con roles, confirmación y auditoría; R19 sigue pendiente para esas acciones.
- [ ] Integración final del DOCX heredado. El PDF actual usa la misma composición del preview, rasterizada; los datos se editan en la app, el texto del PDF no es seleccionable.
- [ ] Revisión humana de extracciones, mediciones, tablas, etiquetas fotográficas y formato final.
- [ ] RAG/modelos/embeddings y evaluación de sus resultados; corpus preparado no implica IA implementada.

El PR preserva código y documentación. El volumen PostgreSQL, `.local/data` y `.env` requieren respaldo privado separado: Git no respalda esos datos. El servicio escucha en localhost y no se presenta como despliegue empresarial con autenticación.

Referencias: [SDD](../specs/001-flujo-local.md), [preview](../specs/preview-original.md), [RAG](../specs/rag-details.md), [dataset fotográfico](../specs/observation-dataset.md), [plan](../PLAN.md) y [estado](../ESTADO.md).
