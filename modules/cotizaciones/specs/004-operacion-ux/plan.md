# Plan y mapa de validación

1. R35/R36/R37: escribir pruebas de comportamiento en tests/operations.test.ts, ejecutar rojo y guardar evidencia.
2. Implementar funciones puras en shared/operations.ts sin alterar contratos ni tablas de negocio.
3. R35/R38: integrar AttentionCenter en Resumen y OT; acciones abren formularios existentes o focalizan matriz/proveedor. Sin escritura al consultar.
4. R36/R37/R38: controles de orden, densidad, filtros activos, CSV y condiciones explícitas en QuotationBoard; estilos adaptables y navegación accesible.
5. Ejecutar suite/build y revisar interacciones en navegador. Construir sólo contenedor de cotizaciones, sin cambios a informes/otros servicios. Registrar resultados y límites; conservar abierto el objetivo multimodal pendiente.
