# Hito72 · Aceptación visual de sesión en una raíz estable

R181 ·28-10-2026 ·America/Lima. Cierra la prueba de navegador pendiente de documento y versión; no añade funciones al producto.

## Artefacto y reproducción

`harness/assembly-session-qa/run.ps1` compila TypeScript y Vite con herramientas locales existentes y SHA idénticos de package/lock. Usa1CPU/2GiB y heap1536MB, sin red. Servidor Nginx sin root101:101,1CPU/160MiB, sólo127.0.0.1:5186, raíz/montajes de sólo lectura, sin capacidades Linux y sin backend. La primera configuración root/cap-dropALL falló al hacer chown de caché; log conservado, corregido con usuario sin root, tmpfs propios y puerto interno8080. No se cambiaron límites o programas ajenos.

Fuente del harness: `frontend/qa/assembly-session.tsx`, entrada `frontend/session-qa.html`, config `frontend/vite.session-qa.config.ts`. Importa AssemblyViewerCore real. Una llamada createRoot y anfitrión sin key documental, con UUID y contador de montajes visibles. Los botones sólo cambian current mediante estado. Sólo el Core real decide el remonte intencional de su sesión hija del cliente.

Proyecciones privadas guardadas A=OT2323/INF000010V10 y B=OT2328/INF000011V2, con fuentes reales y semáforos históricos; no se presentan como nuevos diagnósticos validados. A/V11 está rotulada sintética y usa datos baseV10 sin revisión de negocio. Trabajador usa copia editable en memoria: no prueba guardado, CAS o persistencia PostgreSQL. No se escriben informes, entregas o fotos.

## Navegador comprobado

Recorrido individual real en navegador permitido,1280×900 y391×844. Raíz `f53d71ae-0bfe-40c5-8173-389f039fdfb6`, contador de montaje1 en17 lecturas y15 cambios de current; URL constante. No reload/navigation para las pruebas.

| Caso | Antes | Después | Resultado |
| --- | --- | --- | --- |
| Cliente, mismo documento/versión | Vástago, Pistón oculto,100%, lateral y Cotas | Actualizar misma identidad conserva todo | Pasó |
| Cliente, A→B | Vista alterada de A | B con selección inicial, piezas visibles,0%, isométrica, Cotas apagadas | Pasó en escritorio y móvil |
| Cliente, A/V10→A/V11 sintética | Vista alterada | Reinicio de sesión del cliente, misma raíz | Pasó en escritorio y móvil |
| Trabajador, revisión del mismo informe | Vástago, visibilidad elegida,100%, interior apagado y giro manual | Revisión conserva exploración | Pasó en escritorio y móvil; cámara contrastada visualmente en escritorio |
| Replay y despiece | Separado100 | Omitir visible/movimiento activo; final ensamblado0 y sin Omitir | Pasó en escritorio y móvil |

La cámara trabajador se contrastó en recortes de la escena estabilizada antes/después; posiciones de etiqueta DOM no son matrices de cámara ni medición CAD. Las muestras inmediatas tras montar Canvas podían preceder el arranque: la aceptación temporal espera el botón Omitir visible y luego oculto. Una comparación inicial de arrays entre contextos produjo un falso negativo de prototipo y se sustituyó por valores primitivos; no se inventó un fallo de producto.

Móvil con scrollWidth376<391 en las lecturas. Consola de errores consultada al final: lista vacía. Capturas de este recorrido emitidas por CUA en la conversación; aún no hay archivos PNG persistidos de esa ronda. Coordinación aportó posteriormente JPEG/JSON e inventario SHA, revisados para el cierre independiente descrito abajo.

## Evidencia y contraste de release

Carpeta privada `.local/exportaciones/2026-10-28/visor-sesion/123549/`: `build.log`, `run.json`, `serve-*.json`, `browser-receipt.json`, `source-manifest.json`, `isolation-proof.json`, `release-comparison.json` y `release-v-local.diff`. Fuentes con SHA idénticos después del recorrido. No archivos nuevos en Descargas.

GitHub conector devolvió404; CLI existente obtuvo en lectura tres archivos del commit inmutable63c606112186ba7476ed5b46549fa161a6e0d22d. Coinciden con el código previo a R181 en08441d1 y difieren de los cambios locales de3e8094d. El recibo cloud anterior de07:40 acredita esa release; no se hizo nueva consulta autenticada o login cloud. No se presenta ese recibo como nueva verificación del runtime actual.

Resultado: harness implementado, artefacto compilado y recorrido individual validado. Producto sin modificar; publicación y persistencia de negocio fuera del alcance. Revisión independiente posterior completada y evidencia revisada según el cierre siguiente. Se autoriza detener sólo hpi-assembly-session-qa después de registrar ese recibo.


## Revisión independiente y cierre

Coordinación revisó el commit `53ec524` y recorrió el mismo artefacto en una sesión separada: raíz `352a07b4-402c-4863-b996-30c4636c8e9b`, montaje 1, URL 5186 constante y nueve cambios de current. Misma identidad conserva selección, visibilidad, separación 100 %, vista y cotas. Cliente A→B y A10→A11 sintética reinicia separación a 0 %, vista isométrica, todas las piezas visibles y cotas apagadas. Trabajador conserva selección, visibilidad, separación 100 % e interior apagado sólo al pasar de V10 a V11 del mismo informe. El detalle temporal de replay corresponde al recibo individual; coordinación ejercitó el botón y verificó render de despiece, sin atribuirle una segunda medición temporal independiente.

En móvil 391 × 844, document.scrollWidth 376 y escena de 334,4 px; B en 0 %, sin errores/status registrados. La captura muestra el modelo WebGL. El texto alternativo «Vista 3D no disponible» del canvas no se interpreta como fallo si la escena se renderiza correctamente.

Antes de aceptar el cierre se leyó el recibo completo, se revisaron visualmente las capturas de documentoB, trabajador/revisión y móvilB, y se verificaron tamaño/SHA256 de los ocho archivos inventariados. Los diez hashes de fuentes del harness siguen idénticos a source-manifest.json. Evidencia privada en `.local/exportaciones/2026-10-28/visor-sesion/coordinacion-1802/`: siete JPEG, `hpi-independent-review.json`, `inventory.json` y `closure-review.json`. La aceptación anterior de esta ronda no se sustituyó por capturas antiguas.

Criterio R181 de aceptación visual e independiente cumplido. Se conserva el límite de harness aislado, proyecciones guardadas, V11 sintética y trabajador editable sólo en memoria; no acredita guardado ni persistencia de negocio. La release pública `63c606` continúa sin R181; no se hicieron cambios de producto, build nuevo, publicación, login cloud o automatizaciones. Se retira únicamente el contenedor de QA propio; recibo de parada junto a la evidencia.

Parada confirmada el 28-10-2026 13:01 America/Lima: sólo `hpi-assembly-session-qa`, estado `exited`, código0. Contenedor conservado sin eliminar; `stop-receipt.json` documenta identidad/label/estado. Ningún otro contenedor intervenido. Cierre documental sin nueva ronda o modificaciones del producto.
