# Contexto Técnico y Operativo de Desarrollo · HPI Web Team

- **Fecha de elaboración / revisión:** 04 de noviembre de 2026
- **Commit analizado:** `63c6061` (Merge pull request #10 from Epsilon15C/codex/cicd-ec2-cierre)
- **Rama de trabajo actual:** `improveWF` (con ramas de referencia `codex/flujo-informes-local` y `main`)
- **Zona horaria oficial del proyecto:** `America/Lima` (UTC−05:00)

---

## 1. Propósito y Alcance del Proyecto

La aplicación es el sistema integral de **HPI Manufacturing** para el levantamiento, peritaje técnico, control dimensional, redacción asistida y emisión oficial de **informes técnicos de evaluación de cilindros hidráulicos** (formato oficial `HPI-OP-F004`).

### Capacidades principales comprobadas en código:
1. **Gestión de Órdenes de Trabajo (OT) y Equipos:** Registro de clientes, marcas, modelos, series y horómetros.
2. **Desglose Técnico Dinámico de Componentes:** Modelado dinámico de cilindros simples y multietapa/telescópicos (camisas, vástagos, pistones, tapas, sellos y cuerpos intermedios).
3. **Evidencia Fotográfica Asignada:** Carga de fotografías de recepción e inspección con ajuste de orientación (0°/90°/180°/270°) y encuadre visual no destructivo.
4. **Control Dimensional sobre Dibujo (2D y 3D):** Cuadrícula de lecturas dimensionales vinculadas a diagramas técnicos y modelo 3D interactivo (Three.js) con puntos de hallazgo (*hotspots*).
5. **Asistencia RAG Local con Trazabilidad:** Motor de recuperación local (*Retrieval-Augmented Generation*) basado en embeddings y similitud vectorial sobre informes históricos de HPI, con citas explícitas y opción de "Deshacer".
6. **Emisión Documental Oficial:** Generación y previsualización continua de páginas A4 coincidentes con el formato oficial, con exportación a PDF y Word (DOCX).
7. **Portal de Clientes Aislado:** Vistas web de entrega donde los clientes exploran su informe con despiece interactivo 3D y galería de piezas sin acceso al panel interno.

---

## 2. Stack Tecnológico y Entorno de Ejecución

El proyecto opera como un **monorepo modular** que desacopla la SPA de trabajadores, el portal de clientes, la API Fastify, la base de datos PostgreSQL con `pgvector` y el servicio de embeddings:

| Capa | Tecnología | Versión declarada | Propósito / Características |
| :--- | :--- | :--- | :--- |
| **Frontend** | React / ReactDOM | `^19.0.0` | UI reactiva en modo estricto, sin librerías de enrutamiento externas (enrutamiento por estado `activePage`). |
| **Empaquetador** | Vite | `^6.2.0` | Servidor de desarrollo (`port: 5173`) y bundles de producción diferenciados. |
| **Tipado** | TypeScript | `~5.8.2` | Tipado estricto en frontend, backend y código compartido (`shared/`). |
| **3D / Gráficos** | Three.js / R3F / Drei | `0.186.1` / `9.8.2` / `10.7.9` | Visor esquemático de cilindros, despiece axial y marcas de evidencia 3D. |
| **Documentos** | pdf-lib / pizzip | `1.17.1` / `3.3.0` | Ensamblado y lectura de plantillas DOCX y documentos PDF en el navegador. |
| **Backend API** | Fastify | `^5.2.1` | Servidor REST rápido con validación de esquemas JSON Schema. |
| **Base de Datos** | PostgreSQL + pgvector | `17` (Docker `backend/Dockerfile.db`) | Persistencia relacional transaccional y búsqueda por similitud vectorial de textos. |
| **Seguridad / Auth** | jose | `6.2.13` | Firma y verificación de tokens JWT (HS256) con sesiones revocables en BD. |
| **Embeddings** | ONNX / Transformers | Local en `:3001` | Microservicio de vectorización local con multilingual E5 (sin APIs externas). |
| **Servidor Web** | Nginx | `1.27-alpine` | Proxy inverso, compresión gzip estática y autenticación perimetral (`auth_request`). |

---

## 3. Mapa de Carpetas y Archivos Clave

```text
├── .agents/skills/              # Habilidades del equipo (hpi-sdd, hpi-tdd, hpi-branding, etc.)
├── backend/                     # API Fastify y lógica del servidor
│   ├── sql/                     # Migraciones SQL ordenadas (01_schema.sql hasta 290_...)
│   ├── src/
│   │   ├── local/               # Núcleo de la API local (app.ts, saved-evaluations.ts, rag.ts)
│   │   ├── server.ts            # Punto de entrada Fastify tradicional
│   │   └── local/server.ts      # Servidor Fastify ejecutado en contenedor Docker
│   └── tests/                   # 63 suites de pruebas automatizadas sobre BD efímera
├── brand/                       # Identidad corporativa
│   ├── tokens.css               # Variables CSS compartidas (colores HPI, tipografías, radios)
│   └── hpi-logo.png             # Logotipo oficial
├── docs/                        # Documentación técnica, bitácora de hitos (HITO-01 al 67)
├── frontend/                    # SPA React
│   ├── cliente.html             # Punto de entrada HTML del portal de clientes (/cliente/)
│   ├── index.html               # Punto de entrada HTML de la aplicación interna (/)
│   ├── local.html               # Punto de entrada HTML del workspace de extracción local
│   ├── worker-login.html        # Página estática de inicio de sesión de trabajadores (/ingreso/)
│   ├── nginx.local.conf         # Configuración del proxy Nginx con auth_request
│   ├── vite.config.ts           # Configuración Vite para desarrollo general
│   ├── vite.local.config.ts     # Configuración Vite para bundle de local.html
│   ├── vite.client.config.ts    # Configuración Vite para bundle de cliente.html
│   └── src/
│       ├── main.tsx             # Bootstrap de la SPA principal -> <App />
│       ├── client-main.tsx      # Bootstrap del Portal de Clientes -> <ClientPortal />
│       ├── App.tsx              # Componente raíz: enrutamiento por estado y orquestación
│       ├── components/          # Vistas y componentes UI
│       │   ├── EvaluationFormView.tsx # Formulario principal en 5 pestañas
│       │   ├── ReportPagesPreview.tsx # Previsualización continua A4 en vivo
│       │   ├── AssemblyViewer.tsx     # Visor 3D con Three.js
│       │   └── Sidebar.tsx, Topbar.tsx# Navegación y encabezado
│       ├── services/            # Servicios de persistencia y API
│       │   ├── draftStore.ts    # Persistencia durable en IndexedDB
│       │   ├── reportWorkspace.ts # Control en memoria de cambios sucios (isDirty)
│       │   ├── savedReports.ts  # Cliente HTTP para /api/local/saved-evaluations
│       │   └── rag.ts           # Cliente HTTP para sugerencias RAG locales
│       ├── types/hpi.ts         # Definiciones TypeScript centrales (Evaluation, etc.)
│       └── utils/               # Reglas de negocio (hpiRules.ts), DOCX/PDF y utilidades
├── harness/                     # Herramientas de automatización en PowerShell/Python/Node
│   ├── test-local.ps1           # Ejecución de pruebas con test-db efímero en memoria
│   ├── start-local.ps1          # Orquestación de arranque local y credenciales
│   └── backup-local.ps1         # Respaldo completo de base de datos y evidencia
├── shared/                      # Código TypeScript isomórfico (front/back)
│   ├── cylinder-viewer.ts       # Modelado de piezas, geometrías y cotas del cilindro
│   ├── original-report-layout.ts# Paginación matemática idéntica a la plantilla física
│   └── calendar-date.ts         # Manejo estricto de fecha/hora en America/Lima
├── specs/                       # Especificaciones SDD (001 a 043)
└── compose.yaml                 # Docker Compose multi-servicio (db, api, web, vectorizer, rag-worker)
```

---

## 4. Flujo Principal y Ciclo de Vida del Informe

### 1. Creación y Estado Borrador (*Draft*)
* Cada informe nace con un identificador único oficial e inmutable (código soberano `INF-XXXXXX`), generado de forma atómica por PostgreSQL cuando el usuario confirma la acción "Iniciar Borrador" en el modal de nueva evaluación. El código provisional `EV-` se conserva únicamente como referencia histórica en informes antiguos, no mostrándose en nuevas evaluaciones.
* Los borradores pueden guardarse incompletos en cualquier etapa del proceso.

### 2. Estrategia de Persistencia de Doble Capa
* **Capa Inmediata (Navegador):** `DraftStore` ([frontend/src/services/draftStore.ts](file:///c:/Users/dibujante/Documents/1.DEV/1.PROYECTOS/3.%20PROYECTOS_PRODUCCION/2.AUTOM.%20ELABORACION%20INFORMES/4.%20APP%20WEB_TEAM/frontend/src/services/draftStore.ts)) almacena de forma asíncrona y duradera el informe completo con fotos en **IndexedDB** (`hpi-worker-drafts-v1`), protegiendo ante recargas o caídas del navegador.
* **Capa Servidor (PostgreSQL):** Al pulsar "Guardar cambios", la SPA envía un `PUT /api/local/saved-evaluations/:id`.
* **Control de Concurrencia Optimista:** Toda actualización exige `expectedRevision`. El backend bloquea la fila transaccionalmente con `SELECT revision FROM reports WHERE id=$1 FOR UPDATE`. Si otra pestaña o usuario cambió la revisión, devuelve HTTP `409 Conflict` impidiendo la pérdida de datos.

### 3. Asistencia de Redacción RAG con Procedencia
* Al redactar observaciones, recomendaciones o conclusiones, el usuario puede invocar "Textos similares".
* La búsqueda vectorial consulta fragmentos extraídos de informes históricos idénticos o afines.
* Cada texto aplicado incluye un recibo inmutable con citas y permite "Deshacer" sin contaminar el texto manual previo.

### 4. Validación para Envío a Revisión Técnica
Para pasar de `Borrador` a `En revisión` ([frontend/src/utils/hpiRules.ts](file:///c:/Users/dibujante/Documents/1.DEV/1.PROYECTOS/3.%20PROYECTOS_PRODUCCION/2.AUTOM.%20ELABORACION%20INFORMES/4.%20APP%20WEB_TEAM/frontend/src/utils/hpiRules.ts)), el sistema valida:
* Datos generales completos (Cliente, OT, CIL, Fecha en Perú).
* Fotografía obligatoria de ingreso del cilindro a planta.
* Componentes evaluados con fotografías asignadas.
* Al menos 1 repuesto oficial en la tabla de 4 columnas (`ITEM`, `DESCRIPCIÓN`, `N/P`, `CANT.`).
* Al menos 1 trabajo propuesto y 1 conclusión.

### 5. Aprobación y Emisión Oficial
* **Aprobación:** Exige que el informe esté "En revisión" y que existan los archivos sincronizados DOCX + PDF.
* **Emisión:** Congela la revisión en un registro histórico inmutable (ej. `Emisión Oficial R01 · dd/mm/aaaa hh:mm`).
* **Reapertura motivada:** Cualquier edición posterior a una aprobación requiere ingresar un motivo obligatorio, incrementando la revisión a R02 y dejando sin efecto la aprobación anterior.

---

## 5. Reglas Críticas del Negocio (Inviolables)

> [!IMPORTANT]
> 1. **Prohibición de inferir unidades o tolerancias:** Nunca asumir milímetros, pulgadas o tolerancias geométricas por defecto. Si una cota no tiene unidad en la fuente, se registra como pendiente o se consulta al evaluador.
> 2. **Prohibición de LLMs externos en generación libre:** Gemini, OpenAI y servicios en la nube están estrictamente fuera del alcance productivo. Toda asistencia textual se limita a la recuperación local extractiva (RAG) con embeddings locales y citas verificables.
> 3. **ERP externo sin conexión:** No realizar llamadas ni asumir sincronización con el ERP de la empresa mientras no exista un contrato formal de integración.
> 4. **Metodología SDD + TDD:** Todo cambio significativo debe respaldarse primero con una especificación en `specs/` y una prueba que falle (rojo) antes de escribir el código de producción (verde).
> 5. **Snapshots inmutables:** Las exportaciones y revisiones emitidas son inmutables; los cambios posteriores generan una nueva versión sin sobreescribir la anterior.

---

## 6. Comandos Comprobados y su Finalidad

### Entorno y Ejecución Local
* **Levantar entorno completo:**
  ```powershell
  ./harness/start-local.ps1
  ```
  Construye los contenedores en Docker, aplica migraciones SQL y genera credenciales en `.local/auth/`.
* **Ejecutar pruebas automatizadas:**
  ```powershell
  ./harness/test-local.ps1
  ```
  Crea un contenedor `test-db` en memoria (`tmpfs`), ejecuta las 63 suites de pruebas de `backend/tests/` con el runner nativo de Node.js y destruye la base al finalizar.
* **Respaldo de datos locales:**
  ```powershell
  ./harness/backup-local.ps1
  ```
  Genera un volcado SQL y copia de evidencia fotográfica en `.local/`.

### Desarrollo Frontend (`cd frontend`)
* `npm run dev`: Inicia el servidor de desarrollo Vite (`http://localhost:5173`).
* `npm run build`: Compilación de tipos (`tsc -b`) y empaquetado del bundle principal en `dist/`.
* `npm run build:local`: Compilación de la herramienta local `local.html`.
* `npx vite build --config vite.client.config.ts`: Compilación del portal de clientes en `dist-client/`.

### Desarrollo Backend (`cd backend`)
* `npm run dev`: Inicia Fastify con recarga en caliente (`tsx watch src/server.ts`).
* `npm run build`: Compilación de TypeScript con `tsc`.
* `npm run start`: Ejecuta el servidor compilado (`node dist/server.js`).

---

## 7. Dependencias Externas e Integraciones

1. **Docker Engine y Docker Compose:** El entorno de ejecución local depende de Docker para levantar de forma orquestada `db`, `api`, `web`, `vectorizer` y `rag-worker`.
2. **Microservicio Vectorizer:** Corre en `http://vectorizer:3001` proveyendo vectores de texto para la búsqueda semántica en la tabla `local_hpi.corpus_chunks`.
3. **Plantilla Oficial HPI-OP-F004:** Archivo base `HPI-OP-F004_plantilla_oficial.docx` utilizado como referencia canónica para los estilos, tablas y saltos de página de los informes.

---

## 8. Incertidumbres y Asuntos Abiertos

1. **Motor de generación documental definitivo:** En desarrollo local se conserva el generador auxiliar en Python / Node; la unificación a una solución 100% nativa en TypeScript para el despliegue final en AWS sigue en evaluación técnica.
2. **Contrato de integración con ERP:** El esquema de importación de órdenes de trabajo está preparado como contrato JSON, a la espera de especificaciones de la base corporativa.
3. **Cobertura de ejemplos RAG:** Se continúan incorporando y cotejando documentos de órdenes históricas (OT 2321, 2323, 2325, 2328, etc.) para enriquecer el catálogo de vocabularios de piezas y daños.
