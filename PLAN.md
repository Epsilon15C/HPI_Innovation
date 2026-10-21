# Plan de implementación local

Frente vigente: preview editable HPI-OP-F004 dentro de la interfaz React original, paginación TypeScript, fotos automáticas y control dimensional dinámico. Selector OT con búsqueda desde PostgreSQL, OT/nombre y cliente/equipo; ampliar cabeceras reales y generar cotización correlativa. Cuatro secciones con mini resumen y Siguiente manual, sin confirmaciones de navegación. Después de la parte 4, Ver reporte completo como acción: guardar ficha/fotos en PostgreSQL, ver, editar y descargar PDF desde Informes guardados. Sin quinta validación ni envío a revisión. Repetición real de OT 2321 y copia identificada para doce fotos por pieza verificadas, sin OT/clientes simulados. Conservar fuente y fichas anteriores. R39–R41 sustituyen el cierre anterior; ERP externo y tareas siguen pendientes.

Este pedido sustituye la restricción histórica de sólo análisis para este clon. No cambia la propuesta comercial ni implica inicio contractual confirmado.

Precisión 19-10-2026: controlar por separado la barra izquierda y el preview derecho. El botón para ocultar la navegación va dentro de la propia barra izquierda, y su recuperación arriba a la izquierda. Retirar el botón flotante inferior derecho. Añadir diccionario PostgreSQL con búsqueda/texto libre para marcas, modelos, descripciones y aplicaciones, alimentado desde las OT reales y con alta manual explícita; no inferir equivalencias de marcas. R35/R36 conservan estas decisiones.

Legibilidad R37/R38: lector con zoom y avisos de secciones vacías fuera de las hojas. Medidas a 8,04 puntos de la fuente; valores demasiado largos continúan completos. Comentarios y recomendaciones aumentan a 12 puntos con interlineado 16, también con varios párrafos, recalculando páginas sin achicar ni recortar. Esta precisión sustituye el tamaño previo en esos dos bloques; no rellenar espacios con datos inventados.

Corrección posterior R42: máximo ocho fotografías por página de componente, dos columnas/cuatro filas y recuadros horizontales de 250 × 140 puntos como máximo. Conservar imágenes completas y centradas de distintas proporciones, separación uniforme y tamaño limitado cuando haya pocas. El texto ocupa lo que quede o continúa en otra hoja. Usar el mismo motor en preview y PDF; comprobar ocho más seis fotos de tamaños mixtos en la copia identificada, conservando el informe de trabajo.

Últimas precisiones R43–R47: retirar aviso superior; textos frecuentes desde corpus PostgreSQL para rellenar con clic y deshacer; orientación automática que ocupe más área, con giro manual/zoom y controles debajo de las fotos. Estado Finalizado en guardados bloquea edición hasta Volver a editar, con una confirmación breve y versión persistida. Implementación y pruebas locales terminadas: 61 automáticas; UI de 24 fotos de 24 informes, textos, giro/recarga y cierre/reapertura. EV-2326 es sólo el caso visual y queda cerrado; no finalizar el informe real de trabajo EV-2324.

1. SDD: especificar flujo azul, entidades, límites, estados y pruebas en `specs/001-flujo-local.md`.
2. TDD: ejecutar casos negativos antes del código; implementar y repetir contra PostgreSQL aislado.
3. Estandarizar corpus real: una fuente por SHA-256, páginas literales, encabezados detectados, bloques verdes candidatos y fotos con página. Mantener revisión pendiente.
4. API y panel TypeScript; adaptar stack existente. Datos y snapshots PostgreSQL; archivos privados en volumen montado, sin imágenes en capas Docker.
5. Validar arranque, reimportación, conflictos, persistencia, snapshot y exportación. Documentar qué falta de ERP, formato final, modelos, aprobación y roles.

Precisiones del mismo pedido: instalar skills locales para SDD/TDD, Docker/datos y marca HPI; añadir logo/paleta portables; desactivar Gemini; priorizar editor flotante al pulsar fotos y vista previa a la derecha. Implementados en este clon. La selección por dimensiones reduce recursos gráficos pequeños en el borrador inicial, conservando todos los bytes de evidencia. Validación y pendientes reales en `ESTADO.md`.


Actualización 21-10-2026: integración de main cc9cc05 en rama candidata, con Word, ventanas de alta/clonado/salida, ficha mínima de clientes/contactos, boletines de OT y vínculo de cotización. Contratos en specs/002-ot-clientes-word.md. El quinto paso permanece fuera del formulario; el historial consulta versiones PostgreSQL. Validación JSON delegada terminada sin importar diagnósticos. Detalle y límites en docs/HITO-02-main-ot-clientes-word.md. La actualización sustituye el pendiente anterior de generación Word básica, conservando el cotejo geométrico final y las aprobaciones técnicas como pendientes.
