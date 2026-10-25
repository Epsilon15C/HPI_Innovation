# Estado — Cotizaciones inteligentes HPI

## Objetivo
Pedido vigente de Bryan, 24-10-2026, America/Lima: aplicativo independiente parecido al de informes, con carpeta propia, SDD/TDD y Docker. Gestionar cotizaciones por OT, ítems y proveedores; reunir comunicaciones y documentos, mostrar semáforos y cobertura gráfica y dar seguimiento a ventas con recordatorios. Investigar similares y preparar integración LLM con contratos tipados.

Ampliación del mismo pedido: logo/paleta HPI, usuarios/contraseñas/permisos, panel de administración, historial de entradas/resultados por usuario y servidor PostgreSQL compartido. Bryan eligió rama nueva en HPI_Innovation. No se cambia el aplicativo de informes.

## Pendientes y resultado de la base
- [x] Investigar Odoo, ERPNext, RFQ y contratos tipados; [fuentes y decisiones](modules/cotizaciones/docs/REFERENCIAS.md).
- [x] Instalar Specify 1.1.0 y skills SDD/TDD del módulo; [especificación](modules/cotizaciones/specs/001-base/spec.md), [plan](modules/cotizaciones/specs/001-base/plan.md) y [mapa R01–R13](modules/cotizaciones/specs/001-base/tasks.md).
- [x] Implementar OT/ítems/proveedores/solicitudes, respuestas y adjuntos originales, ofertas por fuente, matriz con semáforos, agenda, borradores y versiones históricas.
- [x] Implementar cuentas admin/ventas/lectura, scrypt con sal, cambio inicial obligatorio, sesiones opacas y revocación, bloqueo temporal y panel de usuarios.
- [x] Reutilizar servidor PostgreSQL existente con base y rol exclusivos. Trabajo `hpi_quotes`; pruebas `hpi_quotes_test`, con rol distinto. Sin segundo servidor PostgreSQL.
- [x] Validar 13 pruebas de dominio/contraseñas, 18 comprobaciones de integración desde esquema vacío y recorrido de navegador de OT a ítem cotizado/100 %. Corregida regresión visual de fechas. [Validación y límites](modules/cotizaciones/docs/VALIDACION.md).
- [x] Generar respaldos privados; restauración de prueba con nueve tablas/dos secuencias idénticas. Retirar contenedor/base temporales de QA.
- [x] Documentar adaptadores estándar y validación Zod de propuestas LLM; sin envío ni conexión externa.
- [x] Publicar y verificar [rama `codex/cotizaciones-inteligentes`](https://github.com/Epsilon15C/HPI_Innovation/tree/codex/cotizaciones-inteligentes) en el repositorio privado HPI_Innovation. Commit de implementación `f85232ffdf6eef0dce158bac83f77f889ccd410e` idéntico al remoto. Sin fusión ni despliegue externo.

## Siguientes integraciones del pedido, aún sin activar
- [ ] Bryan cambia su clave inicial y designa cuentas/responsables; revisar visualmente escritorio ancho y teléfono de 391 px (la revisión real actual fue a 622 px).
- [ ] Facilitar muestra y acceso autorizado de WhatsApp/correo/portales para implementar conectores reales, firmas/webhooks y reglas de envío.
- [ ] Elegir proveedor/modelo y criterios de extracción/equivalencia para OCR/LLM, conservando fuente y revisión humana.
- [ ] Cerrar contrato SOL/OT con informes y ERP antes de conectar sus datos.

## Último avance
Implementado y validado localmente en http://localhost:5180. Checkout independiente basado en main `99566182fdf9cabc40db864fbe642e32429ced9c`; rama `codex/cotizaciones-inteligentes`. Código del módulo en `modules/cotizaciones`; único estado en esta raíz Git. [Guía de uso](modules/cotizaciones/README.md). Espacios trabajo/demo vacíos, cuenta inicial bryan con cambio obligatorio; clave privada en `modules/cotizaciones/.local/acceso-inicial.txt`. Un contenedor adicional: muestra de 68,67 MiB, no medición de capacidad. Historial PostgreSQL con actor, entrada, resultado, fecha, snapshot y hash. Sin canales automáticos, LLM externo, ERP, compra ni despliegue público.

La revisión automática rechazó crear una cuenta administrativa temporal en trabajo; se completó la revisión en la base desechable con los usuarios de la suite. El contenedor de QA y su base de restauración ya se retiraron. No hay bloqueo para usar la base local. Fecha: 24-10-2026 23:38, America/Lima (UTC-05:00).

## Siguiente paso
Bryan puede iniciar sesión, cambiar la clave inicial y cargar el ejemplo en Demostración o registrar sus primeras OT en Mi trabajo. Siguiente incremento funcional: conectar un canal autorizado con muestra representativa y evaluar extracción bajo los contratos ya definidos.

## Frente Ejemplo completo y mejoras prácticas de UI/UX · 25-10-2026

Pedido vigente: abrir una OT con varios ítems/proveedores, respuestas parciales, semáforos y recordatorios; incorporar más mejoras de interfaz, colores, labels y funcionalidades prácticas. Este frente continúa la base anterior y no activa integraciones externas.

- [x] Especificar R14–R20 antes del código y mapear reglas, componentes y pruebas en [SDD 002](modules/cotizaciones/specs/002-seguimiento-ux/spec.md) y [tareas](modules/cotizaciones/specs/002-seguimiento-ux/tasks.md).
- [x] Mejorar semáforos con icono/texto, cantidades ofrecidas/requeridas/faltantes, filtros por estado/proveedor/búsqueda y vistas Matriz/Por ítem. Respuesta recibida y cotización completa se distinguen; tarjetas por proveedor muestran cobertura y próxima acción.
- [x] Añadir agenda filtrable por estado/responsable/búsqueda, fecha Lima y vencimiento relativo; completar/reprogramar/posponer un día/copiar seguimiento y acceso a conversación.
- [x] Preparar [ejemplo interactivo](http://localhost:5180/?ejemplo=1) sin credenciales ni cuentas adicionales: cuatro ítems/tres proveedores y canales, parcial explícito, revisión y sin respuesta, recordatorios vencido/programado/completado. Cambios durante la visita; no escribe en PostgreSQL ni envía mensajes. El espacio autenticado conserva persistencia.
- [x] TDD rojo de resúmenes/filtros/labels/vencimientos → 23 pruebas unitarias verdes. API/PG desechable: 19 comprobaciones verdes; URL de ejemplo no abre API privada. Build/Docker y estados/revisiones/hashes work/demo conservados.
- [x] Navegador real: filtro de revisión/proveedor, Matriz/Por ítem, faltante de tres bujes; respuesta/oferta nuevas llevaron cobertura 50 → 75 %; completar recordatorio cambió vencidos 1 → 0 y completados 1 → 2, con historial temporal. Escritorio 1280 × 720 sin desbordamiento global. [Evidencia y límites](modules/cotizaciones/docs/UIUX-002.md). Revisión real de 391 px sigue pendiente.
- [x] Publicar el incremento en la rama `codex/cotizaciones-inteligentes`; commit de implementación `83a1a3533db1a3baa83f55ad9b59da44f7f1cd92` idéntico en local y GitHub. Bundle Docker revisado en 5180, cero errores de ejecución asociados a esa dirección; servidor temporal 5182 cerrado.

Resultado: incremento implementado y validado localmente; servicio en 5180 y ejemplo en `/?ejemplo=1`. No hay usuario temporal de QA, cambio de contraseña personal, migración de datos, envío ni despliegue externo. Se conserva una sola base/rol de trabajo en el servidor PostgreSQL compartido. Fecha: 25-10-2026, America/Lima (UTC-05:00).

Siguiente acción: revisar el ejemplo mediante sus cinco accesos de recorrido y recoger ajustes de Bryan. Datos reales se registran desde el acceso autenticado; canales/LLM/ERP siguen según sus permisos y contratos. Estado único en esta raíz; rama codex/cotizaciones-inteligentes.
