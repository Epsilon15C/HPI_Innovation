# R114–R116 · Entrega web protegida y Docker

Pedido ampliado de Bryan, 24-10-2026, America/Lima: conservar todo dockerizado para una instancia futura, panel del trabajador con botón de compartir, panel separado del cliente con informe completo; protección de acceso y límites frente a ingeniería inversa. El panel actual es de trabajadores; no presentarlo como panel del cliente.

## R114 · Cliente y enlace de entrega

Implementar ahora la opción de enlace temporal para un informe de R100, separada de futuras cuentas invitadas/historial por empresa. Entrada `/cliente/` y bundle propio, sin el editor App ni maestros/pool/RAG. Vista Resumen, fotografías, páginas originales y conjunto 3D con sus puntos/observaciones. Sólo consulta; PDF fijado, Word interno. Vista previa desde trabajador permitida únicamente con su sesión.

Compartir desde Guardados: previsualizar lo que recibirá el cliente; crear enlace sólo desde Finalizado y con PDF archivado de la misma revisión. Finalizado no equivale a aprobación técnica. Confirmación en el propio diálogo Compartir; cliente/OT/versión/vence visibles. PDF listo antes de crear enlace, revisión esperada/CAS, idempotencia por clave, snapshot inmutable y proyección explícita de campos públicos. Reabrir/editar no cambia la entrega.

Token de 256 bits generado con CSPRNG, sólo hash en PostgreSQL; viaja en fragmento del enlace, se intercambia por cookie HttpOnly/SameSite=Strict de lectura limitada y se retira de la barra. Vence (7/30/90 días) y se revoca desde trabajador. Sesión <= vencimiento de enlace; revocación/vencimiento comprobados en cada lectura, incluido PDF/plantilla. No listar informes/clientes ajenos por nombre/OT. No enviar mensajes ni publicar fuera de local.

## R115 · Acceso y protección

- Trabajador: login local con contraseña scrypt, comparación constante, límite de intentos y sesiones aleatorias con hash/expiración/revocación. Credenciales iniciales privadas, sin valores por defecto compartidos. Arranque falla cerrado si falta configuración. Nginx protege HTML/assets del trabajador y API valida sesión en cada ruta interna. Cliente no puede usar su cookie para acceder al editor/API local.
- Proyección pública por lista permitida: datos visibles del informe, fotos propias, dimensiones y hallazgos esquemáticos. Excluir contactos/maestros/ERP, galería sin asignar, fuentes/corpus, sugerencias/citas internas, archivos Word y notas internas. Plantilla pública sólo con fondos/diagramas necesarios; nunca manifiesto histórico ni páginas fuente.
- Clientes: bundle separado/minificado, sin source maps. Cookies Secure con URL HTTPS configurada; Referrer-Policy no-referrer, no-store para documentos/sesiones, nosniff y CSP acorde a imágenes/data/canvas/WebGL. Tokens/contraseñas/cookies no se registran. No confiar en ocultar botones para autorizar.
- Límite explícito: el destinatario puede inspeccionar/guardar el código, imágenes, geometría y PDF que recibe. No prometer impedir ingeniería inversa ni copia al 100 %. Mantener secretos/reglas de acceso en servidor y usar sólo modelo 3D básico; CAD exacto no se distribuye. Sin anti-debug, bloqueo de clic derecho o DRM ficticio.

## R116 · Docker y portabilidad

R115, regresión detectada al probar varias OT: HTML del acceso anónimo, entrada y fallbacks HTML deben usar Cache-Control no-store. Un login correcto debe conducir al trabajador sin reutilizar el HTML de acceso desde caché. Conservar caché normal de recursos estáticos versionados; comprobar anónimo HTTP y login real, sin confundir un error de red de la prueba con el fallo funcional.

API, PostgreSQL, trabajador, cliente y preparación/indexación del pool se ejecutan en Docker. Añadir imagen de herramientas Python con dependencias fijadas, renderer Node ya existente y perfil tools sin red en ejecución. Originales montados en lectura; resultados privados en volumen/carpeta persistente. Un script Compose completa prepare/render/finish sin paquetes Python/Node del host. Código/brand en imagen; corpus/credenciales/volúmenes fuera de Git y capas.

URL pública configurable, sin localhost incrustado en enlaces de entrega. Configuración local mantiene bind a loopback. Preparar documentación para restaurar datos/credenciales en otra instancia; despliegue/TLS/dominio y cuentas multiusuario no se ejecutan ni se consideran validados en este incremento.

## TDD / aceptación

Proyección excluye privados; token ajeno/inválido/caducado/revocado denegado, cookie cliente sin permisos de trabajador, original/versiones sin mutar, PDF debe pertenecer a revisión, reintento idempotente y conflicto 409, snapshot inmutable. Autenticación inválida/revocada y origen ajeno rechazados. Pruebas en PostgreSQL efímero nuevo.

UI real: worker login → copia de informe real → filtros sugeridos/punto → guardar/reabrir → finalizar/archivar PDF → Compartir → cliente en enlace → informe/fotos/3D/descarga; probar denegación tras revocar y ausencia de acceso interno. Escritorio/391 px, consola y logs, preservando informes originales. Protección implementada por capa; no afirmar auditoría exhaustiva ni despliegue en nube.

Fuentes consultadas: [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) y [Web Frontend Security](https://cheatsheetseries.owasp.org/cheatsheets/Web_Frontend_Security_Cheat_Sheet.html). Son base de decisiones, no certificación de seguridad.

Precisión de sesiones: el intercambio devuelve deliveryId; informe/PDF/recursos se sirven bajo /api/client/:deliveryId/, con cookie limitada a esa ruta y comprobación del mismo deliveryId en BD. Dos entregas abiertas no comparten autorización. La versión del guardado es independiente de la revisión técnica del formato. El primer incremento tiene un acceso de trabajador local, sin cuentas invitadas ni historial general del cliente.
