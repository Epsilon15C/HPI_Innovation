# 001 · Base de cotizaciones por OT

Fuente: pedido de Bryan, 24-10-2026 America/Lima. SDD instalado mediante Specify 1.1.0, integración Codex/PowerShell. Alcance: aplicativo local independiente con persistencia y extensión tipada de canales/LLM.

## Flujo observable

Crear OT e ítems → asignar proveedores → registrar respuestas y evidencia → revisar ofertas por ítem → seguir faltantes con recordatorios. La interfaz mantiene cuatro vistas: Resumen, Cotizaciones, Bandeja y Seguimiento. Proveedores e integraciones se consultan aparte.

## Requisitos

- R01: OT con código único, cliente, responsable, fecha requerida; ítems con identidad propia, código, descripción, cantidad positiva y unidad. Proveedores con contacto y canal preferente. Duplicados devuelven 422.
- R02: una solicitud por OT/proveedor contiene ítems explícitos y plazo. Registrar emisión manual es distinto de enviar. Sin envío externo automático.
- R03: respuesta por solicitud, canal, texto literal y fecha. Adjuntos PDF, PNG, JPEG o TXT hasta 10 MiB: hash SHA-256, tamaño y vínculo a fuente; descarga autenticada. No afirmar OCR o lectura de una imagen cuando sólo se adjunta.
- R04: oferta por ítem solicitado: cantidad, precio unitario no negativo (cero es real), moneda PEN/USD/EUR, plazo, vencimiento, condición de impuestos, fuente y revisión técnica. Fuente debe pertenecer a la misma solicitud. Historial inmutable de revisiones; nunca reemplazar silenciosamente una oferta anterior.
- R05: celda verde sólo con oferta vigente, cantidad suficiente y equivalencia revisada. Amarillo: parcial o pendiente de revisión. Rojo: sin oferta/vencida; gris: no solicitado. Las alternativas no se suman. Cobertura OT cuenta ítems con al menos una celda verde, no suma ofertas ni monedas. Cantidad insuficiente no cubre una necesidad completa.
- R06: recordatorios internos por solicitud, responsable y vencimiento; completar/reprogramar persiste. Worker cada 30 segundos crea un aviso por recordatorio vencido, incluso con navegador cerrado; tras reinicio procesa vencidos. No enviar WhatsApp/correo ni crear automatizaciones Codex. Avisos y plazos visibles con etiquetas, no sólo color.
- R07: comandos validados con Zod, transacción PostgreSQL, revisión esperada 409 ante conflicto e idempotency key por comando. No perder cambios concurrentes; evento de auditoría por mutación. Espacios trabajo/demo separados.
- R08: sugerencia de extracción con esquema estricto e identidad de respuesta, ítems, valores anulables y evidencia literal. Validar referencias y citas; no aceptar ítem ajeno ni valor sin fuente. Adaptador LLM sustituible; la base permite revisar JSON tipado manualmente sin contactar modelos. La sugerencia no aprueba ni registra ofertas automáticamente.
- R09: interfaz en español con logo HPI, búsqueda, filtro por OT, matriz proveedor × ítem, porcentajes de cobertura y próxima acción. Formularios y errores claros, teclado y móvil. Exportación JSON del espacio actual y borrador de seguimiento copiables, siempre sin envío.
- R10: Docker Compose propio, puertos loopback, volumen PostgreSQL propio, healthchecks, usuario Node sin privilegios, acceso con contraseña local/sesión de ocho horas. Clave y fuentes fuera de imagen/Git. Integración SOL/informes sólo mediante contrato futuro, sin leer/modificar su DB.

## Aceptación y límites

- R11 (ampliación explícita 24-10): cuentas individuales admin/ventas/lectura, contraseñas scrypt con sal, cambio inicial obligatorio, sesiones opacas con vencimiento/revocación, bloqueo temporal por intentos y permisos en servidor. Panel para crear/desactivar cuentas y restablecer claves; cambio propio en perfil. No registrar claves en auditoría.
- R12 (ampliación explícita 24-10): reutilizar el servidor PostgreSQL existente de informes, con base `hpi_quotes` y rol propio sin privilegios administrativos. Pruebas en `hpi_quotes_test` con otro rol. Sin migraciones ni cambios de datos de informes. Historial por usuario: entrada original, resultado, fecha, versión y hash; snapshots JSONB por revisión y adjuntos con bytes/hash. Datos de demo y trabajo en espacios distintos.
- R13: rama `codex/cotizaciones-inteligentes` en `Epsilon15C/HPI_Innovation`, basada en main verificado; módulo en `modules/cotizaciones`. Raíz de trabajo `04-cotizaciones-inteligentes` con único ESTADO.md. Publicación de esta rama autorizada por Bryan; no fusionar ni desplegar.

Pruebas negativas para datos ajenos, ofertas parciales/cero/vencidas, duplicados, concurrencia/idempotencia y recordatorios sin duplicación. Prueba con PostgreSQL vacío desechable, persistencia tras reiniciar y respaldo/restauración; UI adaptable con flujo manual completo. Muestras sintéticas identificadas. OCR/LLM real, API WhatsApp/correo, ERP, compra y despliegue público siguen fuera de esta primera base y requieren acceso/criterio de aceptación propio. Vigencia al cierre del día en America/Lima; instantes de recordatorio normalizados a UTC.
