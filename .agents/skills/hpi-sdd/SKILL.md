---
name: hpi-sdd
description: Define y mantiene especificaciones ejecutables del flujo de informes HPI, contratos, decisiones y aceptación trazable. Usar antes de implementar o al cambiar alcance; SDD significa desarrollo guiado por especificación.
---

# SDD para HPI

Leer `ESTADO.md`, `PLAN.md` y la especificación vigente en `specs/` antes de cambiar comportamiento o contratos.

1. Crear o actualizar la especificación (`specs/0XX-nombre.md`) antes de escribir código: alcance, entradas, salidas, estados, errores, persistencia, aislamiento cliente/taller y criterios de aceptación.
2. Mantener contratos clave:
   - Guardar y editar exige revisión esperada (`expectedRevision`) con control de concurrencia optimista (`409`).
   - Informes `Finalizado` bloquean escritura (`423`) hasta reapertura explícita.
   - `OT` no es llave única de documento (una OT puede tener varios cilindros/informes).
   - Validación de payloads con `@sinclair/typebox` en `backend/src/local/schemas/` y tipos compartidos sin dependencias en `shared/`.
   - El portal cliente y las exportaciones Word jamás exponen maestros internos ni el despiece individual de sellos (`component_catalog.seals`).
3. Actualizar `ESTADO.md` y `PLAN.md` solo cuando exista evidencia ejecutada y verificada.
