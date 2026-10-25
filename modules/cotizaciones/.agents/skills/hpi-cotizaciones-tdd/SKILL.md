---
name: hpi-cotizaciones-tdd
description: Ejecuta rojo, implementación mínima y verde para dominio, API y PostgreSQL de cotizaciones HPI.
---

Escribir primero una prueba de comportamiento vinculada al requisito. Ejecutarla y conservar el fallo esperado en .local/validation. Un fallo de instalación no es una prueba roja de negocio. Implementar, repetir y revisar. npm test cubre dominio; npm run test:integration exige TEST_DATABASE_URL con base hpi_quotes_test y recrea sólo su esquema. Nunca usar la base de trabajo para pruebas destructivas. Validar navegador para cambios de interacción. Guardar evidencia y límites en ESTADO.md.
