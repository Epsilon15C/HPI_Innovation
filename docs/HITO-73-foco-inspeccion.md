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

Precisión de coordinación: la aceptación pendiente puede ser una fixture DOM acotada, rotulada como tal; no requiere informe real guardado ni QA3D integrada. No ampliar el trabajo para forzar ese alcance anterior de la especificación.

Plan: entrada QA mínima que monte AssemblyViewerCore real con un Evaluation sintético pequeño, sin datos privados. Mantener JSX, botones, refs, handlers, helper y assembly-viewer.css de producto; no copiar su comportamiento en una maqueta. En la compilación QA, sustituir únicamente el módulo AssemblyScene por un adaptador sin Canvas, Three o WebGL, explícitamente rotulado como escena omitida. No simular un fallo del producto, modificarlo para QA ni atribuir representación3D a ese adaptador. Se puede pulsar Vista2D del Core real para comprobar su recorrido nativo si el fixture aporta recursos suficientes; no es requisito de aceptación del foco.

Necesita sólo un bundle Vite QA de la entrada aislada y dependencias existentes, sin build de las tres aplicaciones ni typecheck completo. El alias excluye la escena Three de ese grafo. Proponer límite1CPU/512MiB; consumo aún no medido, sin instalar ni ampliar automáticamente si falla. Servir después sólo en bucle local con Nginx existente/rootless,96–160MiB. No reutilizar bundle anterior como si contuviera R182. Build/servidor/navegador esperan slot explícito.

Recorrido previsto móvil391×844: activar Evidencia con teclado, comprobar document.activeElement en la sección y Tab en Volver al modelo; activar retorno y comprobar foco de escena/contorno; Tab sigue desde su posición en DOM. Comprobar nombres accesibles y tabIndex-1; escritorio no añade paradas de Tab o contorno espontáneo. Reduced-motion sigue en la prueba unitaria si CUA no admite emulación; no cambiar el sistema operativo. Consultar sólo DOM visible, no internals React ni almacenamiento. Guardar capturas/recibo y someter diff/evidencia a revisión independiente.

Pendientes: slot de build/navegador, bundle aislado y aceptación DOM/visual de fixture. Si algún tramo no se puede aislar legítimamente, declararlo pendiente. No presentar el fixture como informe guardado, aceptación WebGL, compilación completa, producción o persistencia. Sin publicación, credenciales, nube, modelos o nuevas funcionalidades.
