# Hito71 · Sesión del visor y separación visible

R181 ·28-10-2026 ·America/Lima. Incremento local de UX; sin publicación o despliegue.

## Cambio

El visor cliente delimita su sesión React por documento, versión y OT, usando la misma identidad de la entrada animada. Cambiar esos datos reinicia selección, visibilidad, modo, foto ampliada, errores y replay del visor nuevo. La edición del trabajador conserva su sesión al cambiar la revisión. Misma identidad cliente conserva exploración. Es una protección comprobada en la fuente del componente, no un fallo de producción reproducido en esta ronda.

Separación muestra el porcentaje actual junto al deslizador. El valor accesible describe Ensamblado, Separado o el porcentaje intermedio; no lo presenta como distancia medida. Conserva diseño, controles, piezas, hallazgos, colores, cotas y fotos. Contrato en [SDD044](../specs/044-sesion-visor-separacion.md).

## Comprobaciones

- Rojo funcional por exportaciones aún ausentes; verde4/4 específico y11/11 con regresiones de movimiento/esquema, sin red ni PostgreSQL. El primer intento con raíz de contenedor de sólo lectura falló por caché TSX en/tmp; se añadió tmpfs y no se consideró rojo funcional.
- Tres entradas web compiladas y guardas de carga diferida verdes:7trabajador y5cliente. El primer build agotó el heap automático dentro de1,2GB; repetido con2GB/heap1536MB y1CPU. No se alteró código para ese límite de herramientas.
- Herramientas Docker locales anteriores reutilizadas sólo tras cotejar SHA256 idénticos de package.json/lock. Construcción de una imagen nueva de herramientas sin red no tenía capa npmci reutilizable y se canceló; no se instaló desde red. Evidencia privada `.local/validation/r181`, sin datos/secretos en el contexto.
- Revisión posterior propia: identidad se usa en el límite React, no sólo en la escena; no cambia la revisión de trabajador, no persiste estado de exploración ni llama aAPI/BD. Porcentaje y lector accesible usan la misma variable de separación. Revisión independiente de coordinación completada sobre `3e8094d`, sin defecto material reportado.

## Preview y límites

Actualización sólo web5184 autorizada después por coordinación. Conservar API de lectura, montajes privadosro, URI de ejemplos y el contenedor de API; no crear entregas o sesiones. Comprobación visual/capturas quedan a cargo de coordinación; este hilo no abre navegador ni WebGL mientras siga el turno reservado. Verificación de compilación/markup no sustituye interacción real. Resultado y checkpoint final en ESTADO.md.

Cuenta/admin, automatización06:35Perú y despliegue existente de main son R179/R180 y permanecen fuera de este incremento. Automatización realmente creada en la app con ID `hpi-comprobar-despliegue-y-acceso-administrador`; no creada de nuevo ni modificada en esta ronda. No push, nube, migración, IAM, S3 o nuevos modelos.

## Resultado local

Imagen local `hpi-motion-preview:r181` / digest09cc370c37c56492822716b0ae3d69f7a928b428a1afff9d31276dc09947c05b activa sólo en web5184. Artefactos cliente compilados/precomprimidos verificados; API conserva exactamente contenedor7db030529676 e imagen anterior. HTTP200 de entrada y bundle nuevo con bytes exactos al build. Proyecciones OT2323/INF000010V10 y OT2328/INF000011V2, y ambos PDF, idénticos a los archivos privados anteriores.

Prueba adicional del componente compilado para SSR: la frontera React conserva tipo/clave con mismo documento, cambia clave al sustituir documento/versión y conserva clave del trabajador. Markup inicial incluye lectura accesible Ensamblado y porcentaje0. No creó DOM/WebGL. Advertencia CJS de Three sólo en esa ejecución SSR registrada, sin cambiar dependencias. Este resultado no acredita animación o geometría observadas.

Preview actualizado sin cambiar URI o API, recuperación disponible con imagen r178 y compose original. Capturas/replay/despiece/cambio de pieza y revisión independiente siguen a cargo de coordinación. No atribuir QA visual anterior de R178 a este incremento.

## Cierre de QA por coordinación

28-10-2026, America/Lima. Coordinación comunicó QA actual del mismo informe OT2323/INF000010V10 en escritorio y 391 × 850: Separado muestra 100 % y aria-valuetext Separado; replay vuelve a 0 % / Ensamblado. ArrowRight muestra 1 % / Separación 1 %. Camisa→Vástago cambia evidencia y hallazgo 2/4. Animación activa con Omitir animación, después estado final sin ese botón ni error gráfico. En móvil, escena de 348 px, left 14 / right 362 y scrollWidth 376 < 391.

Revisión independiente de coordinación del commit `3e8094d`: identidad documental/versionada y límite key React, trabajador constante y lectura porcentual accesible, sin defecto material observado. Sustituye los pendientes visuales y de revisión indicados antes del cierre. Este hilo no abrió navegador ni WebGL; recibió la evidencia y revisó la captura móvil final.

Límite: no se cambiaron dos documentos en el mismo árbol React durante QA visual. El reinicio por cambio de propiedades, documento o versión tiene cobertura de fuente, unitarias y SSR; no atribuirle aceptación visual. Sin nueva ronda o cambios de código tras esa revisión.

Tres capturas conservadas en `.local/validation/r181/coordinacion/`: `hpi-3d-separado-desktop.png`, `hpi-3d-mobile391.png`, `hpi-3d-mobile391-replay-final.png`; `resultado.json` guarda origen, resultados, límites y SHA256. Copias dentro de E, originales de coordinación preservados. R181 cerrado en su alcance local; nube, despliegue y automatización permanecen separados.
