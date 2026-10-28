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

Precisión posterior de coordinación: con slot, usar una fixture DOM acotada y explícita, helper/JSX y estilos reales, sin iniciar WebGL/GPU ni exigir informe guardado. Comprobar ambos botones, document.activeElement, continuación de Tab y contorno/ancho móvil. No atribuir ese resultado a QA3D integrada, persistencia o un informe real guardado. Si el aislamiento no permite comprobar una parte, conservar ese límite. Reduced-motion queda cubierto por unidad si el control del navegador no admite emulación; no cambiar preferencias del sistema. No repetir aceptación de raíz estable R181. Capturas/recibos en .local/exportaciones/2026-10-28/foco-inspeccion/.

No hace falta PostgreSQL, modelos, nuevas dependencias o nube. No iniciar build, contenedor o navegador sin slot explícito. Sin publicación, credenciales o escrituras de negocio. Hasta ejecutar la aceptación, registrar la implementación y su validación por separado.


## Resultado individual de aceptación DOM

Slot posterior autorizado: fixture de Core/helper/estilos reales y Evaluation sintético, alias QA sólo de AssemblyScene para activar fallback2D del producto. Unidad7/7 y bundle Vite aislado512MiB, sin Three/WebGL; no typecheck completo. Móvil391×844: foco Evidencia→Tab retorno→foco escena→Tab Reintentar, contornos visibles y ancho376. Escritorio: sin nuevas paradas de Tab, ancho1280. Reduced-motion sólo unidad por falta de emulación CUA. Evidencia privada dom-182152; captura persistida bloqueada EPERM, recibo/manifest guardados. Resultado individual cumplido; revisión estática y móvil independiente aceptadas después, según el cierre de Hito73. No extender la afirmación a informe real guardado,3D o producción. Detalle y recursos en Hito73.


Cierre de alcance045 ·28-10-2026 18:28 America/Lima: revisión independiente móvil confirma foco, Tab, contorno3px y ancho376/391 en fixtureDOM; revisión estática sin hallazgos. Producto/prueba y manifiesto del bundle cotejados por SHA. Servidor QA propio detenido/exited0, no eliminado. No nueva ronda ni extensión aWebGL, informe guardado, escritorio independiente, typecheck completo o producción. Reduced-motion conserva cobertura unitaria. Recibos privados bajo dom-182152/coordinacion; Hito73 separa evidencia propia e independiente.
