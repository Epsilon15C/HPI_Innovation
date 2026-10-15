# Contexto maestro del proyecto HPI

## 1. Objetivo

Construir un MVP web multiusuario para crear, revisar, aprobar y emitir informes de evaluación de cilindros hidráulicos de HPI. Los informes deben respetar la plantilla oficial HPI-OP-F004 y generarse en DOCX y PDF.

El sistema debe preservar la trazabilidad de las evaluaciones y de cada emisión, con permisos por rol, auditoría y almacenamiento privado.

## 2. Decisiones confirmadas por HPI

1. **CIL** es un código interno asignado por HPI. No equivale automáticamente al número de serie. Guardarlo como texto para preservar ceros iniciales y formato.
2. **Código visible de evaluación:** `EV-0001`, `EV-0002`, etc. El correlativo es global, único, no se reinicia por año y los números asignados no se reutilizan. Puede haber saltos; el ancho mínimo es de cuatro dígitos y no debe existir un límite funcional en 9999.
3. **Identidad de evaluación:** una OT + CIL normalizado identifica una evaluación actualizable. Si el mismo cilindro vuelve a inspección bajo la misma OT, se actualiza la evaluación existente y se conserva historial; no se crea una nueva evaluación.
4. **Roles:** el Evaluador realiza la evaluación; el Revisor revisa y es el único que puede aprobar.
5. **Emisión:** Evaluador o Revisor pueden generar DOCX/PDF después de la aprobación vigente.
6. **Reapertura:** Evaluador o Revisor pueden reabrir una evaluación con motivo obligatorio. La aprobación anterior deja de ser válida para la nueva versión; debe repetirse la revisión y aprobación antes de emitir nuevamente.
7. **Documentos emitidos:** cada emisión es un artefacto inmutable. No sobrescribir un DOCX/PDF anterior. Registrar como mínimo evaluación, revisión, formato, fecha/hora, usuario emisor, versión de plantilla, clave de almacenamiento y hash SHA-256.
8. **Plantilla:** HPI-OP-F004 es la plantilla base aprobada. No cambiar estructura, texto, campos o firmas sin autorización.
9. **Mediciones:** dimensiones en mm o pulgadas. Presión en psi solo si existe un campo de presión en la plantilla aprobada.
10. **Tolerancias:** no se registran en el informe del MVP y no se implementa evaluación automática de conformidad dimensional. No inventar nominales, tolerancias, criterios de aceptación ni conclusiones técnicas.
11. **Infraestructura elegida para el primer MVP:** AWS.
12. **Stack preferido por el usuario:** TypeScript, CSS, HTML y React; Node.js si es necesario. La propuesta es utilizar TypeScript también en el backend para un stack coherente, sujeto a validar necesidades de generación de documentos y operación en AWS.

## 3. Decisiones históricas que ya cambiaron

- En una etapa previa se exploró Django/Python y BanaHosting compartido. El usuario ahora planea desplegar el primer MVP en AWS y usar TypeScript/React.
- Los documentos Django se conservan como referencia histórica de reglas y conceptos; no deben asumirse como la arquitectura vigente.
- La arquitectura AWS concreta aún no ha sido aprobada ni desplegada.

## 4. Pendientes funcionales relevantes

1. Confirmar si los números de OT pueden repetirse entre sistemas, empresas o sedes. Si es posible, definir el ámbito de unicidad de OT (por ejemplo, sistema de origen + número).
2. Cerrar campos obligatorios por estado: borrador, envío a revisión, aprobación y emisión.
3. Validar cada etiqueta y ubicación dimensional contra la plantilla oficial Word.
4. Confirmar si la plantilla HPI-OP-F004 incluye un campo de presión; no agregar uno si no existe.
5. Designar administradores de usuarios, roles y catálogos.
6. Definir retención documental, política de borrado y responsables de recuperación.
7. Definir quién controla versiones y aprueba cambios de la plantilla oficial.
8. Confirmar región AWS, presupuesto mensual, ambiente y política corporativa de identidad/seguridad.
9. Definir si el MVP requiere integración con sistemas HPI existentes (ERP/OT, clientes, usuarios); no asumir integraciones.

## 5. Estado real del trabajo

- Existe una matriz maestra de campos y decisiones: `Matriz_Maestra_HPI_v4.xlsx`.
- Existe una definición técnica previa: `Definicion_Tecnica_BD_Django_HPI_v3.md`. La parte funcional es relevante; la elección Django no está vigente.
- Existe un borrador de modelos Django `models_hpi_v3.py`, pero no es código de producción y no debe ser usado como backend objetivo sin una decisión explícita.
- No hay evidencia de una aplicación web ya construida, migraciones de base de datos ejecutadas, infraestructura AWS desplegada, pipelines CI/CD ni generación DOCX/PDF funcionando.
- La plantilla oficial Word fue compartida en una conversación anterior como `PLANTILLA.docx`, pero no está incluida en este ZIP. Adjuntarla por separado en la nueva cuenta.
- No se debe afirmar que nada está desplegado ni implementado salvo que el usuario proporcione evidencia nueva.

## 6. Principios de trabajo para el asistente nuevo

- Responder en español.
- Distinguir explícitamente hechos confirmados, propuestas técnicas y pendientes.
- No inventar datos de la plantilla, tolerancias, campos o criterios de evaluación.
- Trabajar por entregables pequeños y verificables.
- Producir archivos descargables cuando sean útiles (Markdown, XLSX, DOCX, código, diagramas), manteniendo versiones y changelog.
- Antes de generar código de producción, cerrar arquitectura, esquema de datos, autorización y manejo de documentos.
- Aplicar autorización en backend, no solo ocultar controles en la interfaz.
- Evitar sobreingeniería: priorizar un MVP seguro, mantenible y de costo controlado.
