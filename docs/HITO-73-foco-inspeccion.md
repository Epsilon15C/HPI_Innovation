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

Artefactos privados: .local/exportaciones/2026-10-28/foco-inspeccion/{red.txt,red-helper.ts,green.txt,receipt.json}. El recibo conserva hashes y límites de la prueba unitaria. La aceptación DOM posterior se detalla debajo.

## Aceptación DOM ejecutada, sin WebGL

Coordinación concedió el slot exclusivo de build/navegador y aceptó el adaptador de escena sólo en QA para activar el fallback2D existente. Se montó AssemblyViewerCore real, con sus botones, refs, manejadores, helper y estilos de producto. Datos Evaluation sintéticos, sin fotos ni registros guardados. El esquema original Camisa se montó como un archivo ro; no se copió material privado a Git o al bundle.

frontend/vite.focus-qa.config.ts sustituye únicamente ./AssemblyScene por qa/AssemblyScene.focus-qa.tsx. El adaptador llama onError del Core en un efecto y su ruta normal muestra DimensionDiagram. La banda QA identifica esa sustitución: el mensaje de fallback no acredita un fallo gráfico del producto. qa-graph.json registra el alias y módulos; verificación adicional confirma Core/helper/CSS reales, adaptador presente y cero módulos Three/Fiber/three-stdlib. No se inició Canvas/WebGL.

Build Vite del fixture terminado en11,32s con1CPU/512MiB/heap384, sin red ni instalaciones. Dependencias cotejadas por SHA; preflight documenta RAM libre>=3GiB y reserva1GiB. No fue build de las tres aplicaciones ni typecheck completo. Servidor rootless hpi-inspection-focus-qa/8c6b58a8885b, usuario101:101,1CPU/96MiB, montajesro,127.0.0.1:5187; ruta API405 comprobada. Lectura puntual2,156MiB en reposo, no prueba de capacidad. Runner reproducible en harness/inspection-focus-qa/README.md.

Navegador real en fixture,391×844: Enter en Evidencia dejó activeElement en SECTION.assembly-evidence; Tab pasó a Volver al modelo. Enter en retorno dejó activeElement en DIV.assembly-stage; Tab pasó a Reintentar del fallback. Ambos destinos tabindex-1 y :focus-visible con contorno rgb(242,171,38) solid3px, observado en pantalla. ScrollWidth376<391, cero Canvas. Las posiciones top del recibo se tomaron durante el desplazamiento suave; no son medición de su duración ni posición final.

Escritorio1280×900: botones móviles ocultos; Tab desde Vista3D entró en Reintentar sin parada en la región; desde el último rótulo del esquema pasó a BODY, sin parada en evidencia. Destinos sin foco visible espontáneo; scrollWidth1280 y cero Canvas. Consola de la pestaña sin errores en la consulta. Viewport restaurado y slot de navegador liberado. CUA sólo ofrecía visibility/viewport; reduced-motion conserva cobertura unitaria, sin cambiar preferencias del sistema.

Evidencia: .local/exportaciones/2026-10-28/foco-inspeccion/dom-182152, preflight/build/serve, grafo, bundle y dom-receipt.json con hashes de fuentes/artefactos y lecturas DOM. Capturas móvil/modelo/escritorio observadas en CUA; el intento de guardar mobile-model.png fue bloqueado EPERM. No se usó una ruta alternativa; no inventar PNG persistidos. El recibo DOM sí quedó guardado por el canal de archivos autorizado.

Resultado individual: contrato de foco/Tab/contorno cumplido en fixture DOM con UI real. No es aceptación3D integrada, informe guardado, persistencia, semántica mecánica o producción. Producto sigue en77cfdc2 sin nuevos cambios; R181 intacto. La revisión independiente y la parada posterior quedan confirmadas en el cierre siguiente.


## Cierre independiente y parada · 28-10-2026 18:28 America/Lima

Se leyeron completos los recibos hpi045-static-review.json y hpi045-independent-dom.json de coordinación y se conservaron copias idénticas dentro del proyecto, bajo dom-182152/coordinacion. Revisión estática sin hallazgos: foco antes del scroll/preventScroll, destinos sólo embedded con tabindex-1, región identificada, reduced-motion vigente al activar y ausencia de nuevos controles/temporizadores/acciones de negocio. Sus cuatro hashes de producto/prueba coinciden con los archivos actuales. El hash de SDD corresponde exactamente al commit a7ea81b; el añadido posterior en8d26674 sólo registra la aceptación individual. Ese delta quedó explicitado, sin presentarlo como discrepancia de producto.

Revisión móvil independiente391×844: EnterEvidencia→SECTION/Evidencia del punto/tabindex-1; Tab→Volver; EnterVolver→DIV/region/Escena del conjunto3D/tabindex-1; Tab→Reintentar. Ambos destinos con contorno dorado3px; ancho376<391. Captura observada en memoria por coordinación, no guardada ni reintentada. Escritorio detallado y siete pruebas siguen como evidencia del implementador; no se atribuyen a una repetición independiente. Reduced-motion sólo unidad. Sin WebGL, informe guardado, DB o producción.

Cotejadas además14fuentes del fixture/bundle y13archivos compilados contra el recibo DOM; todos conservan sus SHA. closure-review.json registra comparación, procedencia y límites. Se identificó hpi-inspection-focus-qa por ID8c6b58a8885ba4d67e44bbb01142d2ae8019ec2f3bde8af10fa5336a6fda188b, label inspection-focus, usuario101:101 y límite100663296bytes. Sólo ese contenedor fue detenido: exited/código0/runningfalse a18:28Perú, no eliminado. stop-receipt.json conserva la comprobación. El enlace5187 ya no está activo.

R182 cerrado localmente: implementación, unidad, bundle QA aislado, aceptación DOM individual y móvil independiente completas en su alcance. Sin nueva feature, prueba, build, navegador, publicación o nube en el cierre. Artefactos y contenedor detenido conservados; no quedan acciones pendientes de este incremento. AGENTS y el seguimiento previo de otros frentes permanecen fuera del checkpoint documental.
