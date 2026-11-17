# 046 · Página actual en la navegación

R183 · 29-10-2026, America/Lima. Incremento local acotado autorizado para revisar un control con emil-design-eng y review-animations; R182 permanece cerrado.

## Inconsistencia comprobada

Sidebar.tsx aplica nav-active a la página seleccionada, pero sus botones no exponen aria-current ni un estado equivalente. El estado visual no está disponible para ayudas técnicas. Se corrige sólo ese contrato del control de navegación, sin crear una nueva transición, mover foco o alterar apertura/cierre de paneles.

- NAV01: exactamente el botón cuya id coincide con active expone aria-current=page. Los demás omiten ese atributo. Una página que no está en el menú, como formulario, no marca otra por suposición.
- NAV02: solicitar navegación no cambia el estado accesible por sí mismo; el indicador sólo cambia cuando el padre entrega el nuevo active. Cancelar una navegación mantiene el estado actual. No sustituir el contrato de datos ni implementar guardados/rutas en Sidebar.
- NAV03: conservar botones nativos, etiquetas, eventos, orden, foco, estilos HPI/semáforos y comportamiento de open. Sin nuevos listeners, timers, dependencias, animaciones o cambios a tablas/importes/mediciones. No revisar todo el producto ni rehacer R182.

## Revisión y aceptación ligera

| Antes | Después | Motivo |
| --- | --- | --- |
| Página actual sólo representada por nav-active | Mismo aspecto y aria-current=page sólo en el botón activo | Hacer disponible la orientación actual sin depender del color |

Los botones nav-item de este alcance no definen una animación de movimiento propia; no se añade ninguna. La transición del contenedor móvil no se modifica ni se presenta como auditada mediante esta corrección del estado de cada botón. Movimiento reducido/apertura interrumpida quedan fuera de esta prueba, sin inventar un fallo de ellos para justificar el cambio.

TDD: renderizar Sidebar real con React y react-dom/server ya instalados, sin browser/DOM. Comprobar todas las páginas del menú, ausencia de selección inventada para formulario y solicitud/cancelación de navegación antes del cambio de props. Registrar rojo de estado accesible ausente, luego verde. Ejecución efímera1CPU/256MiB/heap192, sin red, DB, GPU o nuevas dependencias. Evidencia bajo .local/exportaciones/2026-10-29/navegacion-actual/.

Límite: SSR/elementos React acreditan markup y callbacks, no anunciamiento por lector de pantalla, navegación por Tab real, apertura/cierre visual o rendimiento en móvil. No build de aplicación completa, navegador pesado, publicación, nube o credenciales.

## Límite de la ejecución inicial

29-10-2026: preparado el runner de SSR, pero Docker Desktop no expone el canal del motor. La comprobación de imagen falló antes de iniciar contenedor o test; no es rojo de comportamiento. El runtime alternativo disponible no contiene React/ReactDOM/TypeScript/lucide-react. No se instalan ni se arranca infraestructura en este encargo. node --check valida sólo la sintaxis del runner propio; no acredita SSR ni NAV01–NAV03. Implementación pendiente hasta ejecutar rojo válido, sin modificar Sidebar. Recibo availability-receipt.json separa cada límite. No se usa un parser o React simulado para fingir la comprobación.
