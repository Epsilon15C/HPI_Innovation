# Hito70 · Acceso administrador JWT y publicación de3D

27-10-2026 · America/Lima. Pedido posterior de Bryan: usuario real admin@hpimanufacturing y entrada con JWT en los mismos PR10/11 de mejoras3D. [SDD043](../specs/043-admin-jwt.md) amplía SDD042/R179. Cuenta única configurable, sin CRUD de usuarios añadido.

## Cambio

JOSE6.2.13 fijado en package-lock; JWT HS256 con clave aleatoria independiente, tipo/algoritmo/emisor/audiencia/sub/rol/iat/exp/jti validados. Duración12h. Cookie HttpOnly, SameSite Strict y Secure en HTTPS; token fuera de localStorage y JSON de login. PostgreSQL conserva sólo su hash y permite revocación inmediata al cerrar sesión. Se mantienen protección de origen e intentos limitados.

El administrador usa las funciones existentes del trabajador. Los accesos opacos y limitados de clientes no se convierten en JWT de administración ni se amplían. El identificador admin@hpimanufacturing es un usuario de acceso, no una dirección de correo a la que se enviará información.

Configuración versionada worker-jwt.json válida se prefiere sólo en el backend nuevo; datos inválidos fallan cerrados. worker.json anterior queda para reversión a versión antigua. Setup de instalaciones nuevas crea la cuenta/clave; actualización de formato antiguo añade clave JWT sin cambiar usuario/hash/salt y resulta idempotente. La cuenta pedida ya quedó preparada en la EC2, sin activar todavía ni modificar el acceso que estaba sirviendo.

Contraseña aleatoria en archivo privado bajo .local/auth/r180, permisos Windows del usuario, excluida de Git/contexto Docker. Sólo salt/hash se utilizaron para preparar la cuenta; clave JWT generada dentro de EC2, sin imprimir valores ni enviarla a S3. No se publica ninguna contraseña en este documento o en PR/Actions.

## Validación previa al PR

- Rojo inicial del módulo JWT ausente; firma/claims/alteración/caducidad/algoritmo none y separación de cliente, más configuración de admin, cubiertos por pruebas.
- 384/384 pruebas backend en PostgreSQL efímero/tmpfs, incluido login de admin, cookie Secure, token válido sin sesión rechazado, caducidad de sesión y logout/revocación. Base real no utilizada para negativos.
- 17/17 contratos de infraestructura Linux sin red; rojo real de clave JWT ausente al actualizar configuración antigua, luego verde. Tres entradas web compiladas con login del usuario solicitado. Movimiento3D conserva los9contratos y QA real R178.
- Una invocación inicial con WindowsPowerShell5 trató mensajes stderr de Docker como error del script; no se consideró fallo de autenticación. Se detectó además escritura de pruebas en cp1252; se restauró el texto previo UTF-8 y sólo se añadieron dos líneas a la integración. Runner de esa copia se interrumpió/retiró; corrida final en PowerShell7/UTF-8,383/383verde y logs conservados privados.

## Publicación

PR10 a main y PR11 a codex/flujo-informes-local. Esperar CI del commit final antes de fusionar. El despliegue normal guarda respaldo previo, publica digests y comprueba salud; esta ejecución está autorizada por el pedido posterior R179.

Ventana06:00–21:40Perú y EC2 apagada22:00–06:00 conservadas. Si el release termina fuera de ventana, Actions publica la versión probada y la deja pendiente para el reintento06:15. Usuario preparado no equivale a login verificado en nube: comprobar JWT/401/logout/3D en HTTPS después del despliegue efectivo y registrar commit/digests. La cuenta antigua sigue sirviendo hasta ese cambio.

Evidencia privada: .local/validation/r178/jwt-* y .local/deploy/aws/hpi-admin-jwt-20261027. Sin datos, credenciales o tokens en Git. Fuentes técnicas: [RFC8725](https://www.rfc-editor.org/rfc/rfc8725), [JOSE6.2.13](https://github.com/panva/jose/releases/tag/v6.2.13).

Cierre adicional: prueba roja de contenido privado reflejado por JSON.parse y error genérico implementado; corrida final384/384verde. No se reflejan valores de configuración malformada en el error.
