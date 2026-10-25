# Mapa del incremento UI/UX

| Requisito                    | Código                                     | Evidencia                                                                                 |
| ---------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| R14 estado por proveedor     | shared/presentation.ts, QuotationBoard.tsx | presentation.test.ts: mensaje sin oferta, parcial, revisión y completo                    |
| R15 filtros y dos vistas     | filterItems, QuotationBoard                | prueba de identidad/filtros; navegador Matriz/Por ítem y proveedor                        |
| R16 agenda práctica          | deadlineLabel, ReminderAgenda              | vencimiento sin exagerar horas/días; navegador completar y consultar completados          |
| R17 colores/labels/teclado   | componentes, style.css, main.tsx           | canales en español; iconos/texto; columna fija; navegación compacta inert                 |
| R18 ejemplo separado         | main.tsx, demoState                        | API privada 401 aun con URL de ejemplo; cambios sólo en la visita; historial temporal     |
| R19 escenario coherente      | shared/demo.ts                             | demo.test.ts: 4 ítems/3 proveedores/50 %, cantidades y precios literales por fuente       |
| R20 conservación y regresión | suite e imagen Docker                      | 23 unitarias, 19 comprobaciones de integración; revisiones/hashes de trabajo/demo iguales |

- [x] Especificar antes del código y reproducir rojo de negocio.
- [x] Implementar resúmenes, filtros, vistas y ejemplo sin credenciales.
- [x] Ejecutar unitarias, API/BD y recorrido de navegador; comparar estado real.
- [x] Actualizar documentación y estado del frente con sus límites.

Evidencias locales en `.local/validation/ux-*` y `.local/validation/uiux/`. Informe durable en docs/UIUX-002.md. La revisión de 391 px sigue pendiente; no se convierte en comprobación por existir CSS adaptable.
