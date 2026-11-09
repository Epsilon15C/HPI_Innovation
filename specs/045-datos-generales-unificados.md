# 045 · Datos del componente y máquina dentro de 1. Datos generales (4 pestañas)

R182 · 09-11-2026 · America/Lima. Solicitud directa del usuario para incluir los bloques de **Datos del componente hidráulico** y **Datos de la máquina / equipo** dentro de la pestaña **1. Datos generales**, consolidando la captura de carátula en 4 pestañas. Reemplaza el reparto de 5 pestañas de R84 (`specs/015-captura-calendario-zoom.md`), manteniendo intactas las demás reglas de R84–R87 (OTRO manual en Marca/Modelo, textos frecuentes, zoom y calendario flotante).

## 1. Estructura de pestañas y orden de bloques

- **DG01 (Cuatro pestañas numeradas):** En [EvaluationFormView](frontend/src/components/EvaluationFormView.tsx) y [FormTab](frontend/src/types/hpi.ts):
  1. `generales`: **1. Datos generales**
  2. `componentes`: **2. Componentes evaluados (N)**
  3. `dimensiones`: **3. Control dimensional**
  4. `repuestos`: **4. Repuestos y cierre**
  Se retira la pestaña independiente **2. Datos del componente** (`equipo`).
- **DG02 (Orden exacto dentro de 1. Datos generales):** En orden descendente coincide con la composición visual de la hoja 1 (`cover:0`):
  1. **Datos generales de orden/cliente** (`GeneralHeaderFields`: Cliente/Razón Social, OT, Atención Sr., Fecha de evaluación, Referencia del cliente, N° Guía de remisión).
  2. Selector opcional **Equipos registrados** (`EquipmentPicker`) seguido del bloque **Datos del componente hidráulico** (encabezado `Datos del componente hidráulico` sin prefijo numérico `2.`, Tipo de cilindro, Número de etapas, Restablecer componentes, Descripción, Marca, Modelo, N° de serie, N° de parte, Horas estimadas de trabajo, Aplicación del componente).
  3. Bloque **Datos de la máquina / equipo** (Descripción, Marca, Modelo, N° de serie, Horómetro del equipo).
  4. Bloque **Imagen de llegada** (Comentario de llegada y fotografía de llegada `recepcionFoto` con controles `PhotoPresentation`).

## 2. Validación de progreso, resumen y compatibilidad

- **DG03 (Progreso de sección `generales`):** En [hpiRules.ts](frontend/src/utils/hpiRules.ts):
  - `generalStepProgress(r)` consolida todos los requisitos obligatorios de la carátula (`^[1-4]\.`): 3 de orden/cliente (`cliente`, `ot`, `fecha`), 5 de componente (`descripcion`, `modelo`, `marca`, `aplicacion`, `tipoCilindro`), 3 de máquina (`maquinaDescripcion`, `maquinaModelo`, `maquinaMarca`) y 1 fotografía de llegada (`recepcionFoto?.dataUrl`); `total: 12`, `filled: 12 - missing.length`, `complete: missing.length === 0`.
  - `formStepProgress(r, 'generales')` usa `generalStepProgress(r).missing` y apunta `next: 'componentes'` (y `'componentes' -> 'dimensiones' -> 'repuestos' -> null`), manteniendo `automatic: false`.
  - `formStepSummary(r, 'generales')` resume OT, cliente, componente, máquina y estado de foto de llegada.
  - `getDetailedMissingRequirements(report)` recorre `(['generales', 'componentes', 'dimensiones', 'repuestos'] as const)`, asignando todos los pendientes `1.`–`4.` a `tab: 'generales'`.
- **DG04 (Indicadores y vista previa):**
  - [EvaluationStepper](frontend/src/components/EvaluationStepper.tsx) cuenta `missingGenerales` con `m.tab === 'generales'`.
  - [ReportPagesPreview](frontend/src/components/ReportPagesPreview.tsx) conserva el seguimiento a `'cover:0'` cuando `activeSection === 'generales'`.
- **DG05 (Integridad de datos y exportación):** No modifica propiedades JSON de `Evaluation`, esquema PostgreSQL, PDF/preview ni exportación Word; todos los borradores y reportes persistidos conservan sus datos intactos.
