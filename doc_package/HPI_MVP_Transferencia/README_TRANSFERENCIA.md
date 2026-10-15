# Paquete de transferencia — MVP de informes de evaluación HPI

**Fecha de corte:** 13 de octubre de 2026  
**Propósito:** trasladar el contexto funcional y técnico del proyecto a otra cuenta de ChatGPT sin perder las decisiones ya confirmadas.

## Cómo usar este paquete

1. Carga este ZIP en la nueva conversación de ChatGPT.
2. Adjunta también la plantilla oficial `PLANTILLA.docx` / HPI-OP-F004. Esa plantilla no está incluida en este paquete de transferencia actual y debe tratarse como fuente oficial.
3. Copia el contenido de `PROMPT_INICIO_NUEVA_CUENTA.md` como primer mensaje.
4. Pide que el asistente lea primero `CONTEXTO_MAESTRO_HPI.md`, `ESPECIFICACION_FUNCIONAL_TECNICA.md` y `ARQUITECTURA_AWS_PROPUESTA.md`.
5. Antes de desarrollar, pide que identifique decisiones confirmadas, pendientes y riesgos. No debe inventar campos, tolerancias ni reglas técnicas.

## Contenido

- `CONTEXTO_MAESTRO_HPI.md`: resumen consolidado del proyecto, historia de decisiones y estado.
- `ESPECIFICACION_FUNCIONAL_TECNICA.md`: alcance funcional, datos, flujo, permisos, documentos y aceptación.
- `ARQUITECTURA_AWS_PROPUESTA.md`: arquitectura inicial recomendada para AWS con TypeScript, React, HTML y CSS.
- `PLAN_DE_TRABAJO.md`: etapas de implementación y pruebas.
- `PROMPT_INICIO_NUEVA_CUENTA.md`: prompt listo para copiar y pegar.
- `Matriz_Maestra_HPI_v4.xlsx`: matriz maestra de campos, modelo de datos, decisiones y pasos.
- `Definicion_Tecnica_BD_Django_HPI_v3.md`: documento previo de reglas y decisiones. Sus decisiones funcionales siguen siendo relevantes, pero su propuesta Django debe considerarse histórica porque ahora se prefiere un stack TypeScript.
- `models_hpi_v3.py`: borrador de modelos Django histórico, incluido solo para trazabilidad. **No usar como implementación objetivo** salvo que se decida volver a Django.

## Advertencias

- No incluye credenciales, claves de AWS ni secretos.
- No es una aplicación implementada; es un paquete de contexto y especificación.
- La arquitectura AWS es una propuesta inicial que debe verificarse contra presupuesto, región, requisitos corporativos y capacidades disponibles.
- La plantilla oficial Word debe adjuntarse por separado y cotejarse visualmente antes de programar la generación de documentos.
