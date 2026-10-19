---
name: hpi-tdd
description: Desarrolla cambios del flujo local HPI con pruebas de comportamiento antes del código, PostgreSQL aislado y evidencia de fallo y éxito. Usar al implementar persistencia, revisiones, evidencia o exportaciones.
---

# TDD para HPI

Leer `AGENTS.md`, `ESTADO.md` y la especificación del cambio. Elegir el menor comportamiento observable que falla. Escribir primero la prueba y ejecutarla: registrar el fallo esperado antes de implementar. Un fallo de infraestructura no sustituye una regresión de negocio reproducible.

Implementar lo necesario, repetir y mejorar la estructura conservando verde la prueba. No probar sólo nombres de funciones o texto del código. Para datos, usar `harness/test-local.ps1`: crea de nuevo únicamente la base desechable `hpi_test`, mantiene intacta `hpi_local` y guarda evidencia en `.local/validation/`.

Pruebas de dominio: `backend/tests/local-domain.test.ts`. Integración real: `backend/tests/local-integration.test.ts`. Las pruebas deben cubrir el contrato afectado: null distinto de cero, negaciones, fuente/página, revisión obsoleta 409, transacción, imagen ajena y snapshot inmutable. Añadir casos sólo cuando el cambio los justifique.

Para una modificación del informe, comprobar también el documento exportado y sus fotos. TDD no valida aptitud mecánica, precisión de modelos, ERP, roles ni producción. Registrar por separado compilación, API/BD y navegador. La referencia actual de red/green está en `.local/validation/tdd-red.txt` y `tdd-green-domain.txt`.
