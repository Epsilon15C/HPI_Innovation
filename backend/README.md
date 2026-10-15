# HPI Manufacturing — Backend API (Fastify + TypeScript + PostgreSQL)

**Versión:** 0.1.0  
**Framework:** Fastify v5  
**Base de Datos:** PostgreSQL con secuencia atómica  
**Propósito:** Gestión de ciclo de vida de evaluaciones técnicas (Borrador -> En revisión -> Aprobada -> Emitida -> Reabierta).

---

## 1. Reglas de Negocio Implementadas

- **D-HPI-020 (Secuencia atómica EV):** Correlativo global y atómico generado por `next_ev_number()` mediante la secuencia PostgreSQL `evaluation_ev_seq` (nunca `MAX()+1`), con formato `EV-0001`.
- **D-HPI-CIL (Identidad y unicidad):** Identificador compuesto `(ot_number, cil_normalized)` con índice UNIQUE. Normalización de CIL estricta (sin espacios en extremos, insensible a mayúsculas/minúsculas, preservando ceros a la izquierda, guiones y espacios interiores).
- **D-HPI-023 (Guardado de borradores):** Se permite crear y actualizar borradores vacíos o con campos parciales sin validación restrictiva (`POST /api/drafts` y `PUT /api/drafts/:id`).
- **D-HPI-024 / D-HPI-028 / D-HPI-029 (Validación de pase a revisión):**
  - Sección 1: Cliente, OT, CIL, Fecha.
  - Sección 2: Componente (descripción, modelo, marca, aplicación).
  - Sección 3: Máquina (descripción, modelo, marca).
  - Sección 4: **Recepción con 1 fotografía obligatoria (D-HPI-028)**.
  - Sección 5: 5 componentes con 2–6 fotos en 2 columnas, comentarios y recomendaciones.
  - Sección 7: **Repuestos en 4 columnas confirmadas (ITEM, DESCRIPCIÓN, N/P, CANT) (D-HPI-029)**.
  - Sección 8 y 9: Al menos 1 trabajo de recuperación y 1 conclusión.
- **D-HPI-025 (Emisiones inmutables):** Las revisiones aprobadas y emitidas se almacenan en `evaluation_issues` con hashes SHA-256 de la pareja documental. Nunca se sobrescriben binarios ni registros históricos.
- **D-HPI-026 (Reapertura motivada):** `POST /api/evaluations/:id/reopen` requiere motivo explícito, genera una nueva revisión (ej. R02) e invalida la aprobación previa.
- **D-HPI-027 (Sin login en MVP):** Endpoints accesibles para uso interno, con registro técnico de auditoría (`audit_events`).

---

## 2. Puesta en Marcha en Desarrollo

### Paso 1: Configurar Base de Datos PostgreSQL
Crea la base de datos `hpi_db` y ejecuta el script de migración:

```powershell
# En psql o DBeaver / pgAdmin:
psql -U postgres -d hpi_db -f sql/01_schema.sql
```

### Paso 2: Instalar Dependencias y Levantar Servidor
```powershell
cd "c:\Users\dibujante\Documents\1.DEV\1.PROYECTOS\3. PROYECTOS_PRODUCCION\2.AUTOM. ELABORACION INFORMES\2. APP WEB\backend"
npm install
npm run dev
```

El servidor iniciará en:
👉 `http://localhost:3000`

### Paso 3: Probar Health Check
```powershell
curl http://localhost:3000/api/health
```

---

## 3. Endpoints Principales

| Método | Ruta | Descripción |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Estado del servicio y conexión a BD |
| `GET` | `/api/evaluations` | Lista de evaluaciones con filtros de estado y búsqueda |
| `GET` | `/api/evaluations/:id` | Detalle completo de borrador, piezas e historial |
| `POST` | `/api/drafts` | Crear borrador (admite campos vacíos) |
| `PUT` | `/api/drafts/:id` | Guardar avance de borrador |
| `POST` | `/api/drafts/:id/submit` | Validar y enviar a revisión |
| `POST` | `/api/evaluations/:id/approve` | Aprobar evaluación con pareja DOCX/PDF |
| `POST` | `/api/evaluations/:id/issue` | Emitir oficialmente (inmutable) |
| `POST` | `/api/evaluations/:id/reopen` | Reabrir con motivo obligatorio e iniciar nueva revisión |
