# Plan — Cotizaciones inteligentes

Resultado: ventas consulta qué falta cotizar por OT, quién respondió, qué ítems cubre cada proveedor y qué acción debe realizar.

1. Especificar entidades, fuentes, estados y aceptación; investigar Odoo, ERPNext y RFQ.
2. Instalar SDD/TDD en esta carpeta y ejecutar pruebas rojas de las reglas.
3. Implementar TypeScript, React, Fastify, PostgreSQL y Docker Compose independientes.
4. Validar persistencia, conflictos, adjuntos, semáforos, recordatorios y flujo del navegador.
5. Entregar panel local y contratos de integración para canales y extracción LLM.

Primera base: gestión manual trazable de OT/ítems/proveedores/solicitudes/respuestas/ofertas, evidencia original, matriz visual, recordatorios internos persistidos y borradores de seguimiento. No hay credenciales autorizadas de WhatsApp, correo o LLM; esos conectores requieren acceso y validación posterior. La clasificación automática prepara propuestas, no aprobación técnica. No se modifica el sistema de informes.

Datos pendientes: responsables y roles empresariales; buzones/canales autorizados; muestra de conversaciones/PDF; criterios de equivalencia, impuestos y monedas; contrato de integración SOL. El trabajo independiente continúa con ejemplos sintéticos. Sin plazo ni presupuesto comprometidos.

Ampliación implementada del 24-10-2026: logo y paleta HPI; cuentas individuales admin/ventas/lectura y panel; historial con entrada/resultado/versiones por usuario; base/rol propios en el PostgreSQL existente para evitar otro servidor. Checkout independiente de HPI_Innovation, rama codex/cotizaciones-inteligentes basada en main, código en modules/cotizaciones. Las decisiones comerciales de los otros proyectos se conservan.

La base local está implementada y validada con los límites de [VALIDACION.md](modules/cotizaciones/docs/VALIDACION.md). SDD y TDD: [contrato](modules/cotizaciones/specs/001-base/spec.md), [plan técnico](modules/cotizaciones/specs/001-base/plan.md) y [mapa de requisitos/pruebas](modules/cotizaciones/specs/001-base/tasks.md). Los conectores/LLM externos son la etapa siguiente; el primer uso manual ya puede realizarse sin ellos.

Ampliación vigente: [SDD 003](modules/cotizaciones/specs/003-ingesta-multimodal/plan.md) cubre el flujo multimodal completo con OCR, transcripción y modelo local, tabla estandarizada, revisión y volumen de cientos de ítems. Implementado y validado por capas según [evidencia actual](modules/cotizaciones/docs/MULTIMODAL-003.md); ASR turbo y pantalla de 391 px comprobados con muestras sintéticas. La clasificación negativa y el PDF de dos páginas ya pasaron con contrato 1.1/prompt 1.5; la escala de 500 líneas sin tabla falló en el segundo bloque por timeouts y salida truncada. Se conservan fuente, ejecución y llamadas. La corrección de hoja/fila en tablas pasó rojo/verde y pipeline real; falta resolver el volumen de salida del modelo y terminar las 500. La [auditoría R21–R34](modules/cotizaciones/docs/ACEPTACION-003.md) distingue comprobado y pendiente, incluido PDF de dos páginas y regresión final. El [incremento UI/UX 004](modules/cotizaciones/specs/004-operacion-ux/plan.md) atiende prioridades, etiquetas y herramientas de operación; no sustituye el objetivo multimodal.
