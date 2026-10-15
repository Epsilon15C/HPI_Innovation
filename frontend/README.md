# HPI Manufacturing — Frontend de Gestión de Evaluaciones Técnicas (MVP)

**Versión:** 0.2.0 (Modularizado y con persistencia local)  
**Estado:** Prototipo local React 19 + TypeScript + Vite.  
**Decisión de acceso:** Sin login ni gestión de roles (D-HPI-027). Todos los usuarios que acceden tienen los mismos permisos funcionales.

---

## 1. Requisitos Previos

- **Node.js**: Versión LTS recomendada (v20.x o v22.x).
- **npm**: v10.x o superior.

---

## 2. Instrucciones de Instalación y Ejecución en Windows

Abre PowerShell en esta carpeta (`c:\Users\dibujante\Documents\1.DEV\1.PROYECTOS\3. PROYECTOS_PRODUCCION\2.AUTOM. ELABORACION INFORMES\2. APP WEB\frontend`) y ejecuta:

```powershell
# 1. Instalar las dependencias del proyecto
npm install

# 2. Iniciar el servidor local de desarrollo
npm run dev
```

El servidor Vite se iniciará automáticamente en `http://localhost:5173` (o `http://127.0.0.1:5173`). Ábrelo en tu navegador favorito (Chrome, Edge, Firefox).

---

## 3. Verificación de Compilación (Build)

Para validar que TypeScript estricto y la compilación de Vite están 100% libres de errores:

```powershell
npm run build
```

Si deseas previsualizar la compilación de producción:

```powershell
npm run preview
```

---

## 4. Estructura de Carpetas del Frontend

```
frontend/
├── index.html               # Plantilla HTML con viewport adaptado
├── package.json             # Dependencias: React 19, Lucide Icons, Vite, TS
├── tsconfig.json            # Configuración TypeScript estricta
├── vite.config.ts           # Configuración Vite con plugin React
└── src/
    ├── main.tsx             # Punto de entrada de montaje React
    ├── App.tsx              # Componente raíz con orquestación de estado y vistas
    ├── styles.css           # Estilos corporativos HPI
    ├── types/
    │   └── hpi.ts           # Modelos de datos e interfaces tipadas
    ├── utils/
    │   ├── hpiRules.ts      # Reglas de negocio: normalización CIL, validaciones
    │   └── storage.ts       # Persistencia en localStorage y datos semilla
    └── components/
        ├── Sidebar.tsx             # Menú de navegación lateral
        ├── Topbar.tsx              # Barra superior y breadcrumbs
        ├── EvaluationsTable.tsx    # Tabla reutilizable con badges de estado
        ├── DashboardView.tsx       # Métricas y accesos rápidos
        ├── EvaluationsListView.tsx # Listado con búsqueda y filtros
        ├── EvaluationFormView.tsx  # Ficha de evaluación técnica con pestañas
        ├── DocumentsView.tsx       # Pareja documental DOCX y PDF
        ├── ReviewApprovalView.tsx  # Pipeline de revisión y aprobación
        ├── HistoryView.tsx         # Trazabilidad de versiones y emisiones
        └── ReopenModal.tsx         # Modal con motivo obligatorio de reapertura
```

---

## 5. Mejoras Implementadas en esta Versión

1. **Modularización completa**: Se descompuso el código monolítico de `main.tsx` en 10 componentes especializados y tipados.
2. **Persistencia local (`localStorage`)**: Tus avances, nuevos borradores y cambios de estado se guardan automáticamente y no se borran al refrescar la página.
3. **Casillas de control dimensional**: Activadas para ingreso de mediciones individuales (Camisa, Vástago, Tapa, Pistón), respetando que no hay cálculo automático de tolerancias.
4. **Normalización rigurosa de CIL**: Algoritmo que elimina espacios en bordes y unifica mayúsculas, conservando ceros a la izquierda, guiones y espacios interiores.
