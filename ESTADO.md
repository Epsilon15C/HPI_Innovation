# Estado HPI · flujo local

## Objetivo

Pedido vigente: 19-10-2026, America/Lima. Crear clon y rama de desarrollo; analizar y conservar TypeScript/PostgreSQL; usar SDD (desarrollo guiado por especificación) y TDD (pruebas antes del código); levantar con Docker el flujo azul del diagrama. Poblar datos iniciales desde informes reales y guardar detalles verdes en JSON para evaluación futura de modelos.

## Pendientes

- [x] Clon independiente desde f90e498, sin enlaces físicos, rama `codex/flujo-informes-local` y remoto original.
- [x] [SDD](specs/001-flujo-local.md), [contrato JSON](specs/report-content.schema.json), decisiones y pruebas trazables.
- [x] Migración y carga idempotente: 43 fuentes, 286 páginas, 1.837 recursos de imagen y 471 bloques literales. 989 imágenes preseleccionadas por tamaño, sin clasificación técnica.
- [x] Prototipo en `/local.html`: importación JSON mapeada, alta manual, componentes, fotos, lecturas, formato/gráfico, guardado con revisión y exportación HTML/JSON pendiente de aprobación.
- [x] Corpus verde privado `.local/data/corpus-green-v1.json`, sin IA ni embeddings.
- [x] Docker activo y pruebas contra `hpi_test`; respaldo PostgreSQL restaurado en otra base y conteos iguales.
- [x] Cinco skills locales instaladas en `.agents/skills/`, con logo/paleta en `brand/`; validador oficial de skills aprobado.
- [x] Guardar y cotejar por SHA-256 la [imagen original de Bryan](specs/references/flujo-azul-verde.png); [mapa de bloques](specs/references/flujo-azul-verde.md) enlazado desde skills.
- [x] Desactivar Gemini, ignorar claves heredadas y devolver `AI_DISABLED` en rutas IA antiguas. El modo local no las registra.
- [x] Recuperar primero la interfaz original en `/`, con Sidebar, Topbar y App conservados; después añadir sólo preview de hojas y colores en su ficha. Captura de restauración en `.local/validation/interfaz-original-restaurada.jpg`.
- [x] Añadir hojas a la derecha, ampliación, checks y estados rojo/amarillo/verde. Una edición invalida su check. Sin lecturas conserva amarillo salvo No aplica explícito. Esta revisión visual se guarda en el almacenamiento original del navegador, sin equivaler a aprobación.
- [x] Añadir nombre de OT sugerido y editable en ambas fichas; marcar la sugerencia cuando falta un nombre informado. Todavía es un campo del informe, no un maestro común de OT.
- [x] Documentar ventanas flotantes Aceptar/Cancelar para aprobaciones/transiciones en R19, con pruebas de aceptación.
- [ ] Integrar el PostgreSQL y los 43 informes reales en la interfaz original. Actualmente `/` mantiene sus demos/localStorage; `/local.html` usa los datos reales y PostgreSQL.
- [ ] Modelar la jerarquía OT → tareas → informes y el nombre compartido de OT. Ya se permiten varios informes con el mismo texto OT; la interfaz original también admite varias EV por OT. No hay entidad/tarea implementada.
- [ ] Implementar R19: ventanas de confirmación y transiciones persistidas; no confundir requisito escrito con función existente.
- [ ] Revisar mediciones/tablas y clasificación fotográfica contra PDF, acordar formato final y contrato real ERP. La importación de archivo no verifica integración ERP.

## Último avance

Clon principal separado de `../HPI_Innovation`, donde siguen abiertos EDA y formato documental. Base inicial f90e498; rama local `codex/flujo-informes-local`; sin push. Se mantiene el stack React/Vite/TypeScript y Fastify/pg, con PostgreSQL 17 aislado. El modo local exporta HTML autónomo con logo/fotos y JSON con hash real; no integra todavía el generador DOCX heredado.

Pruebas TDD: fallos iniciales registrados antes del código de dominio, Gemini, UX, importación, páginas y nombre de OT; resultados en `.local/validation/`. Última ejecución completa: **31 pruebas, 31 aprobadas, 0 fallidas**, en `.local/validation/integration.txt`. Integración comprueba rollback, reimportación, conflictos 409, pertenencia de fotos, snapshot inmutable, hash y corpus literal con offsets. Compilación de ambas interfaces comprobada en Docker. Las pruebas de checks impiden verde con obligatorios faltantes y con datos opcionales pendientes sin No aplica.

Navegador real: interfaz original y sus barras recuperadas; en prototipo, abrir imagen → texto literal de p.1 de OT 2321 → preview → guardar revisión 3 → exportar → recargar conservando snapshot `13177b10-ca9c-42b1-8718-ab56951be745`. El texto usado fue «Componente llega a HPI.», presente en el original; no se inventó diagnóstico. En la ficha original se comprobó nombre sugerido, ampliación de hojas, amarillo → No aplica explícito/verde → amarillo al retirar No aplica, obligatorio rojo/check bloqueado y guardado local. A 1135 px, sin desbordamiento del documento y con Sidebar/Topbar presentes. [Captura final](.local/validation/preview-paginas-original.jpg). La vista previa no garantiza la paginación DOCX/PDF final.

Sin conexión ERP, inferencias, publicación, compra, reparación, mensajes ni aprobación industrial. El estado de los datos iniciales y los bloques verdes es pendiente de revisión. Los PDF y todas sus imágenes permanecen privados en `.local/`, fuera de Git y de capas Docker.

## Siguiente paso

Continuar **sobre la interfaz original**, integrar OT/tareas/informes con el API transaccional y después R19. Conservar barras y recorrido; no sustituir de nuevo la pantalla por otro shell. Referencias, requisitos y pendientes quedan en esta raíz principal, comprobada con `git worktree list --porcelain`. Actualizado: 19-10-2026 17:55, America/Lima (UTC-05:00).
