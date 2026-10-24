# R117–R119 · Panel de informes entregados por cliente

Pedido de Bryan del 24-10-2026, America/Lima: cada cliente debe consultar todos sus informes entregados, buscar por OT, abrir cada informe con su visor 3D y descargar el PDF. Extiende R114–R116; no cambia la captura, los archivos originales ni la aprobación técnica.

## Identidad y publicación

Un panel corresponde a una ficha de cliente PostgreSQL por UUID, nunca por coincidencia de razón social o por la OT. El trabajador selecciona la ficha en Compartir y vincula explícitamente la entrega. Una entrega sólo pertenece a un panel y no se puede reasignar silenciosamente. Entregas anteriores sin vínculo no aparecen automáticamente. No se publican borradores ni versiones internas: sólo snapshots finalizados con PDF archivado de esa revisión.

Cada cliente recibe un enlace de panel con token CSPRNG de 256 bits, guardado sólo por hash. Vigencia 7/30/90 días y revocación por trabajador con Aceptar/Cancelar. Intercambio por sesión HttpOnly/SameSite Strict, Secure con HTTPS, cookie limitada a su portal; token retirado de la URL. No son cuentas con contraseña ni invitaciones por correo. No enviar mensajes ni exponer la instancia fuera de loopback.

El acceso del panel permite leer todas las entregas vinculadas mientras ese acceso esté vigente. La caducidad del enlace individual no borra una entrega del panel; revocar la entrega sí la retira y bloquea sus lecturas. Revocar el enlace de panel bloquea inmediatamente listado, informe, recursos y PDF. Los enlaces individuales existentes siguen funcionando con su contrato y no dan acceso al catálogo general.

## Lista, búsqueda y lectura

Página inicial limpia con identidad del cliente, búsqueda por OT, cantidad de resultados y tarjetas con OT, componente, código de informe, versión y fecha de entrega en Perú. Paginación de 12 filas con total y orden por entrega reciente, estable por ID. Varios informes de una OT son válidos. Entregas repetidas de la misma versión se muestran una sola vez; revisiones distintas permanecen distinguibles. Búsqueda parametrizada con longitud acotada y tratamiento de prefijo OT. Lista sin fotos completas, contactos ni datos de fuentes internas.

Abrir conduce al lector existente: resumen, fotos, formato original, giro/selección de piezas y puntos con sus imágenes/observaciones y detalle guardado. PDF exacto archivado, sin regenerarlo. Volver a Mis informes conserva búsqueda/página. URL recargable y navegación atrás. No editor, Word, sugerencias internas, maestros ni RAG en el bundle del cliente.

## Pruebas previas y aceptación

TDD en PostgreSQL efímero: vacío, varias OT y versiones, búsqueda/paginación, nombres iguales de clientes diferentes, IDs de portal/entrega ajenos, cookie individual sin permiso de catálogo, cookie portal sin acceso interno, vínculo en conflicto, reintentos, PDF exacto, edición posterior sin alterar entrega, expiración de enlace/sesión, revocación de portal/entrega y fuente privada denegada. Sólo trabajador puede vincular/administrar accesos.

Respaldar y restaurar BD antes de la migración aditiva, conservar datos/versiones/bytes. UI con informe real: vincular entrega explícita, abrir panel sin sesión del trabajador, buscar OT, abrir 3D/punto/foto/PDF, volver/recargar y móvil. Si sólo existe una entrega finalizada real, probar múltiples entradas en base aislada sin fabricar informes entregados en la BD de trabajo. Todo en Docker; documentar implementado/validado localmente y despliegue externo pendiente.
