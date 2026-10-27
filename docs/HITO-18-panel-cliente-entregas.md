# Hito 18 · Mis informes por cliente

24-10-2026, America/Lima (UTC−05:00). Rama `codex/flujo-informes-local`. [Contrato R117–R119](../specs/027-panel-cliente-entregas.md). Implementado y validado localmente; sin despliegue externo ni envío de enlaces por correo.

## Recorrido

En **Guardados → Compartir → Panel del cliente**, seleccionar la ficha y pulsar **Añadir esta entrega al panel**. Se puede crear una ficha mediante Nuevo cliente. El vínculo se realiza por UUID, sin agrupar por nombre/OT; si la entrega ya pertenece a otro cliente se rechaza el cambio. Las entregas anteriores sin vínculo requieren esta selección explícita. Seleccionar una ficha antes de crear una nueva entrega también la incorpora a su panel.

Crear enlace del panel permite elegir 7/30/90 días y copiar/abrir el acceso. Accesos del panel conserva las fechas y permite revocar con Aceptar/Cancelar. El token no se puede recuperar desde la BD; si se pierde, crear otro enlace y revocar el anterior cuando corresponda.

El cliente abre **Mis informes**, busca por OT y dispone de Ver informe, Vista 3D y PDF en cada tarjeta. El lector conserva resumen, fotografías, páginas originales, puntos/fotos/observaciones y detalle guardado. Mis informes y la navegación atrás mantienen la búsqueda/página. Rutas recargables y comparación de fotografía de sólo lectura.

Se muestran hasta 12 entregas por página, con total y orden estable por fecha/ID. Varios informes por OT y distintas revisiones son válidos; una misma versión compartida varias veces ocupa una tarjeta. Los controles de paginación sólo aparecen si hay varias páginas. La lista no descarga fotos ni PDFs completos hasta abrirlos.

## Acceso y datos

Cuatro tablas aditivas en migración 160: `client_portals`, `client_portal_deliveries`, `client_portal_links`, `client_portal_sessions`. Identidad de panel y asociación de entrega inmutables. PDF/proyección siguen los snapshots existentes; no se regeneran ni cambian al editar el informe interno.

El enlace del panel se intercambia por cookie HttpOnly/SameSite Strict, Secure con HTTPS, limitada a `/api/client-portal/:portalId/`. Token/sesión sólo por hash en PostgreSQL. Cada lectura comprueba sesión, enlace vigente, portal, asociación y revocación de la entrega. La cookie individual no accede al catálogo y la cookie del panel no habilita trabajador ni otro cliente. Recursos de plantilla sujetos al mismo control y lista permitida. Se conserva el bundle separado y las protecciones del hito 17.

Vencer el enlace individual no retira el snapshot del panel: el acceso del panel tiene su propia vigencia. Revocar una entrega impide verla desde ambas modalidades. Revocar un acceso al panel bloquea inmediatamente catálogo, informe, recursos y PDF de ese acceso; otros accesos vigentes se conservan. No se pueden recuperar descargas previas. Este incremento usa enlaces por cliente, sin registro con contraseña, correo de invitación o recuperación de cuenta.

## Verificación

- Respaldo **previo** a la migración: `.local/backups/delivery-20261024-142832/`. Dump restaurado en `restore-db` aislado, tmpfs/sin puerto: **33 tablas y 6 secuencias idénticas**; contenedor retirado sin tocar el volumen de trabajo.
- TDD rojo inicial: ruta de asociación inexistente devuelve 404 donde se esperaba 200. Verde final: **159/159** en PostgreSQL efímero nuevo. Cubre dos clientes con el mismo nombre, asociación/conflicto/inmutabilidad, 14 entradas en dos páginas, varias OT/revisiones, duplicados, búsqueda vacía, cookies cruzadas, expiración, revocación, fuentes privadas y PDF exacto. También comprueba archivo en panel tras caducar enlace individual. No se cargaron estos datos sintéticos en la BD de trabajo.
- Compilaciones Docker de API, trabajador, prototipo y cliente aprobadas. Instalación local con migración aditiva aplicada. Las 33 tablas anteriores y sus 6 secuencias conservaron huellas tras migración/vinculación; luego cerrar sesión del trabajador retiró su sesión como comportamiento esperado.
- UI real: vincular explícitamente la entrega existente de **San Martin / OT 2321 / INF-000009 V2**; buscar OT inexistente y `OT 2321`; abrir conjunto 3D, pulsar punto 1, abrir Image50.jpg con original/detalle guardado, volver conservando búsqueda y descargar PDF desde tarjeta. **Sólo existe una entrega real vinculada** en este panel; no se inventaron entregas para rellenarlo. La paginación múltiple se verificó en integración aislada.
- PDF descargado desde el panel: SHA-256 `87f376bc204cd5af017b9be4b62071761388b1dc2ea5e781922b6033c0ad4c2e`, igual al PDF archivado de 8 páginas del hito anterior. No cambió el formato ni se repitió una prueba Word de escritorio.
- Cliente comprobado después de cerrar la sesión del trabajador. Escritorio y 391 px; `scrollWidth === clientWidth`, acciones accesibles. Consola observada: 0 errores y 1 advertencia heredada Three.Clock; no equivale a un fallo de WebGL.

Evidencias privadas: `.local/validation/client-panel-red.txt`, `client-panel-final-tests.txt`, `client-panel-preservation.json`, `client-panel-web-release-build.txt`, capturas `customer-panel-*` y enlace activo en `customer-panel-live-link.txt`. Credenciales, tokens, BD, fotos y respaldo excluidos de Git/Docker. Preparación/operación con los scripts del hito 17; dominio, HTTPS público y despliegue en instancia siguen pendientes.
