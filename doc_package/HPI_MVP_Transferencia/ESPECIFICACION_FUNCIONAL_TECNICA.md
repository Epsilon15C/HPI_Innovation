# Especificación funcional y técnica — MVP HPI

**Versión de transferencia:** 1.0  
**Fecha:** 2026-10-13  
**Estado:** especificación en consolidación; no es software implementado.

## 1. Alcance del MVP

Aplicación web interna multiusuario para gestionar evaluaciones de cilindros hidráulicos y emitir informes DOCX/PDF utilizando la plantilla oficial HPI-OP-F004.

Incluye:
- Autenticación y control de acceso por rol.
- Creación/edición de evaluaciones.
- Identificación mediante OT + código interno CIL.
- Catálogos de hallazgos, zonas y recomendaciones, si HPI aprueba su contenido.
- Registro de mediciones sin tolerancias ni conformidad automática.
- Flujo de revisión, observación, aprobación, emisión y reapertura.
- Generación y almacenamiento de DOCX/PDF.
- Historial de versiones, auditoría y evidencias.
- Administración controlada de catálogos y usuarios.

Fuera de alcance hasta aprobación expresa:
- Cálculo automático de conformidad dimensional.
- Inferir nominales, tolerancias, límites o diagnósticos técnicos.
- Modificar el formato oficial de la plantilla.
- Integraciones con ERP u otros sistemas no especificados.
- Firma electrónica legalmente vinculante, si no se define el proveedor/requisito.
- Analítica avanzada o dashboards no necesarios para el flujo principal.

## 2. Flujo de estados

`Borrador → En revisión → (Observada → En revisión)* → Aprobada → Emitida`

Reglas:
- El Evaluador puede crear/editar borrador y enviar a revisión.
- El Revisor puede devolver/observar con motivo y aprobar.
- Solo el Revisor puede aprobar.
- Tras la aprobación vigente, Evaluador o Revisor pueden emitir DOCX/PDF.
- Evaluador o Revisor pueden reabrir con motivo obligatorio.
- Reabrir invalida la aprobación para la nueva revisión, incrementa revisión y exige nueva revisión/aprobación.
- Los archivos emitidos anteriormente permanecen inmutables y accesibles conforme a permisos.
- Registrar actor, timestamp, acción, estado anterior/nuevo y motivo cuando aplique.

## 3. Identificadores y unicidad

### Código de evaluación
- Formato visible mínimo: `EV-0001`.
- Global, creciente, único y no reiniciado por año.
- Asignación atómica en base de datos.
- No utilizar `MAX()+1` sin bloqueo.
- No reutilizar códigos. Se permiten huecos si una operación falla tras reservar el número.
- El formato de cuatro dígitos es ancho mínimo, no máximo.

### Orden de trabajo y cilindro
- OT es texto; no asumir que es una fecha o año.
- CIL es el código interno asignado por HPI; guardar como texto.
- Conservar valor original y valor normalizado.
- Restricción funcional propuesta: `UNIQUE(ámbito_OT, OT, CIL_normalizado)`.
- Pendiente: definir `ámbito_OT` si el número de OT se puede repetir entre sedes/sistemas.

## 4. Datos conceptuales

Entidades candidatas (ajustar con la arquitectura elegida):
- `WorkOrder`: número OT, sistema/ámbito, datos relacionados autorizados.
- `Evaluation`: código EV, OT, CIL original/normalizado, estado, revisión, responsables, timestamps.
- `EvaluationRevision` o snapshot inmutable: copia exacta de los datos revisados/aprobados/emitidos.
- `MachineSnapshot`: datos de máquina asociados a la revisión.
- `EvaluatedComponent`: componente/conjunto evaluado.
- `Finding`, `ZoneCatalog`, `FindingCatalog`: hallazgos y zonas, según catálogo aprobado.
- `Measurement`: valor decimal, unidad, método/instrumento, notas.
- `PartLine`: lista de repuestos.
- `WorkScopeLine`: mecanizados/recuperaciones.
- `Conclusion`: conclusiones redactadas/autorizadas por personal responsable.
- `PhotoEvidence`: evidencia fotográfica, metadatos y ubicación privada.
- `RecommendationCatalog` y reglas de recomendación: solo si se aprueban las sugerencias y el usuario puede aceptarlas, editarlas o rechazarlas.
- `GeneratedDocument`: formato, revisión, plantilla, hash, clave privada, emisor y timestamp.
- `ReviewEvent` / `AuditEvent`: historial de flujo y cambios relevantes.
- `User`/roles: preferir proveedor de identidad administrado si cumple requisitos.

