# HPI — Registro de Decisiones y Changelog (Frontend MVP)

**Proyecto:** Automatización de Elaboración de Informes Técnicos de Cilindros Hidráulicos  
**Fecha de actualización:** 14 de octubre de 2026

---

## 1. Decisiones Confirmadas (Vigentes)

- **D-HPI-027 (Acceso sin login):** La interfaz MVP no requiere inicio de sesión ni administración de usuarios. Todas las personas con acceso a la aplicación poseen idénticos privilegios de consulta, creación, edición, envío a revisión, aprobación, emisión y reapertura.
- **D-HPI-028 (Fotografía en Recepción Obligatoria):** Para enviar una evaluación a revisión, es obligatorio cargar al menos 1 fotografía que documente el ingreso del cilindro a planta.
- **D-HPI-029 (Columnas de la Tabla de Repuestos):** Se ratifica que la tabla de repuestos requeridos contiene exclusivamente los cuatro campos oficiales: `ITEM`, `DESCRIPCIÓN`, `N/P` y `CANT.`, requiriéndose al menos 1 ítem con descripción para enviar a revisión.
- **D-HPI-030 (Estrategia del Generador Documental):** En esta etapa de desarrollo local se mantiene el script generador de Python 3.11 (`generate_report.py`) invocado por el backend Fastify a través de `docGenService`. La migración a una solución 100% nativa Node.js / TypeScript queda programada para el despliegue final en producción en AWS.
- **D-HPI-020 (Secuencia Atómica EV):** Número correlativo global `EV-0001`, generado de forma transaccional mediante la secuencia de PostgreSQL `evaluation_ev_seq`, sin reinicios, no reutilizable y nunca usando `MAX()+1`.
- **D-HPI-023 (Guardado de borradores):** Los borradores pueden guardarse con campos incompletos o totalmente vacíos.
- **D-HPI-024 (Validaciones de envío a revisión):** Para cambiar de `Borrador` a `En revisión` se exigen: Sección 1 (cliente, OT, CIL, fecha), Sección 2 (componente), Sección 3 (máquina), Sección 4 (foto obligatoria de recepción), 5 bloques de componentes con 2–6 fotos en 2 columnas, mínimo 1 repuesto, 1 trabajo y 1 conclusión.
- **D-HPI-025 (Aprobación y Emisión):** Aprobación abierta a cualquier usuario con acceso si cumple requisitos y cuenta con la pareja documental (DOCX + PDF). La emisión genera un registro inmutable.
- **D-HPI-026 (Reapertura motivada):** Cualquier modificación posterior a una aprobación exige reapertura con motivo obligatorio, generando una nueva revisión (ej. R02) e invalidando la aprobación vigente. Las emisiones históricas no se sobrescriben.
- **D-HPI-Plantilla:** Formato oficial `HPI-OP-F004` con firmas fijas originales intactas (las firmas fijas no equivalen a aprobación digital). Tipografía Arial 10 para datos variables.
- **D-HPI-Dimensiones:** Casillas independientes por componente. Sin cálculo automático de tolerancias ni conformidad automática.
- **D-HPI-Word:** El archivo Word descargable es exclusivamente para ajustes de maquetación y formato (saltos de página, encuadres). Los datos técnicos se modifican siempre dentro de la aplicación.
- **D-HPI-CIL:** CIL se conserva como texto. Normalización: eliminación de espacios extremos (`trim`) e insensibilidad a mayúsculas/minúsculas, preservando ceros a la izquierda, guiones y espacios intermedios.

---

## 2. Propuestas Técnicas (Pendientes de Aprobación Formal)

- Despliegue en AWS São Paulo (`sa-east-1`) con presupuesto objetivo $<$ US$50/mes.
- Mitigación de seguridad perimetral (VPN corporativa / IP estática) para proteger el sistema sin login antes de usar datos reales.
- Motor definitivo de generación DOCX/PDF en producción (Node.js vs servicio Python).

---

## 3. Puntos Pendientes por Ratificar

