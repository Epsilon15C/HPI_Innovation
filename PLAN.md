# Plan de implementación local

Este pedido sustituye la restricción histórica de sólo análisis para este clon. No cambia la propuesta comercial ni implica inicio contractual confirmado.

1. SDD: especificar flujo azul, entidades, límites, estados y pruebas en `specs/001-flujo-local.md`.
2. TDD: ejecutar casos negativos antes del código; implementar y repetir contra PostgreSQL aislado.
3. Estandarizar corpus real: una fuente por SHA-256, páginas literales, encabezados detectados, bloques verdes candidatos y fotos con página. Mantener revisión pendiente.
4. API y panel TypeScript; adaptar stack existente. Datos y snapshots PostgreSQL; archivos privados en volumen montado, sin imágenes en capas Docker.
5. Validar arranque, reimportación, conflictos, persistencia, snapshot y exportación. Documentar qué falta de ERP, formato final, modelos, aprobación y roles.

Precisiones del mismo pedido: instalar skills locales para SDD/TDD, Docker/datos y marca HPI; añadir logo/paleta portables; desactivar Gemini; priorizar editor flotante al pulsar fotos y vista previa a la derecha. Implementados en este clon. La selección por dimensiones reduce recursos gráficos pequeños en el borrador inicial, conservando todos los bytes de evidencia. Validación y pendientes reales en `ESTADO.md`.
