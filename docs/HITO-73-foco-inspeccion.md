# Hito 73 · Navegación con foco entre modelo y evidencia

R182 · 28-10-2026, America/Lima. Cambio de producto local, separado de la aceptación de raíz estable R181 y de la release pública.

## Cambio

Evidencia y Volver al modelo ya desplazaban la pantalla del visor integrado. Ahora su mismo manejador transfiere el foco al bloque de destino antes de desplazarlo. Los destinos usan tabIndex -1, por lo que no agregan paradas al recorrido normal de Tab. La escena tiene rol de región y conserva su nombre accesible. El contorno de foco visible usa dorado HPI sobre el fondo claro existente.

La preferencia de movimiento reducido se consulta al pulsar: auto si está activada, smooth en otro caso. focus usa preventScroll para evitar un salto adicional. Un destino desmontado no produce un error. El cambio no muta selección, cámara, fotos o contenido del informe.

Fuentes: [SDD045](../specs/045-foco-inspeccion.md), AssemblyViewerCore.tsx, inspectionFocus.ts y assembly-viewer.css. El resto de controles y la escena 3D no se modificaron.

## Evidencia ejecutada

- Rojo: helper extraído con el comportamiento previo de sólo scroll; dos fallos esperados por falta de focus, cinco casos verdes. El módulo estaba presente y se ejecutó: no fue un fallo de infraestructura ni de importación.
- Verde tras corregir: siete casos aprobados, cero fallos. Tres cubren foco/scroll, movimiento reducido y destino ausente; cuatro conservan contratos existentes de reproducción, identidad de sesión y separación R178/R181.
- Runner reproducible harness/test-inspection-focus.mjs: transpila los cuatro módulos fijados con TypeScript ya instalado y ejecuta node:test. Esta prueba con dobles registra llamadas y orden; no es una prueba DOM, validación de Tab, typecheck completo o compilación de las entradas web.
- Dos ejecuciones efímeras Docker sin red/GPU/puertos, límite1CPU/256MiB y heap192MiB. Misma imagen local hpi-motion-audit:r178, SHA5cc2aed0c6ee07ca1d060d15a447f92aa8531b5cd22ea6f1396703b5d6b556cb. Sin instalaciones, base de datos o servicios persistentes. Contenedor de contrato retirado por --rm.

Artefactos privados: .local/exportaciones/2026-10-28/foco-inspeccion/{red.txt,red-helper.ts,green.txt,receipt.json}. El recibo conserva hashes y límites. No hay QA visual aprobada en este hito todavía.

## Siguiente slot: aceptación DOM sin WebGL

Reutilizar frontend/qa/assembly-session.tsx, sus proyecciones guardadas y los estilos reales, en un bundle de QA separado. Importar AssemblyViewerCore real, el helper real y assembly-viewer.css sin sustituir botones, refs, manejadores o navegación de foco.

Para no iniciar WebGL, el único reemplazo de compilación propuesto es AssemblyScene por un adaptador de QA que invoque onError en un efecto. Esto lleva al Core real por su ruta existente de fallback2D, con DimensionDiagram real; no construir una maqueta de la UI o de su foco. Rotular claramente que el render3D no se prueba. No modificar el código de producto para añadir un modo QA. Este adaptador y la ruta se prepararán sólo tras aceptar este alcance de recursos; no existe un bundle nuevo iniciado en este pase.

Necesita un build QA posterior con Vite/React/TypeScript existentes. El escenario puede excluir Three de su grafo mediante ese alias, pero su consumo aún no está medido: proponer límite1CPU/512MiB, sin instalar ni ampliar automáticamente si falla. Servir después en bucle local con Nginx existente/rootless,96–160MiB y montajes de sólo lectura. No reutilizar el bundle anterior como si contuviera R182 ni afirmar que se probó el3D.

Recorrido previsto móvil391×844: activar Evidencia con teclado, comprobar document.activeElement en la sección y Tab en Volver al modelo; activar retorno y comprobar foco de escena/contorno; Tab continúa dentro del fallback. Cambiar de pieza/foto y repetir para contrastar conservación. Comparar reduced-motion normal/reducido sólo por mecanismo de emulación permitido, sin cambiar el sistema operativo. Escritorio: comprobar ausencia de nuevas paradas de Tab/contorno espontáneo. Consultar sólo DOM visible, no internals React ni almacenamiento. Guardar capturas/recibo en la misma familia de exportaciones y someter el diff/recibos a revisión independiente.

Pendientes: slot explícito de build/navegador, compilación pertinente y aceptación visual/DOM real. No presentar el uso de fallback como aceptación WebGL, ejecución en producción o persistencia de informes. Sin publicación, credenciales, nube, modelos o nuevas funcionalidades.