1. Ratificación expresa de si 1 comentario y 1 recomendación son estrictamente obligatorios por cada uno de los 5 componentes (mantenido como supuesto de trabajo).
2. Momento exacto de asignación del correlativo EV en borradores que aún no cuentan con OT/CIL.
3. Definición del perímetro de red interno para restringir la URL del sistema.

---

## 4. Changelog

### Versión 0.8.1 (15/10/2026) — Componente Oficial "Sellos y repuestos" en Familia Principales
- **Adición de "Sellos y repuestos" a la Familia Principales:**
  - Se incorporó `Sellos y repuestos` al catálogo oficial dentro de la categoría `Principales`, correspondiente a la sección oficial 5.5 de la plantilla HPI-OP-F004.
  - En esta sección se documentan fotográficamente los sellos desmontados, empaquetaduras, pernos, conectores, tapones y accesorios de desgaste.
- **Ajuste de Presets Automáticos (`generarPresetComponentes`):**
  - Para `Cilindro hidráulico simple`, el 5° componente por defecto ahora es `Sellos y repuestos` (con pill de categoría `Principales`).
  - Se mantiene disponible `Kit de sellos` en el catálogo bajo la categoría `Sellado` para adición opcional o específica.
- **Compatibilidad y Migración Automática (`migrateEvaluation`):**
  - Los borradores existentes en el navegador actualizan automáticamente el antiguo `Kit de sellos` a `Sellos y repuestos` (`Principales`).
  - `automationEngine.ts` amplió sus zonas de inspección para cubrir pernos, tapones, accesorios y repuestos desmontados.

### Versión 0.8.0 (15/10/2026) — Simplificación Definitiva: Identificador Único Universal (EV-XXXX)
- **Separación de Identidad Técnica vs Datos del Negocio:**
  - Cada evaluación se crea con su propio identificador soberano e inmutable: **`EV-0001`**, **`EV-0002`**, etc.
  - La Orden de Trabajo (OT) pasa a ser un dato informativo editable libremente sin riesgo de colisión ni bloqueos.
  - Si un técnico comete un error de tipeo en la OT (ej: escribió `2044` en lugar de `2045`), simplemente lo corrige sin impedimentos.
  - Si un cliente ingresa múltiples cilindros en una misma OT, el sistema permite crear tantas evaluaciones como cilindros haya (ej. EV-0005 y EV-0006 bajo la misma OT 2045).
