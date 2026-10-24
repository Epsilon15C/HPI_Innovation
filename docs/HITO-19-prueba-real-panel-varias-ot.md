# Hito 19 · Prueba real del panel con tres OT

24-10-2026, America/Lima (UTC−05:00). Rama `codex/flujo-informes-local`. Pedido de Bryan: probar varios informes reales del mismo cliente y distintas OT, buscar, abrir sus 3D y descargar cada PDF. Recorrido local con el panel existente de San Martin, sin publicar fuera del equipo.

## Resultado comprobado

| OT | Informe / copia de verificación | Versión entregada | Fotos | PDF | Visor |
|---|---|---:|---:|---:|---|
| 2321 | INF-000009 / EV-2330, entrega existente | 2 | 15 | 8 páginas | Abierto y girado; conserva sus 3 puntos |
| 2323 | INF-000010 / EV-2331, fuente CAT D8T / levante de ripper | 2 | 12 | 8 páginas | Cuatro piezas y fotografía propia abiertas; giro comprobado |
| 2328 | INF-000011 / EV-2332, fuente CAT992K / dirección | 2 | 15 | 10 páginas | Cuatro piezas, giro, aislamiento del vástago y evidencia propia |

Las dos copias nuevas se prepararon con texto, cabecera, medidas, repuestos, trabajos y fotos de su documento original. Se revisó visualmente la página compartida de tapa/pistón de OT 2323 para separar sus imágenes. Los bytes de las 27 fotografías nuevas coinciden por SHA-256 con las fuentes, tanto en Guardados como en las entregas. Los originales permanecen en el corpus privado.

Se guardaron por la API autenticada con revisión esperada 0 y se cerraron desde Guardados → Finalizar → Aceptar. Compartir generó/archivó cada PDF y vinculó su entrega a CLI-000002 por UUID. Finalizado bloquea edición; las copias son una verificación funcional y no una aprobación técnica. Los nombres internos comienzan por Verificación panel.

Desde el cliente, después de cerrar sesión del trabajador:

- Las búsquedas exactas de 2321, 2323 y 2328, con/sin prefijo OT, devolvieron sólo su tarjeta.
- La búsqueda parcial `232` devolvió los tres informes. `999999` mostró cero resultados. Ver todos recuperó las tres tarjetas.
- Se descargó cada PDF desde su tarjeta; los tres archivos son distintos, no cifrados y coinciden exactamente con su archivo PostgreSQL por SHA-256.
- Se abrió y giró cada visor real WebGL. La OT 2328 permitió mostrar sólo el vástago y abrió su imagen de página 3. Volver a Mis informes conservó la búsqueda.
- Se verificaron tres tarjetas a 391 px sin desbordamiento y se dejó abierto el listado completo. Consola observada: 0 errores y 3 avisos heredados de Three.Clock obsoleto, uno por apertura del visor.

## Corrección detectada durante la prueba

El login respondió 200, pero la raíz reutilizó el HTML de acceso desde caché y no mostró el trabajador hasta recargar. La prueba HTTP anónima previa falló por ausencia de Cache-Control no-store. Se añadió una política Nginx para raíz, HTML y acceso, conservando la caché de los recursos versionados.

Regresión reproducible: `./harness/test-login-cache.ps1`. Verde en `/` y `/ingreso/`; compilación web Docker y login real correctos. Tras recibir la política nueva al recargar la página antigua, un nuevo login entró sin recarga posterior. R115 actualizado en `specs/026-entrega-cliente-protegida.md`. La suite de 159 del hito 18 es antecedente; este cambio se verificó en HTTP/Nginx y navegador, sin repetir una suite de BD que no prueba caché de HTML.

## Datos conservados y límites

Antes de preparar las copias se respaldó/restauró el estado: `.local/backups/delivery-20261024-145158/`. Después se comprobó otro respaldo de las tres entregas: `.local/backups/delivery-20261024-150407/`. Ambos restauraron **37 tablas y 6 secuencias idénticas** en un contenedor tmpfs, sin puerto ni volumen de trabajo.

Las filas anteriores de las 37 tablas conservaron sus huellas al excluir únicamente las dos copias y sus archivos/versiones/eventos/entregas/asociaciones. Sólo avanzaron las secuencias esperadas: informes de 9 a 11 y archivos de 5 a 7. Se retiraron las sesiones temporales propias de la prueba; no se modificaron accesos existentes del cliente.

La OT 2323 no contiene fotografía de llegada: esa casilla queda vacía. Ninguna de las dos fuentes nuevas trae conclusiones; se conserva su lista vacía y el apartado de la plantilla actual. En OT 2328, el maquinado largo deja ese apartado en una página separada sin contenido. Se revisaron las portadas exportadas y los visores; no se afirma una revisión técnica industrial de todas las lecturas.

Las medidas no traen unidad explícita en las fuentes: no se asignó mm. Las dos lecturas G de OT 2328 se conservan como texto literal, sin convertirlas en tolerancia o inventar un promedio. La clasificación de etapas queda pendiente; el visor representa un esquema básico de cuatro piezas. Las dos copias nuevas no tienen coordenadas de fallos documentadas y se consultan por pieza/foto, sin puntos espaciales inventados. Los tres puntos previos de OT 2321 se conservan.

## Evidencia privada

En `.local/validation/`: `multi-ot-copies.json`, `multi-ot-ui-results.json`, `multi-ot-downloads.json`, `multi-ot-delivery-proof.jsonl`, `multi-ot-pdf-qa.json`, `multi-ot-photos-proof.json`, `multi-ot-preservation.json`, portadas y capturas `multi-ot-*`. La preparación privada conserva páginas, fuentes y hashes. Los PDF descargados quedan dentro del proyecto y no se incluyen en Git. El enlace del panel sigue en `customer-panel-live-link.txt`; no copiar tokens a este documento o al PR.