No es obligatorio adoptar estos nombres literalmente. Mantener integridad, historial y trazabilidad.

## 5. Mediciones

- Guardar el valor decimal original y la unidad.
- Unidades dimensionales permitidas: mm, in.
- psi solo para un campo de presión existente en la plantilla.
- Guardar método/instrumento y notas si aplica.
- No guardar tolerancias en este MVP.
- No calcular PASS/FAIL ni emitir conformidad automática.
- No convertir ni redondear silenciosamente el valor capturado.

## 6. Generación documental

- Rellenar una copia de la plantilla oficial versionada.
- No alterar estructura ni textos aprobados.
- La generación DOCX y PDF debe ser reproducible y validarse visualmente.
- Cada emisión registra formato, código EV, revisión, versión/huella de plantilla, usuario, fecha/hora, clave de almacenamiento y SHA-256.
- Guardar archivos fuera de almacenamiento público.
- Descargar solo tras autenticar y autorizar al usuario.
- No sobrescribir archivos emitidos. Una nueva emisión genera un nuevo artefacto.
- Elegir y probar una estrategia de conversión PDF compatible con el runtime AWS. No asumir que una librería JavaScript por sí sola renderiza Word con fidelidad perfecta; hacer prueba de concepto temprano.

## 7. Seguridad y auditoría

- TLS/HTTPS y secretos en AWS Secrets Manager o servicio equivalente.
- No almacenar contraseñas propias si se puede utilizar identidad administrada.
- Autorización backend para cada acción sensible.
- Validar tipos, tamaño y contenido de archivos cargados.
- Archivos en S3 privado; bloquear acceso público; servir mediante backend o URLs prefirmadas de duración limitada.
- Registrar cambios de estado, aprobación, reapertura, emisión y operaciones administrativas.
- Separar desarrollo, pruebas y producción.
- Política de backups, retención, recuperación y borrado por definir.
- Evitar registrar datos sensibles o credenciales en logs.
- Control de concurrencia para evitar que un usuario sobrescriba cambios de otro.

## 8. Criterios de aceptación esenciales

1. CIL se conserva como texto y es el código interno HPI.
2. No se crea una segunda evaluación para la misma OT y CIL normalizado dentro del mismo ámbito de OT.
3. EV global no se duplica bajo altas simultáneas, no se reinicia por año ni se reutiliza.
4. Solo el Revisor puede aprobar.
5. La emisión requiere aprobación vigente.
6. Reabrir requiere motivo, invalida la aprobación para la nueva revisión y conserva archivos previos.
7. Cada DOCX/PDF emitido tiene metadatos y hash.
8. Ningún documento es públicamente accesible.
9. No se guardan tolerancias ni se calcula conformidad dimensional automática.
10. Los documentos generados se cotejan visualmente contra la plantilla oficial.
11. Se prueba recuperación de backup antes de producción.
12. El usuario solo puede consultar/descargar registros para los que tenga permiso.

## 9. Decisiones aún requeridas

- Ámbito único de OT.
- Lista exacta de campos obligatorios por estado.
- Campos dimensionales exactos y ubicación según plantilla.
- Existencia de campo de presión.
- Roles de administración y custodio de la plantilla.
- Retención, borrado y recuperación.
- Región, presupuesto y arquitectura AWS.
- Proveedor de identidad y necesidad de MFA/SSO.
- Estrategia PDF tras una prueba de fidelidad.
