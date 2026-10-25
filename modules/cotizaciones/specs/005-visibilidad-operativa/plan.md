# Plan y mapa de comprobación · 005

1. Especificar R39–R41; pruebas de comportamiento en tests/visibility.test.ts con resultado rojo conservado.
2. Resolver filtros/actividad en src/shared/visibility.ts, sin mutar el estado ni crear persistencia nueva.
3. Integrar WorkOrderOverview en Resumen y accesos de proveedor/actividad en QuotationBoard; CSS adaptable, etiquetas e iconos.
4. Comprobar regresión unitaria y build; navegador para filtros/limpieza, sincronización de proveedor y fechas/semáforos. Conservar evidencia en .local/validation/uiux-005 y límites en docs/UIUX-005.md.

R39 → tres pruebas de búsqueda/cobertura/urgencia y navegador en Resumen. R40 → navegador en Cotizaciones/selector/limpieza. R41 → dos pruebas de orden/exclusión/ausencia y navegador en tarjetas de proveedor. Se conservan comandos y permisos previos; este incremento no requiere migración ni recreación de PostgreSQL.
