# Carga bajo demanda de herramientas

R167 · 25-10-2026 · America/Lima. Incremento del objetivo vigente: producto ligero, UX sencilla, informes y análisis/3D útiles. R166 anterior fue progreso publicado y validado. Esta especificación no reduce el objetivo completo a rendimiento de carga.

## Cambio observable

El trabajador no debe descargar ni evaluar el editor de realce o el generador Word al abrir el resumen o leer un informe. El visor 3D conserva su carga bajo demanda. PDF ya importa pdf-lib de forma dinámica; comprobar el grafo real antes de atribuir ahorro adicional. Mantener todas las herramientas disponibles y el formato actual de documentos.

Medir primero la compilación de las entradas trabajador/cliente: cierre transitivo de imports estáticos desde cada entrada, bytes y gzip por chunk. Vectores, corpus, fotos y datos no forman parte de la medición. La prueba debe fallar si PhotoInspection, reportWord/PizZip o Three entran en la carga inicial del trabajador; el cliente debe mantener Three bajo demanda y no incorporar el editor de realce o generadores del trabajador. No elevar el umbral de advertencias para simular una mejora.

## Interacción y conservación

Baseline compilado, medido sobre los archivos finales emitidos: trabajador 766.551 bytes JS iniciales/231.289 gzip; cliente 272.933/86.486. La primera instrumentación medía antes de la inserción final de precargas de Vite; se sustituyó por lectura de disco y se repitió también el baseline del commit 2feee08 con el mismo auditor. El rojo confirma Word y PhotoInspection anticipados. El grafo también sitúa Formulario y Administración en el paquete inicial; diferir esas vistas y el lector completo, manteniendo la navegación y el estado del informe en App. Reutilizar la misma carga recuperable para el visor 3D del trabajador y del cliente. Esto cambia cuándo se carga el código, no sus permisos ni datos. Cerrar el lector durante la importación de Word debe impedir que esa espera inicie después una generación/archivo no deseados.

Al solicitar el detalle fotográfico, mostrar un estado breve y una acción Cerrar mientras carga. Escape y foco pertenecen al diálogo superior. Cerrar durante la carga no debe reabrirlo cuando termine. Un fallo de carga debe ofrecer cerrar o reintentar conservando el informe; no recargar toda la app ni perder ediciones. Si se usan imports diferidos al generar documentos, mantener progreso, captura de error y descarga/archivo ya existentes. No generar archivos o solicitudes a modelos al precargar una herramienta.

Conservar los props de fotografía, región, filtros, orientación, onRemember y punto/instancia. Los módulos externos no se precargan por pasar el mouse. No cambiar el motor de realce, el compositor, cotas, semáforos, persistencia ni permisos del portal. Cliente conserva sólo consulta. Las capturas/pruebas en informes reales no autorizan una nueva entrega ni enviar enlaces a nadie.

## Reproducción y aceptación

Instrumentar la compilación en un objetivo Docker aislado, sin base/secretos/volúmenes de trabajo. Su informe del grafo vive en evidencia privada o en stdout del runner, nunca dentro de dist servido al usuario. Mantener compilación normal de las tres entradas y no publicar mapas de fuentes. Registrar baseline, rojo de dependencia anticipada y verde con las mismas condiciones; bytes/gzip no equivalen a latencia de usuario medida.

Validar mediante navegador apertura/cierre/reapertura de realce y 3D sobre un informe real, original/detalle y recetas conservados. Verificar Word/PDF si cambia su punto de carga y conservar evidencia de edición/estructura/formato según el cambio. Comparar datos antes/después y restaurar respaldo final cuando existan archivos nuevos. Documentar por separado grafo compilado, interacción, formato y limitaciones de captura; no convertir compilación o salud en prueba visual.

La medición puede justificar diferir otras vistas grandes en este frente; actualizar este contrato antes de modificar su interacción y probar los recorridos afectados. Siguen pendientes evaluación/calibración independientes, APIs reales, guardas de generación, cobertura documental y demás frentes del objetivo.

## Transporte estático y pruebas de carga

Nginx activo incluye http_gzip_static_module. Preparar gzip de JS/CSS/SVG compilados durante el build y servirlo sólo en las ubicaciones estáticas existentes, conservando autenticación del trabajador, cabeceras, rutas de cliente y 404 de mapas. No comprimir API ni generar gzip de documentos privados. Sin Accept-Encoding:gzip debe seguir sirviéndose el archivo original. Verificar Content-Encoding/Vary/tamaño y que descomprimir produce bytes idénticos; sólo después atribuir reducción de transferencia. [Módulo oficial](https://nginx.org/en/docs/http/ngx_http_gzip_static_module.html).

Una fixture React sintética aislada permitirá provocar espera, cancelación, fallo y reintento del cargador sin modificar un informe real. Compilarla sólo en la herramienta Docker de pruebas, con puerto efímero en loopback, sin credenciales/BD/datos privados. Cerrar durante la espera, completar después y verificar que no reaparece; provocar fallo/reintentar y comprobar conservación del texto del padre y del foco. No distribuir fixture/grafos en dist productivo. La comprobación de mecanismos sintéticos se registra aparte del recorrido de informes reales y del acceso de red. [React lazy](https://react.dev/reference/react/lazy) entrega los rechazos al límite de error; reintentar crea otra instancia lazy, sin prometer que el navegador pueda recuperar un recurso que sigue ausente.

Resultado R167: cierre inicial trabajador 441.840 bytes/134.855 gzip; cliente 273.952/86.884. Verificados grafo, transporte HTTP, fixture de cancelación/error/reintento y lector real OT2323 con Word/PDF de ocho páginas. El cliente añade código de recuperación; no se atribuye reducción de JS fuente a su entrada. Captura WebGL no disponible; enlace cliente previo sin acceso vigente, sin ampliar permisos para la prueba. [Evidencia y límites](../docs/HITO-61-carga-bajo-demanda.md). Continúa el objetivo completo.
