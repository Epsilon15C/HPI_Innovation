# 046 · Renombrar a 1. Información general y mover Imagen de llegada a 2. Componentes evaluados

R183 · 09-11-2026 · America/Lima. Solicitud directa del usuario para:
1. Renombrar la sección y pestaña **1. Datos generales** a **1. Información general**.
2. Trasladar el bloque **Imagen de llegada** (comentario y fotografía de recepción) al inicio de la sección **2. Componentes evaluados**.

## 1. Interfaz y navegación por pestañas

- **IG01 (Pestaña y título de Información general):**
  - En [EvaluationFormView](frontend/src/components/EvaluationFormView.tsx), la primera pestaña se rotula `1. Información general`.
  - El título de acordeón de la sección `sectionTitles.generales` se actualiza a `1. Información general`.
  - En [EvaluationStepper](frontend/src/components/EvaluationStepper.tsx), el paso 1 se titula `Información General` con etiqueta `PASO 1 · Información General`.
- **IG02 (Ubicación de Imagen de llegada en Componentes evaluados):**
  - En [EvaluationFormView](frontend/src/components/EvaluationFormView.tsx), el bloque completo de `Imagen de llegada` (encabezado con distintivo de estado, `recepcionComentario` y contenedor de `recepcionFoto` con carga, cambio, eliminación y controles de orientación `PhotoPresentation`) se retira de la pestaña `generales` y se coloca al comienzo de la pestaña `componentes`, inmediatamente antes de la barra de herramientas de componentes dinámicos.
  - La sección `generales` conserva en orden descendente: `GeneralHeaderFields` (cabecera de orden y cliente), `EquipmentPicker` (equipos registrados), `Datos del componente hidráulico` y `Datos de la máquina / equipo`.

## 2. Validación de pendientes y resúmenes

- **IG03 (Requisitos de Información general):**
  - En [hpiRules.ts](frontend/src/utils/hpiRules.ts), `generalStepProgress(r)` evalúa los 11 campos de cabecera, componente y máquina (`/^[1-3]\./`): 3 de orden/cliente, 5 de componente hidráulico y 3 de máquina (`total: 11`, `filled: 11 - missing.length`, `complete: missing.length === 0`).
  - `formStepSummary(r, 'generales')` resume: OT, cliente, datos del componente hidráulico y máquina.
- **IG04 (Requisitos de Componentes evaluados con Imagen de llegada):**
  - En [hpiRules.ts](frontend/src/utils/hpiRules.ts), `formStepProgress(r, 'componentes')` incluye la fotografía de llegada obligatoria `4. Recepción: Fotografía obligatoria...` (`/^4\./`) junto con los requisitos de componentes dinámicos (`/^5\./` o `(#`).
  - `formStepSummary(r, 'componentes')` resume el estado de la foto de recepción (`Foto de llegada cargada` / `Foto de llegada pendiente`), el número de componentes y el total de fotos registradas.
  - `getDetailedMissingRequirements(report)` asigna el pendiente de recepción a `tab: 'componentes'`.

## 3. Compatibilidad de datos y exportación

- **IG05 (Inmutabilidad de datos y formato oficial):**
  - No altera propiedades JSON de `Evaluation`, esquema PostgreSQL ni la generación de documentos (hoja `cover:0` del informe físico oficial HPI-OP-F004 sigue renderizando la fotografía de llegada en carátula).
  - La selección de vista previa al enfocar el comentario o foto de recepción continúa apuntando a `cover:0`.
