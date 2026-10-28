# 045 · Foco entre modelo y evidencia

R182 · 28-10-2026, America/Lima. Un solo incremento local de navegación del visor, derivado del pedido de Bryan de mejorar UX y visibilidad sin saturar recursos.

## Brecha comprobada y alcance

AssemblyViewerCore ya tiene botones Evidencia y Volver al modelo en la vista integrada. Su función jumpTo sólo ejecuta scrollIntoView; no mueve el foco. Los destinos no admiten foco programático. Por ello el salto visual no lleva consigo la posición de navegación del teclado. No atribuir este hallazgo de código a una prueba visual ya realizada.

- UX01: al activar Evidencia, desplazar y enfocar su sección; al activar Volver al modelo, desplazar y enfocar la escena. Hacer focus con preventScroll antes del desplazamiento explícito para no provocar dos saltos.
- UX02: los dos destinos admiten foco programático con tabIndex -1 en el visor integrado. No añadir paradas de Tab en la navegación normal. Conservar nombres accesibles y usar región identificada para la escena.
- UX03: desplazamiento smooth en modo normal y auto con movimiento reducido; resolver la preferencia vigente al activar el botón. Si el destino no existe, no producir un error. Sin temporizadores, listeners adicionales, nuevos textos ni controles.
- UX04: mostrar contorno de foco visible con los colores HPI. Conservar fondo claro, selección, separación, montaje, cámara, puntos/fotos y datos. No convertir este salto en guardado o cambio de diagnóstico.

## Aceptación y recursos

Antes del cambio funcional, prueba pequeña que registre foco y desplazamiento: foco preventScroll antes de scroll, opciones normal/reducida y destino ausente. Ejecutar rojo/verde sólo al disponer del slot de pruebas. La prueba con dobles comprueba ese contrato; no acredita comportamiento real del navegador.

Con slot posterior, compilar con dependencias existentes y límite acordado; comprobar en el visor real integrado de un informe guardado que ambos botones transfieren document.activeElement al destino y que Tab continúa dentro de ese bloque, sin perder selección/foto. Revisar el contorno y ancho móvil; escritorio conserva recorrido. No repetir aceptación de raíz estable R181. Capturas/recibos en .local/exportaciones/2026-10-28/foco-inspeccion/.

No hace falta PostgreSQL, modelos, nuevas dependencias o nube. No iniciar build, contenedor o navegador sin slot explícito. Sin publicación, credenciales o escrituras de negocio. Hasta ejecutar la aceptación, registrar la implementación y su validación por separado.
