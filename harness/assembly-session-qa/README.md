# Aceptación local de sesión del visor

Usa el AssemblyViewerCore real desde la fuente del checkout. No modifica la app de producto, no instala dependencias, no usa backend o base de datos y no guarda revisiones de negocio.

Ejecutar desde PowerShell7: `./harness/assembly-session-qa/run.ps1`. Requiere las imágenes locales ya fijadas hpi-motion-audit:r178 y hpi-motion-preview:r181; compara package/lock antes de compilar, sin descarga de herramientas. Build1CPU/2GiB, servidor1CPU/160MiB, puerto sólo127.0.0.1:5186. El script falla si existe otro harness del mismo nombre y no cierra otros programas.

Las proyecciones privadas r178 de OT2323/V10 y OT2328/V2 se montan sólo lectura, fuera de las imágenes. A/V11 está marcada sintética: mismos datos baseV10, sólo identidad de revisión en memoria. Trabajador usa una copia editable en memoria con onUpdate local; no usar Clasificar texto ni interpretar sus controles como conexión a PostgreSQL. /api devuelve405 y CSP limita conexiones al mismo origen.

Una llamada createRoot monta el anfitrión sin StrictMode. Raíz UUID, montajes y cambios de current son visibles. No hay key del documento en el anfitrión ni navegación al usar los botones. El key de sesión pertenece al Core real de producto. La misma raíz debe conservar UUID y montaje1 al pasar de documento y revisión.

Aceptación cliente: en A seleccionar Vástago, ocultar Pistón, separación100, vista lateral y Cotas. Cambiar a B: separación0, vista isométrica, Cotas apagadas y piezas de B visibles. Volver a A, alterar vista y elegir A/V11 sintética: mismo reinicio. Actualizar misma identidad conserva la vista alterada. Replay termina ensamblado y funciona después de los cambios.

Aceptación trabajador: activar copia en memoria de A; cambiar selección, visibilidad, separación/interior y después A/V11 sintética. La revisión conserva exploración. No exigir conservación al pasar a otro documento del trabajador: ese caso queda fuera del contrato de edición por revisión.

Repetir cliente en escritorio y móvil. Guardar resultado, capturas y SHA en la carpeta .local/exportaciones/fecha/visor-sesion/hora creada por el script, nunca en Descargas. El arranque produce run.json con versiones/fuentes. La prueba en navegador no se sustituye por render SSR ni por atributos del archivo fuente.

Detener sólo este harness: `docker stop hpi-assembly-session-qa`. No detener previews o programas ajenos, ni usar prune/down-v. Revisión independiente de coordinación después de la prueba.

Servidor sin root (101:101), caché/run efímeros con propietario explícito y puerto interno8080, conservando cap-dropALL y límites. Para servir un artefacto ya construido sin recompilar: `./harness/assembly-session-qa/serve.ps1 -Artifacts <carpeta-de-exportaciones-con-dist-session-qa>`. Se conserva la compilación y se añade un recibo serve-hora.json.
