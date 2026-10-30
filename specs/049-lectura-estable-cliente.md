# R188 · Lectura estable al navegar el informe del cliente

Pedido vigente: revisión local UX/UI y movimiento con las skills instaladas, con un lote pequeño y conservando funciones. Fecha: 29-10-2026, America/Lima.

## Evidencia y alcance

La revisión estática sobre HEAD 1510024190571c5265dc148b2389210050dace68 más el árbol local encuentra dos comportamientos conectados a la navegación. ClientPortal.tsx:34 ejecuta useTabMotion; el hook mide offsetLeft/offsetWidth y observa el contenedor con ResizeObserver. client-portal.css:141–149 reemplaza el subrayado nativo por un indicador con ancho animado durante 300 ms. ClientPortal.tsx:35 ejecuta useElementMotion sobre cada página; useReportMotion.ts:13–19 atenúa y desplaza toda la hoja durante 300 ms, también al cambiar mediante teclado en PageNavigator.

Son evidencia de código y un coste evitable, no una medición de frames perdidos. El montaje 3D es movimiento explicativo y no forma parte de este ajuste. R181/R182, compartir, autenticación, clasificación, informes, API y datos no se modifican.

## Contrato observable

- R188.1: Inspección, Resumen, Fotos e Informe conservan sus acciones y aria-pressed. La pestaña activa conserva su subrayado HPI y foco visible. El subrayado pertenece al botón seleccionado y se adapta a su ancho sin medir el DOM, variables heredadas ni transición de ancho/posición. Selección inmediata por ratón, touch y teclado.
- R188.2: al cambiar de página con flechas o selector, la nueva hoja se muestra con opacidad completa y sin desplazamiento de entrada. El contador, contenido, fotos, PDF y selección no cambian. No aplicar esta regla a cámara/despiece/replay ni a apertura de un diálogo.
- R188.3: movimiento reducido conserva el mismo resultado estable. Redimensionar la pantalla o cambiar un contador no deja el indicador en otra pestaña. No instalar dependencias, crear componentes de navegación alternativos o cambiar el patrón de botones por roles ARIA incompletos.

## Secuencia de implementación y aceptación

1. Obtener slot coordinado para prueba focal; no tests/build/browser durante la fase de inspección.
2. Rojo con el producto actual y fixture DOM nuevo sobre el endpoint QA local5188 existente, sólo tras slot. Datos completamente sintéticos, fetch en memoria y visor completo sustituido por aviso explícito. Comprobar animación de la hoja al avanzar y subrayado propio de cada botón seleccionado. No leer proyecciones privadas ni afirmar aceptación de WebGL, PDF o PostgreSQL.
3. Sólo tras evidencia roja: retirar useTabMotion/ref y useElementMotion/ref de la hoja en ClientPortal; retirar reglas del indicador medido y su transición del CSS. Conservar el borde activo existente. No cambiar el hook compartido usado por las fotos del visor.
4. Verde focal: cuatro vistas, selector/flechas de página, teclado/foco, ancho 1280 y 391, subrayado alineado y ausencia de animación sobre la hoja. Revisar reduced-motion si la herramienta permite emularlo; si no, distinguir revisión estática de emulación.
5. Typecheck frontend con heap máximo 512 MiB; revisión independiente del diff material. No ejecutar suites backend ni WebGL/modelos para afirmar este contrato DOM. Sin publicación.

## Estado

Especificación previa preparada. Producto sin cambios R188; rojo/verde, typecheck y QA visual pendientes del slot. El informe original, sus archivos y la base no se escriben. No presentar este lote como rediseño completo o prueba 3D integrada.
## Preparación congelada · instrucción posterior de coordinación

El turno de ejecución será después de City y Cotizaciones. No se ha concedido todavía. Los cuatro archivos QA son nuevos: frontend/reading-qa.html, frontend/vite.reading-qa.config.ts y frontend/qa/{client-reading,ReadingSceneOmitted}.tsx. No se modificó el harness anterior ni su puerto. El config fija localhost5188/strictPort; no arrancar si pertenece a otro proceso ni detenerlo para sustituirlo.

La prueba focal preparada comprueba las cuatro vistas y su subrayado visible, avance de hoja real y selector sin vuelo/atenuación, límite de primera página, foco programático y desborde. Intercepta Element.animate sólo durante las dos comprobaciones de hoja y restaura la función en finally. No se ejecuta automáticamente al abrir. Activación programática DOM no equivale a teclado/touch nativos: Tab/Enter/Space y contorno se revisarán aparte, sólo con navegador y slot. No abrir detalle de foto ni activar filtros/workers; no modelo/diagnóstico.

El parche en .local/exportaciones/2026-10-29/lectura-estable-ui/candidate.patch está preparado pero NO aplicado. Copias before/candidate y prepared-manifest.json congelan el diff y sus fuentes. Comprobar hashes antes de aplicar; si otro chat cambia una fuente, detener la aplicación y revisar sus hunks. Producto se aplica sólo tras rojo observable. El límite de512MiB incluye PowerShell/supervisor según la guardia aceptada; no es permiso para512MiB extra por proceso. Falta concretar la invocación del supervisor al conceder slot. No ejecutar ahora ningún test, build, servidor o navegador.

## Aceptación individual · 2026-10-29 19:06 America/Lima

Parche local aplicado tras rojo real6fallos; repetición con aserción de borde corregida conserva6rojos contra baseline. Verde9/9desktop1280x900 y9/9móvil391x844, datos sintéticos y viewer excluido. Enter/Tab/Espacio/foco visible y selectorDown comprobados. Compilación DOM44módulos sin Three/Core. Typecheck completo detenido por memoria/salida134; no aprobado, sin ampliar recursos. Guardias/errores/recibos y diff congelados en lectura-estable-ui. Servidores propios cerrados, Jobs vacíos y afinidades restauradas según recibos; navegador liberado/viewport restaurado. Capturas sólo observadas; reduced-motion estático. Pendiente revisión independiente y resolución del typecheck con un cambio material de alcance o recursos autorizado; ninguna publicación.


## Cierre independiente · 2026-10-29 19:12 America/Lima

Aceptación independiente acotada sin hallazgos materiales;60hashes/20copias/10Jobs cotejados. Recibo exacto privado r188-final-evidence-review.json, SHA256 3930625f5413008fe469fcf91ed076f37e834b3a875d02e1204f677bb6736c79. Dos fuentes congeladas intactas; normalización CRLF/LF de CSS registrada. Lote UIlocal cerrado; typecheck completo BLOQUEADO por memoria/salida134, sin nueva ejecución ni aumento de presupuesto. Hito74 reúne el alcance y límites; no afirmar WebGL/PDF/persistencia/publicación. Commit local aislado sólo del frente; demás WIP conservado.