- **Eliminación Total del Concepto CIL:**
  - Se eliminó la restricción artificial `uq_evaluation_ot_cil` tanto en frontend como en base de datos PostgreSQL.
  - Se retiró la columna CIL de la tabla principal de evaluaciones (`EvaluationsTable.tsx`), reemplazándola por `TIPO / COMPONENTE`.
  - El formulario de [1. Datos generales (HPI-OP-F004)](file:///c:/Users/dibujante/Documents/1.DEV/1.PROYECTOS/3.%20PROYECTOS_PRODUCCION/2.AUTOM.%20ELABORACION%20INFORMES/2.%20APP%20WEB/frontend/src/components/EvaluationFormView.tsx) queda con los 6 campos limpios idénticos al formato físico oficial.
- **Migración SQL Creada:** `backend/sql/02_drop_cil_unique_constraint.sql`.

### Versión 0.7.2 (15/10/2026) — Auto-generación Transparente de CIL y Normalización de OT
- **Auto-generación de CIL en Segundo Plano (D-HPI-CIL Transparente):**
  - El sistema asigna automáticamente `CIL-01` por defecto a todo borrador.
  - Al ingresar o modificar la OT (ej: `2045`), el sistema detecta si ya existen cilindros evaluados bajo esa misma OT:
    - Primer cilindro $\rightarrow$ `CIL-01`.
    - Segundo cilindro bajo la misma OT $\rightarrow$ `CIL-02`.
    - Tercer cilindro $\rightarrow$ `CIL-03`, etc.
  - El evaluador **no tiene que escribirlo ni preocuparse por él**: se eliminó la casilla editable de CIL de la cuadrícula de Datos Generales.
  - La sección muestra un badge informativo sutil en la cabecera: `Identificador único: OT 2045 · CIL-01 (Autogenerado)`.
- **Estandarización y Normalización Inteligente de OT (`normalizeOt`):**
  - Diseñado para máxima agilidad en taller: el técnico puede ingresar únicamente los 4 dígitos (ej: `2045`) o usar prefijos (`OT-2045`, `OT 2045`).
  - La función `normalizeOt` limpia y extrae el correlativo limpio (`2045`), previniendo colisiones o duplicados accidentales.
  - El formato oficial HPI-OP-F004 (Tabla 0) imprime limpiamente `OT: 2045` sin redundancias de prefijo.
- **Sincronización Total Frontend & Backend:**
  - Lógica implementada de forma gemela en el frontend (`hpiRules.ts`) y en el backend Fastify/PostgreSQL (`cilNormalizer.ts` y `evaluationRoutes.ts`).

### Versión 0.7.1 (15/10/2026) — Optimización del Flujo del Evaluador (Eliminación de Ficha Técnica Innecesaria)
- **Eliminación de Ficha Técnica por Pieza:** Se removieron los campos irrelevantes para el taller (`Estado general`, `N° de parte`, `Material`, `Cantidad`) y el pill de estado en color, eliminando pasos redundantes y alineando el formulario al proceso real del informe manual.
- **Enfoque Directo en Evaluación Técnica:** Al desplegar la tarjeta de cada componente, el evaluador interactúa de inmediato con lo que genera valor:
  1. Fotografías reales del componente (2 a 6 fotos).
  2. Asistente de Matriz Maestra HPI v4 (Zona $\rightarrow$ Hallazgo $\rightarrow$ Severidad $\rightarrow$ Extensión $\rightarrow$ Redacción oficial).
  3. Comentarios y Observaciones técnicas (editables).
  4. Recomendaciones técnicas oficiales (editables).
- **Diseño Limpio:** Tarjetas con borde neutro `#cbd5e1` sin sobrecarga visual.

### Versión 0.7.0 (15/10/2026) — Componentes Evaluados Dinámicos y Soporte Multi-Etapa (Fase 2 Directa)
- **Implementación del Modelo Maestro (CONTEXTO 1.md, puntos 5, 8, 9 y 31):**
  - Superada la limitación de los 5 componentes fijos rígidos.
  - Clasificación de arquitectura en Datos Generales (Bloque 3): `tipoCilindro` (*Simple*, *Telescópico / multietapa*, *Neumático*, *Especial*) y `numeroEtapas`.
  - Generador de presets inteligentes (`generarPresetComponentes`): auto-crea la estructura recomendada para cilindros de 1, 2, 3 o más etapas (ej. Camisa base, Cuerpos intermedios Etapa 1 a N, Tapas de cuerpo, Vástago, etc.).
- **Catálogo Maestro de Componentes Evaluables (`hpiRules.ts`):**
  - 28 tipos de piezas organizadas en 5 categorías oficiales: *Principales*, *Intermedios*, *Mecánicos*, *Conexiones* y *Sellado*.
  - Selector interactivo modal con filtro por categoría y posicionamiento libre (ej. "Etapa 2", "Posterior", "Ojo de anclaje").
  - Botón de duplicar componente (`Copy`) y eliminar con confirmación.
- **Lista Dinámica con Acordeón en el Formulario (`EvaluationFormView.tsx`):**
  - Tarjetas de acordeón expandibles/plegables con pill de estado general (Conforme, Con observaciones, No conforme, etc.).
  - Ficha técnica completa por pieza: Estado general, Posición, P/N, Material y Cantidad.
  - Cuadrícula fotográfica independiente (2 a 6 fotos por componente con compresión a 900px).
  - Asistente de Matriz Maestra HPI v4 adaptado al tipo y posición de cada pieza para autogenerar redacción técnica y sugerir recomendaciones oficiales.
- **Consolidación Global Automática:**
  - Extrae y deduce repuestos (Bloque 7: ITEM, DESCRIPCIÓN, N/P, CANT), maquinados de taller (Bloque 8) y conclusiones técnicas (Bloque 9) desde todos los componentes evaluados dinámicamente.
- **Migración y Retrocompatibilidad:**
  - Almacenamiento local con migración transparente (`migrateEvaluation`) que convierte registros previos al nuevo modelo.
  - Función `syncLegacyComponentsMap` que sincroniza el mapa `componentes` para evitar regresiones.

### Versión 0.6.0 (14/10/2026) — Automatización Determinística con Matriz Maestra HPI v4
- **Catálogo Oficial Tipado (`hpiMasterMatrix.ts`):** 67 hallazgos normalizados, 125 zonas inspeccionables, 142 reglas hallazgo-recomendación y 38 recomendaciones oficiales generados en TypeScript.
- **Motor de Automatización (`automationEngine.ts`):**
  - Mapeo inteligente y filtrado por componente y zona inspeccionada.
  - Autogeneración de redacción técnica estandarizada (Comentarios) con variables gramaticales `{severidad}`, `{extension}`, `{zona}` y mediciones cuantitativas.
  - Inferencia de recomendaciones según prioridad (Principal vs Alternativa) y criterios técnicos.
  - Clasificación automática entre Repuestos (Bloque 7: ITEM, DESCRIPCIÓN, N/P, CANT) y Maquinados/Recuperaciones (Bloque 8).
- **Asistente Visual Integrado (`ComponentAutomationAssistant.tsx`):**
  - En cada uno de los 5 componentes (Cilindro, Vástago, Tapa, Pistón, Sellos), el técnico selecciona Zona + Hallazgo + Severidad + Extensión y pulsa *"⚡ Aplicar redacción al componente"*.
  - El sistema redacta el comentario formal y sugiere las recomendaciones con checkboxes para validación humana.
- **Sincronización y Consolidación Global:**
  - Botón *"⚡ Consolidar Repuestos y Trabajos"* tanto en la vista de Componentes como en la Pestaña de Repuestos.
  - Auto-poblado de la Tabla de Repuestos (4 columnas oficiales), la lista de Maquinados de taller y la síntesis de Conclusiones técnicas diagnósticas.
  - Preserva en todo momento la libertad del técnico para afinar o complementar manualmente el texto.

### Versión 0.5.0 (14/10/2026) — Integración de Generación DOCX Fastify $\rightarrow$ Python $\rightarrow$ Frontend
- **Decisión D-HPI-030:** Confirmado el uso del generador Python para la etapa actual; migración a 100% Node.js diferida a producción.
- **Servicio `docGenService.ts` en Fastify:** Invoca de manera asíncrona `generate_report.py`, inyectando el payload JSON del borrador y retornando el stream binario de Word.
- **Endpoint `POST /api/evaluations/:id/generate-docx`:** Habilitado para generar y servir el archivo Word al cliente.
- **Botón de descarga en el Frontend:** En la vista de Documentos se conectó el botón de descarga directa del Word oficial con indicador de carga y notificación de resultado.

### Versión 0.4.0 (14/10/2026) — Generador Documental DOCX Nativo y Conexión Híbrida API
- Generador Documental en Python 3.11 adaptado a Windows y probado sobre `HPI-OP-F004`.
- Cliente de API con fallback automático a `localStorage`.

### Versión 0.3.0 (14/10/2026) — Fotografías Reales y Decisiones de Recepción y Repuestos
- Recepción obligatoria con 1 foto (D-HPI-028).
- Tabla de repuestos en 4 columnas (D-HPI-029).
- Carga y compresión de fotos locales a 900px JPEG.

### Versión 0.2.0 (14/10/2026) — Modularización y Persistencia Local
- Modularización de `main.tsx` en 10 componentes dedicados.
- Persistencia en `localStorage` y casillas dimensionales habilitadas.

### Versión 0.1.0 (Histórico ChatGPT)
- Prototipo visual inicial.
