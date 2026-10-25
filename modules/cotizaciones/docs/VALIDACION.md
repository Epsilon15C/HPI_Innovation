# Validación local de la base · 24-10-2026, America/Lima

Publicación de código: rama privada `codex/cotizaciones-inteligentes` en `Epsilon15C/HPI_Innovation`; commit de implementación `f85232ffdf6eef0dce158bac83f77f889ccd410e` verificado contra GitHub. La publicación de rama no implica fusión ni despliegue. El cierre documental se registra en el commit siguiente.

## Resultado comprobado

Aplicativo compilado y levantado en Docker, http://localhost:5180, health HTTP 200. Un contenedor adicional; PostgreSQL existente compartido mediante base `hpi_quotes` y rol propio. Roles `hpi_quotes` y `hpi_quotes_test` sin superusuario, creación de bases ni creación de roles. `work` y `demo` de trabajo permanecen en revisión 0 con cero OT; sólo existe la cuenta inicial bryan, administrador, con cambio de contraseña pendiente. Clave inicial privada en `.local/acceso-inicial.txt`.

## Evidencia SDD/TDD

- Specify 1.1.0 instalado en `.specify` con integración Codex/PowerShell, constitución específica y skills SDD/TDD. Contrato y mapa R01–R13 en `specs/001-base`.
- Rojo de dominio: nueve pruebas fallaron por comportamiento aún no implementado. Archivo `.local/validation/tdd-red.txt`.
- Rojo de contraseñas/permisos: dos pruebas fallaron antes de implementar hash/permisos, con las nueve de dominio verdes. `tdd-auth-red.txt`.
- Dos regresiones adicionales rojas para cierre del día en Lima y comparación de instantes con zona horaria. Se corrigieron y se normalizan instantes a UTC. `tdd-zona-red.txt`.
- Verde final: **13/13 pruebas de dominio y contraseñas**. `tdd-green-final.txt`.
- Integración final: **18/18 comprobaciones** contando el grupo padre del runner; 17 subcasos funcionales. PostgreSQL con esquema recreado desde vacío exclusivamente en `hpi_quotes_test`, rol desechable separado. `integration-final.txt`.
- Build TypeScript/Vite y Docker correctos. Node 24 con digest fijado; dependencias exactas en lockfile. `build-final.txt` y `docker-build-final.txt`.

Integración comprobada: acceso anónimo, cambio inicial, clave diferente, bloqueo por intentos, origen ajeno, lectura/administración/revocación, concurrencia de administradores, OT/ítem/solicitud/respuesta/oferta, precio cero, fuente ajena, idempotencia, conflicto 409, dos escrituras simultáneas, adjunto/hash/descarga/tipo/espacio, extracción con cita, aviso único sin navegador, completar/reprogramar, historial sin claves, snapshots y persistencia al recrear la API.

## Navegador real

Revisión en navegador integrado sobre un contenedor temporal en puerto 5181 conectado **sólo a la base desechable**. Se usaron los usuarios sintéticos ya creados por las pruebas. No se cambió la clave inicial de Bryan ni se crearon cuentas de QA en trabajo.

Recorrido: login de prueba → nueva OT DEMO-UI-9001 → ítem SEL-UI/2 und → solicitud con proveedor/plazo → mensaje literal → oferta PEN 150/unidad, impuestos incluidos, entrega 3 días, vigencia y revisión técnica → matriz verde, cobertura 100 % → recordatorio → bandeja con fuente → historial de entradas/resultados → snapshot V6 → panel de usuarios consultado.

Se reprodujo un fallo de formulario por fechas no conservadas al cambiar otros campos. La evidencia roja está en `ui-red-date.json`. Se sustituyó la lectura desde estado desfasado por lectura de valores actuales del formulario y campos que conservan su entrada nativa. El recorrido anterior pasó después de la corrección. No aparecieron nuevos errores de ejecución tras corregirlo; el registro completo conserva el error rojo anterior.

Viewport observado: **622 × 884 píxeles**, documento 607 px de ancho sin desbordamiento global. Las matrices/tablas tienen desplazamiento horizontal propio. Ventanas con Escape y título accesible; navegación compacta comprobada. **No se afirma una prueba real a 391 px ni validación visual de escritorio ancho**; existen reglas adaptables para esas anchuras y quedan por revisión visual adicional. Capturas `resumen-ui.png`, `cotizacion-ui-verde.png`; evidencia `ui-final.json`, `historial-ui.txt`, `usuarios-ui.txt`. El contenedor de QA se retiró al terminar.

## Respaldo y recursos

Respaldo privado de `hpi_quotes` generado con `harness/respaldo.ps1`. El respaldo sintético de integración, con adjunto, usuarios, entradas y snapshots, se restauró en `hpi_quotes_verify`: **nueve tablas y dos secuencias idénticas**, con conteo/hash por tabla. `restore.json` conserva la comparación. La base temporal se retiró después; los archivos de respaldo se conservan fuera de Git.

Muestra puntual de consumo: contenedor de cotizaciones 68,67 MiB de su límite de 384 MiB. No es prueba de capacidad multiusuario ni benchmark. No se creó un segundo servidor PostgreSQL ni se recrearon servicios de informes. Compartir servidor comparte su disponibilidad; detener PostgreSQL afecta ambos módulos.

## Dependencias y límites

El registro npm reportó avisos para @fastify/static 8.3.0. Se actualizó a **10.1.7**, compatible con Fastify 5 según su documentación oficial. Consulta final `npm audit --omit=dev`: **cero avisos conocidos** (`npm-audit-final.json`). Esto no acredita una auditoría completa ni ausencia de vulnerabilidades desconocidas.

La revisión automática de permisos rechazó una cuenta administrativa temporal en la base de trabajo y una consulta de permisos sobre la base de informes. Se evitó esa intervención y se validó la UI en la base desechable ya autorizada. No queda una cuenta temporal habilitada en trabajo. No se afirma una prueba de lectura denegada de las tablas de informes; sí se comprobaron las bases/roles separados y la ausencia de privilegios administrativos de sus roles.

La entrada por WhatsApp/correo/portal es manual en esta base. Adjuntar PDF o imagen conserva el archivo, sin OCR ni extracción automática. Contratos y validador de propuestas LLM disponibles; ningún modelo externo conectado. No hay envío a proveedores, ERP, compra ni despliegue público. La protección actual corresponde al piloto local; HTTPS y revisión operativa son requisitos de una futura publicación.
