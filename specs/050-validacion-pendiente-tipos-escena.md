# R189 · Validación acotada de escena real y tipos

Estado final: QA WebGL del fixture sintético comprobada por coordinación; typecheck completo bloqueado por memoria. Base82ef6a43353eb3b07b0906a4472dcd96ee54cadf/codex/cicd-ec2-cierre, con WIP previo conservado. R188 y su navegación aceptada permanecen cerrados.

## Contrato y aislamiento

- Usar AssemblyScene real, geometrías existentes y cuatro piezas/dos puntos sintéticos. No alias de escena, mocks del renderer, informes privados, API, clasificación, autenticación o persistencia.
- Inicio manual: montar la página no crea Canvas hasta pulsar Iniciar. Puntos y semáforos son datos manuales de fixture; no diagnóstico ni etiquetas generadas. Selección actualiza sólo el panel de referencia sintética en memoria.
- Preservar el montaje explicativo1800ms y la política de cámara existentes. No cambiar tiempos por reglas de menús ni reabrir R188 sin defecto nuevo comprobado.
- WebGL habitual del navegador integrado está autorizado. Prohibido forzar drivers/flags/renderizador o usar modelos/entrenamiento. Guardias1CPU/512MiB agregados para procesos propios, Job352+reserva160, margenhost1GiB y180s por comando. La memoriaGPU/RAM del navegador compartido no queda medida por ese Job.
- Servidor sólo loopback127.0.0.1:5188, sin API/conexiones externas, identidad/PID y parada cooperativa propios. No cambiar puertos, abrir interfaces públicas ni tocar procesos ajenos. Datos/recibos/bundles bajo .local/exportaciones, fuera de Git/Docker.

## Evidencia CPU

TypeScript5.8.3/Node24.14.0 existentes. Misma configuración completa frontend/tsconfig.json; no omisiones, troceo o declaraciones sustituidas.

| Ejecución | Resultado | RSS agregado muestreado | Pico privado Job | Tiempo |
| --- | --- | --- | --- | --- |
| Fulltypes192old/4semi |134: V8 agotó heap antiguo≈191MiB |383,51MiB |258,02MiB |15,547s |
| Fulltypes248old/2semi, final |134: V8 agotó heap≈245,7MiB |443,59MiB |308,44MiB |7,828s |
| Build del fixture real,56módulos |0 |268,32MiB |137,15MiB |1,375s |

El heap interno se agotó sin terminación de la guardia en el intento final. No hay comprobación completa de tipos ni conclusión sobre errores TypeScript. No más ajustes/reintentos. Build usa reexportaciones acotadas de implementaciones instaladas deDrei/three-stdlib; no escenas falsas ni dependencias nuevas.

## Evidencia visual de coordinación

Coordinador en IAB existente, recibo browser-observed.json del30-10-2026 11:02Perú. Capturas observadas inline sinPNGpersistido; este hilo leyó el recibo y cotejó fuentes/artefactos, sin repetir navegador.

- Escritorio1280x900: cilindro3D visible, Camisa seleccionable; replay→separación100→front/side rápido llega a despiece/vista final. Punto1 actualizaqa-point-1 y referenciaA; Home0/iso devuelve conjunto. Canvas1068x440, backing1335x550.
- Móvil emulado391x844: document376px, canvas344x440. Punto2 selecciona vástago/referenciaB. Doble replay e interiorfalse funcionan sincrash/alertas. No equivale a touchfísico.
- Consola:0errores y un warning THREE.Clock deprecated. No cambio de dependencia autorizado. El texto fallback dentro del Canvas aparece en AX aunque se observó WebGLreal; no se cuenta como fallo de render.
- Tab cerrada, viewport restaurado, servidor detenido por marcador propio. Guardia visual salió0, Jobcerrado/vacío y afinidad restaurada;96,375s. Recibos exactos copiados a visual-independent/.

## Límites y cierre

No se midieron FPS/latencia/memoriaGPU ni se validaron informes reales, autenticación, persistencia, PDF, intercambio de documento/versión en ClientPortal completo, reduced-motion emulado, touchfísico o zoom200%. No publicación ni aprobación general de release/tipos. Conserva aceptación acotada de WebGL sintético y bloqueo de tipos por memoria.

Fuentes y bundle coinciden porSHA con el snapshot de build. Lo observado corresponde al árbol de trabajo con WIP anterior; el commit de R189 sólo registra documentación y fixture, sin llevarse los cambios previos de producto. Hito75 y recibo privado closure-visual-result.json conservan los límites. Sin nuevas pruebas/builds/server/features durante este cierre.
## Último diagnóstico dentro del presupuesto · 2026-10-30 11:12 America/Lima

Por instrucción posterior explícita se permitió una sola redistribución interna280old/1semi, manteniendo512MiBagregados/Job352/1CPU y el programa completo sin exclusiones. Salida134; V8 informó mark-compacts ineficaces cerca del límite de heap (últimoGC≈276,7MiB). RSSagregado muestreado487.52MiB; pico privadoJob350.93MiB frente352; 11.344s. El pico deJob deja sólo≈1.07MiB: no se infiere que otro heap mayor quepa. Guardstatuscompleted describe el cierre del proceso, no éxito del compilador.

Typecheck completo NO terminado dentro de este presupuesto. No hay aprobación de tipos ni diagnóstico de erroresTS; no más aumentos/recetas/intentos. Receipts exactos y resultado en .local/exportaciones/2026-10-30/cierre-ux-pendiente/full-types-280-1/. Jobcerrado/vacío, afinidadrestaurada y proceso propio ausente. Slotliberado. Evidencia248/2 intacta y commitprevio sinamendar. Ningún cambio de producto, buildfixture, servidor/browser/API/features; la aceptación WebGL sintética conserva su alcance.