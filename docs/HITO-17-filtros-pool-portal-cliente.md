# Hito 17 · Filtros sugeridos y entrega web protegida

24-10-2026, America/Lima (UTC−05:00). Rama `codex/flujo-informes-local`. Implementado y validado localmente; sin despliegue externo. Contratos previos: [R113](../specs/025-sugerencias-filtros-pool.md) y [R114–R116](../specs/026-entrega-cliente-protegida.md). Se concreta la modalidad de enlace temporal prevista en R100; cuentas invitadas e historial por empresa siguen pendientes.

## Uso

1. Con Docker Desktop activo, ejecutar `./harness/start-local.ps1`. La instalación necesita el seed, plantilla y corpus privados existentes. El acceso inicial está en `.local/auth/acceso-local.txt`, excluido de Git; no copiarlo a documentación pública.
2. Abrir `http://127.0.0.1:5183/` e ingresar al panel del trabajador. En una comparación fotográfica, los botones sugeridos prueban filtros del pool y Deshacer recupera la receta anterior. Se conservan fuente y zona propias. Parecido visual no significa identificación automática del daño.
3. En Guardados, abrir Compartir para previsualizar el panel del cliente. Finalizar el informe para crear una entrega; el PDF se genera y archiva para la misma versión antes de crear el enlace.
4. Elegir 7, 30 o 90 días y copiar el enlace. El cliente consulta resumen, fotos, páginas originales, piezas y puntos 3D, y descarga ese PDF. Original y detalle guardado se muestran juntos, sin edición. Revocar desde el mismo diálogo impide nuevas lecturas, incluido el PDF.

El enlace es una credencial de lectura: compartirlo sólo con el destinatario. `/cliente/` sola no abre informes. El token se intercambia por cookie y se retira de la barra; cada entrega tiene ruta y sesión propias. Reabrir el informe no altera una entrega anterior. Finalizado indica cierre de edición, sin afirmar aprobación técnica.

## Protección y límites

El trabajador usa contraseña scrypt, sesiones aleatorias almacenadas por hash, vencimiento, cierre de sesión, límite de intentos y comprobación de origen. Nginx protege HTML/recursos internos y la API valida el rol. La configuración ausente impide arrancar la API. Hay un acceso local de trabajador, sin administración de múltiples cuentas.

La entrega conserva proyección explícita e inmutable, PDF y versión. Comparte sólo el informe y sus fotos; excluye maestros/contactos, corpus, galería sin asignar, Word, citas RAG y herramientas internas. El cliente usa un bundle propio sin source maps. Se aplican CSP, nosniff, no-referrer, bloqueo de marcos y respuestas privadas sin caché. Cookie Secure con URL HTTPS configurada; HTTP sólo para desarrollo en loopback.

El destinatario puede inspeccionar o guardar código, imágenes, geometría y PDF recibidos. No se promete impedir ingeniería inversa ni recuperar descargas previas tras revocar. Secretos y autorización quedan en servidor; el modelo esquemático no distribuye CAD exacto. No equivale a una auditoría exhaustiva. Fuentes: [OWASP Web Frontend Security](https://cheatsheetseries.owasp.org/cheatsheets/Web_Frontend_Security_Cheat_Sheet.html) y [Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

## Docker y recuperación

`./harness/build-inspection-pool.ps1` ejecuta preparación Python, render TypeScript e índice dentro de Docker. Herramientas sin red de ejecución y originales en lectura. El índice privado contiene 30 casos de 10 informes. Descriptores de luminancia/color/textura calculados localmente sobre una muestra acotada; hasta tres familias de filtros, sin confianza diagnóstica ni envío de píxeles a terceros.

`./harness/backup-delivery-local.ps1` guarda dump actual y configuración hash del trabajador, restaura en `restore-db` exclusivo, sin puerto y con tmpfs, compara tablas/secuencias y retira sólo ese contenedor temporal. Resultado: **33 tablas y 6 secuencias idénticas**. Respaldo tomado después de la migración aditiva 150; no es un dump previo. Antes de nuevas migraciones, realizar/verificar el respaldo previo según la skill Docker/datos.

Conservar fuera de Git el volumen PostgreSQL o su dump, `.local/data`, `.local/imports`, `.local/rag/models`, `.local/auth` y `.env`. El dump incluye versiones JSONB con fotos y archivos archivados; los directorios conservan corpus, plantilla e índices. Para otra instancia, restaurar datos/acceso privado, configurar `PUBLIC_BASE_URL` según Compose y HTTPS mediante proxy operado por el responsable. Los puertos actuales siguen en loopback; no se publicó instancia o dominio.

## Evidencia

- TDD rojo/verde para ranking, transferencia/Deshacer, proyección, autenticación, PDF/revisión, sesiones entre entregas y cabecera de formato. Suite PostgreSQL efímero nuevo: **158 aprobadas, 0 fallidas**. Python Docker: **5/5**. API, trabajador, prototipo y cliente compilados; Compose/Nginx válidos e imagen web sin source maps.
- UI sobre copia real de OT 2321: **EV-2330 / INF-000009, V2 Finalizado**, 15 fotos, 3 puntos y PDF de 8 páginas. Sugerencias aplicadas en dos fotos; Deshacer, guardado/reapertura con receta y PNG coincidentes. Original EV-2329 conservado Borrador/V1.
- Enlace probado sin sesión del trabajador: resumen, fotos, giro 3D, puntos, original/detalle y PDF. Descarga idéntica al archivo archivado por SHA-256. Segundo enlace revocado y denegado; el primero siguió disponible. Tests de acceso interno denegado, vencimiento, token inválido y sesiones cruzadas.
- Escritorio y 391 px: sin desbordamiento, original/detalle lado a lado. Sin errores de aplicación en consola observada; una advertencia de dependencia sobre `Three.Clock` obsoleto permanece. No se actualizaron dependencias ajenas.
- 22 tablas originales con huellas iguales excluyendo sólo la nueva copia QA y registros derivados. Fotos/fuentes conservadas. Restauración actual 33/6 idéntica. No se repitió Word de escritorio; Word sigue interno y el cliente entrega PDF.

Evidencias privadas en `.local/validation/`: `client-isolation-green.txt`, `filter-python-docker-tests.txt`, `filter-ui-comparison.json`, `client-originals-comparison.json`, `client-pdf-qa.json`, `client-delivery-proof.jsonl` y capturas. Respaldo en `.local/backups/delivery-20261024-134327/verification.json`. No incorporar enlaces activos o credenciales al PR.
