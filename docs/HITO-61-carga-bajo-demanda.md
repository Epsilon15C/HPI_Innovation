# Herramientas bajo demanda y transporte comprimido

R167 · 25-10-2026 · America/Lima. Rama `codex/flujo-informes-local`. Incremento de ligereza del objetivo vigente; APIs reales, calibración técnica, guardas de generación y demás frentes siguen pendientes.

## Comportamiento

El resumen del trabajador carga menos código. Formulario, Administración y lector completo se descargan al abrirlos; el detalle fotográfico y Word esperan su acción. El visor 3D conserva su carga bajo demanda. Una espera permite cerrar, un fallo ofrece Reintentar, y completar una carga después de cerrar no vuelve a abrir el diálogo. La carga recuperada se conserva para aperturas posteriores. No se cambió el motor de documentos, fotografías, clasificación ni permisos.

Word comprueba si el lector se cerró durante su importación antes de empezar la generación y antes de archivar el resultado. Nginx sirve gzip preparado en el build de JS/CSS/SVG desde las ubicaciones estáticas existentes. Los archivos originales siguen disponibles sin gzip; autenticación del trabajador, cabeceras, mapas denegados y API sin compresión permanecen comprobados. No se comprimen documentos privados. [Contrato SDD](../specs/032-carga-bajo-demanda.md).

## Medición reproducible

El auditor Docker recorre imports estáticos de cada entrada y mide los archivos emitidos en disco, con SHA-256 y gzip al mismo nivel. Se repitió el baseline de `2feee08` con ese mismo auditor: la instrumentación inicial anterior al posprocesado de Vite subestimaba los bytes. El rojo final detecta Formulario/Administración/lector/Word/editor fotográfico anticipados. El grafo final cumple siete controles del trabajador y cinco del cliente. Three y pdf-lib permanecen diferidos.

| Entrada | JS inicial anterior | JS inicial actual | Gzip anterior, mismo nivel | Gzip actual |
|---|---:|---:|---:|---:|
| Trabajador | 766.551 | 441.840 | 231.289 | 134.855 |
| Cliente | 272.933 | 273.952 | 86.486 | 86.884 |

Son bytes de JavaScript, no tiempo de respuesta. El trabajador reduce el cierre inicial un 42,4%; el cliente añade aproximadamente 1 KB para recuperar errores. HTTP real pasa de 766.551 bytes sin compresión a 134.855 con gzip en trabajador, y de 272.933 a 86.884 en cliente. La reducción de cuerpo transferido es 82,4% y 68,2% respectivamente; no se midió latencia total, consumo de CPU ni ahorro de tokens. Descomprimir produce exactamente los bytes compilados. Los chunks 3D también se sirven comprimidos, sin eliminar el motor.

Reproducir el grafo:

```powershell
./harness/test-web-loading.ps1
```

El objetivo `web-audit` no tiene red, BD, secretos ni volúmenes privados al ejecutar. La fixture `web-loading-fixture` compila sólo datos sintéticos y usa puerto efímero en loopback; se retira después de probarla. Ni fixture ni informes de auditoría forman parte del dist de producción. Las tres entradas normales compilan. Permanecen las advertencias de tamaño de Three; desaparece la importación fotográfica estática/dinámica. No se repitieron las 356 pruebas backend de R166 porque este incremento no cambia backend.

## Interacción y documentos

Fixture nativa: cerrar durante espera, completar sin reapertura, Escape/foco, rechazo controlado, reintento, reapertura tras recuperar y rerender del padre conservando el texto del hijo. Su error React esperado se registra separado de la consola de la app.

Informe real de prueba `INF-000010`, OT2323, revisión10, Finalizado: lector de ocho páginas; conjunto 3D cargado con separación0, selección de punto1 de Camisa y niveles amarillo/rojo; foto abierta con original/detalle, filtro Marcas oscuras procesado, Escape regresa al botón de foto y reapertura correcta. La exploración en consulta es temporal, sin guardar nuevos filtros ni modificar el informe. Administración carga su acceso propio; no se abrió un borrador ni se probó captura completa para preservar los borradores del navegador.

Word `ARC-000034` y PDF `ARC-000035` nuevos, vinculados a esa misma revisión, descargados y cotejados con bytes/hash archivados. DOCX válido: doce fotografías, 189 nodos de texto nativo, 21 tablas nativas y sin protección de edición. Se abrió en Microsoft Word16 en modo lectura, exportó una copia PDF y cerró la instancia propia; el DOCX original conservó su hash. El render empaquetado no encontró LibreOffice, por eso se usó Word instalado. Ambos documentos tienen ocho páginas. Se revisaron las dos hojas de contacto y la página dimensional Word ampliada: contenido/fotos presentes, sin páginas totalmente vacías ni desbordamiento de página detectado. No se atribuye igualdad geométrica exacta entre Word y PDF ni cotejo final de todos los informes originales.

La captura del visor mediante `Page.captureScreenshot` volvió a agotar la espera: validación funcional/DOM, sin QA visual de WebGL. El enlace anterior del portal de cliente ya no abrió el panel; no se generó otra entrega ni se amplió su acceso. El grafo cliente y su transporte sí se comprobaron; su recorrido nativo con informe queda pendiente. Consola de la app sin errores observados y con una advertencia de obsolescencia de `THREE.Clock`, conservada como pendiente. Sesión y pestañas propias cerradas; pestañas del usuario conservadas.

## Conservación y operación

Las huellas comparan 53 tablas y diez secuencias. Sólo cambian `report_files` (33→35), `report_learning_events` (95→97) y la secuencia de archivos (33→35). Sus 33 archivos/95 eventos anteriores conservan filas exactas. Los dos eventos nuevos son `archivo_generado`; las otras 51 tablas, todas las demás secuencias, informes/versiones/fotos/clasificaciones/contextos/índices/configuraciones/entregas permanecen exactos. Los hashes de los archivos descargados y archivados coinciden.

La imagen web anterior tenía contenido Docker no resoluble al intentar etiquetarla. Antes de reemplazarla se copiaron sus estáticos/configuración efectivos, verificaron los hashes de entrada contra HTTP y construyó una imagen recuperable con Nginx validado, sin datos privados. Respaldo en `.local/backups/web-r166-before-r167`; imagen `hpi-informes-local-web:r166-before-loading`. La web nueva `a98ad145becb` está activada sólo localmente. API/worker `7e3104353155` y vectorizador `c0e79152f7ec` conservados.

Respaldo `.local/backups/delivery-20261025-171314`, restaurado en tmpfs con 53 tablas/diez secuencias exactas. Dump SHA-256 `239e19c1c34a19cd80ec73572216c3f5cff4365e6d044d4090d220e9e8192c0a`; índice fotográfico `6c6823fcaa8f496e01766aa61328b15726b5c35fb9f8b54b436b73d0face9c88`, igual al anterior. Contenedor de restauración retirado. Logs desde la activación web: sin marcadores error/fatal/panic/exception observados.

Evidencia privada `.local/validation/r167-*`; corpus, claves, fotos, evidencia y respaldos excluidos de Git/capas Docker. La revisión actual de proveedores confirma configuración ausente: local disponible y OpenAI/Jev/redacción externos apagados. No hubo inferencia externa, claves creadas, envío a clientes, merge ni despliegue cloud. El checkpoint se registra en el estado al comprobar la publicación.
