# Plan técnico 001

## Contexto

Base de main HPI_Innovation verificada al crear rama: 99566182fdf9cabc40db864fbe642e32429ced9c. Checkout independiente en proyectos/04-cotizaciones-inteligentes; fuentes propias en modules/cotizaciones; único estado en raíz. Sin cambios al checkout/servicios de informes.

## Constitución y aceptación

Especificación y pruebas de dominio antes de implementación, evidencias rojo/verde. Ampliación del usuario: branding, usuarios/permisos, historial y servidor PostgreSQL compartido. No requieren nuevas cuentas externas para la base. Fuentes/integraciones en docs/REFERENCIAS.md.

## Datos

workspaces: estado JSONB con OT, ítems, proveedores, solicitudes, mensajes, ofertas y recordatorios. snapshots: versiones completas con hash. events: actor, acción, entrada, resultado y fecha. commands: idempotencia. attachments: bytes originales y SHA-256. users: hash scrypt, permiso, estado/bloqueo. sessions: token hash y vencimiento. notifications: aviso único por recordatorio/fecha. extractions: esquema, fuente, actor y hash de entrada.

## Contratos

GET /api/me; POST /api/login, /api/logout, /api/password. GET/POST /api/users, PATCH /api/users/:id para admin. GET /api/:space/state; POST /api/:space/commands {key,revision,command}. GET historial, snapshots, adjuntos, propuestas y avisos. POST adjuntos por fuente y propuestas JSON verificadas. `space` work/demo. Errores 401/403/409/422/428. src/shared/domain.ts y adapters.ts son la fuente tipada.

## Validación

Dominio y seguridad de contraseña/permisos. API con PostgreSQL vacío en hpi_quotes_test; datos de prueba no entran en hpi_quotes. Docker propio contra red del PostgreSQL existente. Navegador con ejemplo y flujo manual, móvil y revisión de errores. Respaldo/restauración sólo de base del módulo. Comprobar servidor compartido, permisos y conservación de informes.
