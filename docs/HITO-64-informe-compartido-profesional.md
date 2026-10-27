# Presentación del informe compartido para clientes

R170 · 26-10-2026 · America/Lima. [SDD035 previo al código](../specs/035-informe-cliente-presentacion.md). Aplica la crítica de composición al portal existente; no cambia el documento oficial ni el flujo de trabajadores.

## Resultado

La pieza evaluada es el título principal; OT, código y revisión acompañan la identidad en una línea breve. La cabecera usa datos en una retícula sin tarjetas repetidas y una fotografía real: llegada cuando existe, primera foto del informe cuando no. Sin imágenes, conserva sólo información disponible. No genera fotografías o diagnósticos.

Cada componente muestra fotografía principal, hasta tres miniaturas y sus observaciones/recomendaciones literales al costado en escritorio y debajo en móvil. Todas las fotos siguen accesibles en la galería. Cuerpo de lectura15px/interlineado1,7, títulos jerarquizados, márgenes consistentes y divisores finos; marca HPI y contenido original conservados. Resumen, Fotografías e Informe completo permanecen; navegación de pestañas discreta y fija al desplazarse.

Ver fotos de esta pieza filtra por ID de componente, nunca por nombre; instancias homónimas permanecen separadas. Todas recupera el conjunto, incluida llegada. La galería devuelve foco a su título y permite filtrar mediante selector. Fotos completas con orientación conservada, ampliación, comparación y zoom previos. Textos largos sin truncamiento; conclusiones vacías omitidas.

El visor se mantiene bajo demanda y recibe una presentación exclusiva del cliente: luz/material ajustados, franjas combinadas de menor repetición, barra de herramientas agrupada y cierre visible al desplazar el diálogo. Sin cambios de geometría, posición de puntos, recetas, colores almacenados ni clasificación. El trabajador conserva la presentación anterior. Movimiento limitado a transiciones de150ms y desactivado al solicitar movimiento reducido.

## Desarrollo y comprobación

Skills revisadas: hpi-sdd/tdd/docker/ux/branding y adaptaciones locales de Segundo Cerebro elaya-landing-page-design, elaya-design-to-motion e higgsfield-websites. Se aplican composición, legibilidad y movimiento funcional, conservando HPI. Sin proveedor de imágenes, CLI externo, dependencias nuevas ni temas del portafolio personal.

Rojo: prueba de proyección nueva falló al faltar el módulo; además se reprodujo el defecto en la web anterior: Ver fotos(4) de Camisa abría las12 fotografías de todas las piezas. Verde: tres casos nuevos de selección por instancia, portada sin llegada/sin fotos, claves repetidas e inmutabilidad. Suite completa **367/367** sobre PostgreSQL efímero nuevo/tmpfs, retirado después; imagen API existente con pruebas/shared actuales montados sólo lectura. Código backend sin cambios. Las tres entradas web compilan; auditor de carga pasa siete controles trabajador/cinco cliente, sin herramientas pesadas anticipadas.

QA sobre entrega real existente de OT2323 / INF-000010 V10, sin nueva entrega ni edición. Navegador: resumen, Camisa4/Todas12, ampliación original/detalle, Escape/foco, páginas1/6 de8, descarga PDF, giro real3D y punto de Camisa amarillo+rojo. Retorno al panel conserva búsqueda2323. Emulación391×844 y320×812 sin desbordamiento horizontal; foto/texto se apilan y visor391 conserva separación0 y acceso2D. Es emulación, no un teléfono físico. Capturas privadas de escritorio, móvil y evidencia de pieza.

El PDF descargado antes/después es idéntico:3.227.545bytes, SHA256`cddf1afcd6ef3a1a2724033f52c2dbf97b553a1b89d907414fd19ef7aa2decb3`. No se regeneran Word/PDF por este cambio web. No se repite la prueba de edición manual de Word; su compositor y plantilla no cambian.

La primera revisión3D mostró iluminación demasiado oscura; se corrigió y se volvió a inspeccionar antes del cierre. El cierre permanece visible al desplazar el diálogo (Y34px comprobado). Cero errores de consola observados y tres avisos del mismo tipo THREE.Clock obsoleto. Registro visual y activación final en evidencia privada. No se atribuye reconstrucción geométrica ni precisión de diagnóstico al modelo básico.

## Conservación y recuperación

Huellas de53 tablas/diez secuencias:52 tablas/todas las secuencias exactas; sólo client_portal_sessions3→4 por abrir el enlace existente. Las tres sesiones previas se cotejaron exactas. Informes/versiones/fotos/puntos/colores/recetas/corpus/clasificaciones/archivos y entregas intactos. Se conserva la sesión normal del cliente para mostrar el resultado, dentro de la vigencia del acceso existente; sin crear nuevo enlace ni ampliar permisos.

Imagen web previa etiquetada `hpi-informes-local-web:r169-before-client` antes de compilar; sólo web se reemplaza por8138fcd5ccde. API/workerabed3a2a88b8/vectorizadorc0e79152f7ec/base permanecen. Logs desde activación final01:29:15UTC sin marcadores de error; huellas de la base siguen estables tras QA. No hay migración ni necesidad de restaurar datos para revertir estilos. El respaldo íntegro restaurado R169 sigue como referencia; no se presenta como un respaldo nuevo de este frente.

Auditor inicial: trabajador441.840bytes/gzip134.853, cliente276.860/gzip87.698. El cliente aumenta respecto de R169 por composición y selección, sin nuevas dependencias; no se promete mejora de latencia. Persisten avisos del tamaño de Three y obsolescencia THREE.Clock. Evidencias `.local/validation/r170-*` excluidas de Git/capas, sin tokens en documentación.

Siguiente frente conserva la prioridad de recolectar/cotejar informes y fotografías antes de más algoritmos. Sin cambios AWS, modelos externos, envíos a clientes ni fusión del PR a main.
