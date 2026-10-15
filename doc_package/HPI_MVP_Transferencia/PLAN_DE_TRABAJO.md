# Plan de trabajo — MVP HPI en AWS

## Fase 0 — Transferencia y decisiones
- Leer este paquete y adjuntar la plantilla oficial HPI-OP-F004.
- Confirmar ámbito de unicidad de OT.
- Confirmar región AWS, presupuesto mensual aproximado, identidad corporativa y entorno.
- Designar usuarios clave de Operaciones y Calidad.

**Salida:** lista de decisiones y riesgos aprobada.

## Fase 1 — Prueba de concepto documental (bloqueante)
- Inspeccionar la plantilla DOCX oficial.
- Identificar campos de texto, tablas, imágenes, encabezados, pies y firmas.
- Crear DOCX de prueba con datos ficticios.
- Probar la conversión PDF en una ejecución compatible con AWS.
- Comparar visualmente página por página.

**Salida:** prueba DOCX/PDF y decisión documentada de la estrategia de conversión.

## Fase 2 — Diseño de aplicación
- Definir entidades, relaciones, restricciones e índices.
- Definir campos obligatorios por estado.
- Definir permisos y casos negativos.
- Definir snapshots y auditoría.
- Definir almacenamiento privado y política de retención.

**Salida:** esquema de datos, diagrama y matriz de permisos revisados.

## Fase 3 — Base de aplicación
- Crear repositorio TypeScript.
- Configurar linting, formato, tests, variables de entorno y CI.
- Implementar autenticación y autorización backend.
- Implementar OT, CIL, EV global y evaluación.
- Implementar flujo de revisión, observación, aprobación y reapertura.

**Salida:** flujo funcional sin generación documental definitiva.

## Fase 4 — Documentos
- Rellenar plantilla oficial versionada.
- Generar DOCX/PDF.
- Guardar archivos privados.
- Registrar hashes, revisión, plantilla, usuario y timestamp.
- Implementar reintentos idempotentes y trazabilidad de errores.

**Salida:** emisión completa con artefactos inmutables.

## Fase 5 — UAT y seguridad
Casos mínimos:
- Dos usuarios intentan crear la misma OT+CIL.
- Altas simultáneas no producen EV duplicado.
- Un Evaluador no puede aprobar llamando directamente a la API.
- No se puede emitir una revisión no aprobada.
- Reapertura requiere motivo y conserva documentos anteriores.
- La nueva emisión requiere aprobación nueva.
- Un usuario no autorizado no puede descargar un archivo adivinando la URL.
- El PDF mantiene el diseño esperado.
- Backup y restauración comprobados.

**Salida:** acta de UAT y lista de defectos cerrada.

## Fase 6 — Piloto y producción
- Desplegar ambiente piloto.
- Capacitar usuarios.
- Probar con casos controlados.
- Aprobar checklist de seguridad, soporte, monitoreo y backups.
- Autorizar producción formalmente.

**Salida:** acta de salida a producción y plan de reversión.

## Reglas de gestión
- No avanzar si un requisito bloqueante no está validado.
- Registrar decisiones con fecha, responsable y justificación.
- Cada entrega debe indicar qué está implementado, qué está probado y qué falta.
- Nunca presentar prototipos o código no ejecutado como software validado.
