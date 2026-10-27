# Hito 48 · Trabajos con referencias por pieza

R154, 25-10-2026, America/Lima. La sección Maquinados y recuperaciones permite buscar trabajos históricos a partir de la observación/recomendación de una pieza, elegir varios y añadirlos con un clic. Comparte selección, citas, estados y Deshacer con la ayuda de conclusiones. La preparación literal desde recomendaciones conserva su función; ambas acciones son explícitas.

## Comportamiento y límites

«Sugerir trabajos» recupera únicamente bloques trabajo de otros documentos, respetando exclusión de origen y alcance de piezas. Nada seleccionado por defecto; máximo tres referencias y 6.000 bytes por paquete. La lista actual se valida completa y queda representada por su SHA-256 en el paquete, sin enviar sus textos al generador. Los contextos y políticas históricas de conclusiones/recomendaciones conservan su formato; trabajos usa `section-context-work-v1` y `section-work-proposal-v1`.

Añadir conserva filas manuales, vacías, orden y textos. La propuesta queda editable. Deshacer restaura la lista/procedencia anterior sólo mientras ambas coincidan con el resultado aplicado; una edición posterior impide reemplazarlas. Cambiar fuente, lista, observación, recomendación o pieza invalida resultados pendientes. Las citas son consultables y se guardan explícitamente con el informe en PostgreSQL, con validación de destino/pertenencia. Copias y portal de cliente excluyen los metadatos internos.

La deduplicación es literal normalizada, no una certificación de equivalencia técnica: dos formulaciones de bruñido pueden parecer distintas para ese filtro. El trabajador debe elegir sólo lo que corresponda. No se afirma que las referencias históricas sean el diagnóstico de la pieza actual. La selección local no usa un LLM; el contrato de redacción opcional con OpenAI se verificó mediante transporte simulado, sin configurar ni llamar cuentas reales. Jev/Decisions siguen como clasificadores de evaluación, no generadores de texto.

## Pruebas

Tres pruebas nuevas fallaron primero sobre la implementación previa; las 293 anteriores pasaban. Implementación y regresión final: **298/298**, PostgreSQL `test-db/hpi_test` nuevo en tmpfs, retirado al terminar. Incluyen consulta/recomendación completa, base y lista por huella, límites, inyección antes de inferencia, citas, números ajenos, selección/duplicados/Deshacer, destino alterado, copia ajena, campos extra, persistencia/reapertura, fuentes obsoletas y redacción tipada simulada. API y las tres entradas web compiladas en Docker.

QA nativa: copia INF-000044, OT 2325, V1, marcada «QA · trabajos con referencias · fuente OT 2325», creada desde INF-000030/V14. La primera consulta a Camisa produjo tres referencias en 3.278 bytes; dos selecciones añadieron dos filas conservando las nueve anteriores. Deshacer exacto y reapertura desde Guardados con once trabajos y fuentes verificadas. Tras guardar, la búsqueda excluye esos textos y entrega otras opciones en 3.310 bytes. Cuatro contextos de ensayo, dos propuestas locales y un índice nuevos. Auditoría SELECT-only de siete búsquedas/cuatro índices/1.124 candidatos sin fallos de huella, origen o repetición; ninguna llamada externa.

Escritorio y 391 px (contenido/viewport 376/376), selección sin aplicar ni guardar al marcar, consola sin advertencias/errores observados. Sesión/pestaña QA cerradas, viewport restablecido. Evidencia privada: `.local/validation/r154-desktop-suggestions.png`, `r154-mobile.png`, `r154-persistence.json`, `r154-index-audit.json`, `r154-final-green.txt` y sus fuentes de comprobación.

## Documentos y conservación

Word ARC-000032 y PDF ARC-000033 descargados desde el reporte guardado: ocho páginas cada uno, trece fotografías en Word y en el contenido de la copia. Los dos textos añadidos son nodos Word editables, sin protección de edición; se comprobaron también en el PDF renderizado por LibreOffice. Se renderizaron y revisaron las ocho páginas de ambos formatos y los dos cierres ampliados. No se modificó el compositor ni se afirma igualdad geométrica entre Word y PDF: mantienen sus formatos existentes. LibreOffice es la comprobación realizada; no se probó Microsoft Word de escritorio.

INF-000030 conserva V14 y hash `b0d0e4411691d7cb225ee7d303fdddf51c74871c59dc9d89d8c262f8160b1aea`; la copia conserva exactamente las trece fotos, repuestos, cotas, observaciones y recomendaciones. Se guardaron dos selecciones históricas sólo para el ensayo QA, sin aprobación mecánica. Las 42 tablas no afectadas permanecen idénticas y las ocho afectadas conservan todas sus filas anteriores exactas; sólo se añaden copia/versión, archivos/aprendizaje y trazas de esta prueba. Siete secuencias incluidas en el cotejo del respaldo.

Respaldo `.local/backups/delivery-20261025-092851`, restaurado en `restore-db/hpi_restore_check` tmpfs: 50 tablas/7 secuencias idénticas, SHA-256 del dump `44e9d74958888b43215ab12c6361e82f0c88bd11d38ce3250e18f3eceb399614`. Base final igual a dicho respaldo; test/restore temporales retirados. Una consulta manual de diagnóstico produjo un error de sintaxis SQL de sólo lectura y se corrigió; no es un fallo del guardado ni se afirma un log totalmente vacío.

Imágenes finales locales: API/worker `a9bbc43f769b392d4b1da51c666c9ecdd216f2452aae9129431a80ebb00156bc`, web `b64f1e57562bad5863cedb3d6355ec0e5b09f0bbdf5eaefb3baac013e109b587`; vectorizador conservado. HTTP local 200 en `http://127.0.0.1:5183/`, sin despliegue externo. Fuentes, fotografías, secretos y respaldos privados fuera de Git y capas Docker.

## Continuación del objetivo

Ampliar la prueba administrativa y conjuntos reproducibles a trabajos; hoy sus selectores siguen en recomendaciones/conclusiones y los contextos de captura sin versión verificada no sirven como evaluación independiente. Medir relevancia y redundancia con etiquetas técnicas separadas de QA. Continúan calibración/comparación real Jev/OpenAI, generación/tokens, UX/análisis/3D y operación dentro del objetivo completo; este hito no lo da por terminado.
