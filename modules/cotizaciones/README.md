# HPI · Cotizaciones inteligentes

Base local independiente para organizar cotizaciones por OT e ítems, respuestas de proveedores, ofertas con procedencia, semáforos, agenda de ventas y auditoría. Branding HPI original. Cuentas admin/ventas/lectura, contraseña inicial renovable y sesiones con vencimiento.

Último incremento de UI/UX: [ejemplo interactivo](http://localhost:5180/?ejemplo=1), filtros por estado/proveedor, Matriz/Por ítem, cantidades faltantes, próxima acción por proveedor y agenda con posposición rápida. [Mapa SDD 002](specs/002-seguimiento-ux/tasks.md) y [validación](docs/UIUX-002.md).

Incremento 004: centro «Tu siguiente paso» en Resumen y por OT, orden por prioridad/referencia/descripción, vista compacta, filtros activos y CSV de la matriz filtrada con moneda, impuestos, vigencia y fuente. Los recordatorios futuros no ocultan plazos de respuesta vencidos. [Especificación](specs/004-operacion-ux/spec.md) y [comprobaciones/límites](docs/UIUX-004.md).

Incremento multimodal: centro Entradas para texto, PDF, fotos, notas de voz, video con audio y tablas. Cola persistente, original junto a la revisión, tabla estándar de 25 filas por página, lectura por lotes y registro seleccionado con historial. La matriz muestra 50 ítems por página; el selector conserva la selección al buscar y cambiar de página. «Añadir faltantes a solicitud» amplía una solicitud existente sin perder ofertas. [Contrato](docs/CONTRATO-INGESTA.md) y [evidencia/límites vigentes](docs/MULTIMODAL-003.md).

El ejemplo abierto desde el acceso inicial no necesita cuenta: usa datos ficticios y sus cambios duran sólo la visita, hasta recargar. No se guardan en PostgreSQL. Dentro del acceso autenticado, Demostración y Mi trabajo son espacios persistentes separados. Para conservar información real, entrar a Mi trabajo con tu cuenta.

## Arranque local

Desde esta carpeta, con Docker Desktop y el PostgreSQL de informes encendido:

```powershell
./harness/preparar-local.ps1
docker compose up -d --build app
```

Abrir http://localhost:5180. Cuenta inicial `bryan`; contraseña generada en `.local/acceso-inicial.txt`, fuera de Git. Cambiarla al primer acceso. Luego crear cuentas del equipo en Usuarios y permisos. No hay claves de ejemplo válidas para la base de trabajo. `.env` guarda credenciales de base y bootstrap; conservarlo privado. Cerrar sesión o cambiar contraseña revoca el acceso correspondiente.

Para procesar entradas localmente, preparar también los modelos y los servicios propios. La configuración de GPU se comprobó en una RTX 3050 Ti de 4 GiB compartida; revisar los límites en otro equipo antes de asumir la misma capacidad.

```powershell
./harness/preparar-motores.ps1
docker compose --profile intake up -d --build app llm processor
```

El script descarga revisiones fijadas y verifica los pesos. Necesita aproximadamente 4,2 GB para Qwen y ASR turbo, más 2,5 GB para la caché Docker del GGUF y espacio para imágenes/documentos. Los archivos originales se procesan localmente; la descarga de pesos no envía documentos. El contenedor de caché termina tras verificar/copiar. LLM queda sólo en red interna, descarga memoria tras reposo y despierta al recibir trabajo. El procesador reclama tareas en PostgreSQL; no necesita Redis. Detener sólo `processor`/`llm` deja las entradas en cola y conserva originales/historial; los módulos de informes y su PostgreSQL no se detienen desde este proyecto.

Demostración y Mi trabajo son espacios separados. Cargar ejemplo crea sólo datos ficticios en demo; nunca reinicia trabajo. En trabajo: crear proveedor → nueva OT → añadir ítems → solicitar a proveedor → registrar respuesta → adjuntar fuente en bandeja → registrar oferta → programar seguimiento. El registro manual de envío no manda mensajes. Historial muestra entrada/resultado y cada versión de estado. Exporta JSON para consulta; una exportación JSON no sustituye un backup PostgreSQL con adjuntos/usuarios.

## Desarrollo y pruebas

```powershell
npm ci
npm test
npm run build
docker compose --profile test run --rm --no-deps test
```

El runner de integración recrea sólo el esquema de hpi_quotes_test y exige ese nombre exacto. Nunca apuntarlo a trabajo. El servicio test reutiliza la imagen construida por `docker compose build app`; ejecutar esa construcción después de cambiar código o pruebas. Compose toma la conexión desechable desde .env.

SDD instalado con Specify 1.1.0, `.specify` y skills locales en `.agents/skills`. [Especificación](specs/001-base/spec.md), [plan](specs/001-base/plan.md), [mapa de pruebas](specs/001-base/tasks.md), [fuentes y arquitectura](docs/REFERENCIAS.md). El único estado está en [raíz del checkout](../../ESTADO.md), no en esta subcarpeta.

## Operación y límites

Servidor PostgreSQL compartido `hpi-informes-local-db-1`; base `hpi_quotes`, rol exclusivo sin privilegios administrativos; prueba `hpi_quotes_test` y rol distinto. No se modifican tablas de informes. App sirve interfaz/API/avisos internos; el perfil intake añade procesador y LLM propios, más una preparación de caché que termina. No crea un segundo servidor PostgreSQL. Si se detiene el servidor compartido se afectan ambos módulos. No borrar su volumen desde este proyecto.

Puerto publicado sólo en loopback; piloto para esta computadora. Publicación externa requiere HTTPS, cookies Secure, red de datos acotada, revisión de permisos, política de backup/retención y endurecimiento de operación. Sesiones locales sin acceso público. Roles internos compartidos por empresa, sin segregación multiempresa. Los documentos originales se conservan en PostgreSQL. OCR/transcripción/LLM locales producen propuestas que deben revisarse. APIs de WhatsApp/correo, ERP y compra automática permanecen sin conectar. El ejemplo público no procesa archivos con IA ni muestra datos privados.

La vigencia y equivalencia no se infieren por recibir un mensaje. Verde exige oferta suficiente, revisada, vigente e impuestos precisados. Monedas/impuestos se muestran sin conversión ni ranking engañoso. Los recordatorios generan avisos internos cada 30 segundos mientras corre el contenedor, y recuperan vencidos al arrancar. El historial de administración no guarda contraseñas.
