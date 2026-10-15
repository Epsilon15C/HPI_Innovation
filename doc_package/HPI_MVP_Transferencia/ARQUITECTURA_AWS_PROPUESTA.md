# Arquitectura AWS propuesta para el primer MVP HPI

**Estado:** propuesta inicial para evaluar, no decisión desplegada ni presupuesto aprobado.

## 1. Principio

Mantener el stack principal en TypeScript:
- Frontend: React + TypeScript + HTML semántico + CSS.
- Backend: Node.js + TypeScript.
- API: REST inicialmente, salvo que exista una razón clara para otra opción.
- Base de datos relacional: PostgreSQL administrado.
- Documentos/evidencias: Amazon S3 privado.

La elección final debe considerar generación DOCX/PDF, presupuesto, seguridad y conocimientos del equipo.

## 2. Arquitectura de referencia

### Frontend
- React + TypeScript (por ejemplo, Vite).
- Hospedaje estático con Amazon S3 + CloudFront o AWS Amplify Hosting.
- No incluir secretos ni lógica de autorización crítica en el navegador.
- Formularios con validación de experiencia de usuario, replicada siempre en backend.

### Identidad
- Evaluar Amazon Cognito para autenticación y gestión de sesiones.
- Modelar roles de aplicación `Evaluador`, `Revisor` y `Administrador`.
- No confiar únicamente en grupos/claims del frontend; el backend debe comprobar permisos en cada operación.
- Confirmar si HPI requiere SSO corporativo o MFA antes de cerrar proveedor de identidad.

### Backend
- Node.js + TypeScript, con NestJS o Fastify/Express. Para un proyecto multiusuario con módulos y permisos claros, NestJS es una opción razonable; no es obligatorio.
- Despliegue inicial recomendado para evaluar: AWS App Runner si encaja con la región, red y requisitos operativos; alternativa: ECS Fargate para mayor control. Confirmar disponibilidad y costos antes de elegir.
- API separada del frontend.
- Generación documental como módulo/servicio backend; si requiere procesos pesados, ejecutar mediante una tarea asíncrona controlada.

### Datos
- Amazon RDS for PostgreSQL (o Aurora PostgreSQL si se justifica por necesidades/costo; evitar sobredimensionar en MVP).
- Restricciones únicas en base de datos.
- Transacciones para asignar EV, aprobar, reabrir y registrar emisión.
- Copias de seguridad automáticas y prueba de restauración.
- Considerar RDS Proxy solo si conexiones/concurrencia lo justifican.

### Archivos
- Amazon S3 con bloqueo de acceso público.
- Prefijos por entorno y claves opacas; no poner datos personales en la URL.
- Cifrado en reposo y TLS en tránsito.
- Para descargas, autorizar primero en backend y emitir una URL prefirmada corta o transmitir el archivo desde el backend.
- Versionado de objeto o artefactos con nombres/versiones no sobrescribibles.
- Guardar SHA-256 y metadatos en base de datos.
- Fotos y documentos también deben respetar permisos y política de retención.

### PDF y DOCX
- Mantener DOCX como salida nativa de plantilla y convertir a PDF en backend.
- Hacer una prueba de concepto temprana: fuente de la plantilla, tablas, encabezados, pies, saltos de página, imágenes, tipografías y firmas.
- Opciones a evaluar: LibreOffice headless empaquetado en contenedor/tarea ECS Fargate, o un servicio de conversión autorizado. No seleccionar hasta comprobar fidelidad, licencias, dependencias, tiempos y costo.
- No depender de que el hosting estático genere PDF.
- Registrar errores de conversión y permitir reintentos sin duplicar emisiones lógicas.

### Operación y seguridad
- AWS Secrets Manager para secretos.
- CloudWatch para logs/métricas/alertas.
- AWS CloudTrail para auditoría de actividad de la cuenta.
- IAM con mínimo privilegio; separar roles de despliegue y ejecución.
- TLS con ACM donde aplique.
- WAF solo si la exposición y el riesgo lo justifican; no convertirlo en requisito innecesario sin evaluación.
- Infraestructura como código (AWS CDK con TypeScript o Terraform). CDK puede encajar con el stack TypeScript.
- CI/CD con pruebas y despliegue controlado; secretos gestionados por el pipeline.
- Ambientes separados. Para reducir costo inicial, puede empezarse con desarrollo y pruebas controladas, pero no compartir credenciales ni datos reales innecesariamente.

## 3. Flujo técnico de emisión sugerido

1. Backend comprueba que la evaluación está aprobada y que la aprobación corresponde a la revisión actual.
2. Crea/recupera un snapshot inmutable del contenido aprobado.
3. Genera DOCX desde una copia de la plantilla versionada.
4. Convierte a PDF con el método seleccionado.
5. Valida que ambos artefactos existen y pasan controles básicos; ejecutar pruebas de fidelidad en pruebas/UAT.
6. Calcula SHA-256 de cada archivo.
7. Guarda los artefactos en S3 privado con clave versionada/no sobrescribible.
8. Registra metadatos en una transacción consistente y marca la emisión.
9. Si falla una etapa, no declarar la emisión completa; registrar estado de error y permitir reintento idempotente.

Definir cuidadosamente la consistencia entre S3 y la base de datos: no existe una transacción ACID única entre ambos servicios. Usar estados de trabajo (`pending`, `completed`, `failed`) y compensación/reintento para evitar registros falsos de emisión.

## 4. Correlativo EV global

- Crear una secuencia nativa PostgreSQL o tabla contador con bloqueo transaccional.
- Asignar el número en backend; nunca desde React.
- Restricción `UNIQUE` sobre el código EV en base de datos.
- No usar `MAX()+1`.
- No reiniciar por año ni reutilizar números.
- Los huecos son aceptables si un número fue reservado y la operación falló.

## 5. Entidades mínimas sugeridas

`User/Profile`, `WorkOrder`, `Evaluation`, `EvaluationRevision`, `Finding`, `Measurement`, `PartLine`, `WorkScopeLine`, `PhotoEvidence`, `GeneratedDocument`, `ReviewEvent`, `AuditEvent`, y catálogos aprobados por HPI.

No construir todos los catálogos por adelantado sin validar qué campos existen en la plantilla y qué necesita realmente el flujo.

## 6. Orden de decisión técnica

1. Confirmar región AWS, presupuesto y requisitos de acceso corporativo.
2. Crear prueba de concepto para DOCX/PDF con la plantilla oficial.
3. Elegir App Runner vs ECS Fargate según requisitos de red, tareas, operación y costos.
4. Elegir Cognito vs identidad corporativa existente.
5. Definir esquema de datos y migraciones.
6. Implementar controles de acceso y auditoría.
7. Implementar generación y almacenamiento privado.
8. Probar carga/concurrencia, seguridad, backups y restauración.

## 7. No hacer todavía

- No desplegar producción antes de probar fidelidad del DOCX/PDF.
- No guardar archivos en S3 público.
- No permitir que el frontend decida si un usuario puede aprobar.
- No implementar tolerancias o reglas dimensionales automáticas.
- No inventar nombres de campos del Word oficial.
- No dar por aprobada esta arquitectura hasta contrastar presupuesto, región y restricciones de HPI.
