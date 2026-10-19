# HPI · Desarrollo local de informes

Clon independiente de `Epsilon15C/HPI_Innovation`, base `f90e4986b19a2821b2e4014b5799eb00c8d4316d`, rama `codex/flujo-informes-local`. Trabajo iniciado el 19-10-2026, America/Lima. Conserva la aplicación histórica y añade un modo local sin IA ni conexión ERP.

## Abrir

Con Docker Desktop activo, desde esta carpeta:

```powershell
./harness/start-local.ps1
```

Abrir **http://127.0.0.1:5183**. Por corrección de Bryan, la dirección principal restaura primero la **interfaz original**, con Sidebar/Topbar y sus demostraciones. Su fuente no se ha rediseñado y todavía no usa el nuevo PostgreSQL. Las peticiones del cliente original quedan acotadas a una ruta local no conectada para que opere en su modo de demostración, sin contactar otro servicio del equipo.

El trabajo nuevo queda conservado en **http://127.0.0.1:5183/local.html**: éste sí usa los 43 informes reales y PostgreSQL. No se debe confundir con las demos de la raíz. La siguiente integración debe partir del shell original y conectar el maestro de OT y la agrupación OT → tareas → informes. El ajuste de ancho, preview y nombre por informe se describe abajo; aún falta esa integración de datos.

Actualización de la ficha original: se añadió preview por hojas con selector y ampliación, checks y colores (rojo obligatorio faltante, amarillo pendiente, verde revisado/completo). Editar invalida el check. Sin lecturas, el control dimensional queda pendiente hasta registrar datos o declarar No aplica. Se amplió el panel de edición conservando Sidebar/Topbar y App. También se añadió nombre de OT editable con sugerencia marcada si falta; el maestro común OT/tareas y su conexión a PostgreSQL siguen pendientes. La ventana flotante Aceptar/Cancelar para aprobaciones está especificada en R19, todavía sin implementar.

El script crea una clave local en `.env` si falta; no la imprime. PostgreSQL sólo está accesible dentro de la red Docker. Detener con `docker compose stop`; volver a iniciar con el mismo script. La base permanece en el volumen `hpi-informes-local_pgdata`; no borrar ese volumen para reiniciar.

Recorrido en `/local.html`: buscar una OT → Datos → Componentes y fotos → Formato y cierre → Guardar → Exportar. Fuente original muestra el PDF y texto por página. La carga manual permite añadir una OT y fotos PNG/JPEG. Importar datos JSON usa `specs/examples/entrada-erp-local.json` como contrato sintético; repetir un archivo no duplica y cambiar la misma referencia devuelve conflicto. No es un ERP conectado. La exportación descarga HTML autónomo con imágenes/logo y JSON con snapshot/hash. Para PDF, abrir el HTML e imprimir. No hay salida DOCX integrada en este modo.

## Datos iniciales privados

En este equipo ya se preparó `.local/data/seed.json` a partir del EDA y los PDF reales del clon `../HPI_Innovation`. No son las muestras simuladas de la demo. Primera carga: **43 documentos, 286 páginas, 1.837 imágenes y 471 bloques verdes candidatos**. Las imágenes incluyen logos/esquemas, no sólo fotos. Consultar `.local/data/manifest.json`.

Se cargan cabeceras detectadas, originales, texto íntegro por página, imágenes con hash y borradores para completar. La asignación fina por pieza, clasificación y transcripción de tablas dimensionales siguen pendientes de revisión. Las mediciones no se inventan. Los datos de cabecera normalizados por el EDA coexisten con su texto original por página. OT de cabecera y nombre permanecen en metadata; la interfaz señala discrepancias.

`corpus-green-v1.json` contiene conclusiones, comentarios/recomendaciones y maquinados/recuperaciones detectados por encabezados literales, con hash, página y offsets. Un bloque puede incluir otra sección de su página; `pendiente_revision` es deliberado. No es una etiqueta de falla ni verdad de entrenamiento. Datos e imágenes permanecen en `.local/`, fuera de Git y de las capas Docker.

Para regenerar desde las fuentes disponibles, con Python y las dependencias de `harness/requirements-seed.txt` en un entorno dedicado:

```powershell
python harness/prepare_seed.py --original ../HPI_Innovation --output .local/data
```

En otro equipo hay que aportar las fuentes privadas por un medio autorizado. Git lleva código, contratos, skills y marca; no lleva la base ni el corpus. El arranque rechaza inventar una semilla inexistente. La API por sí sola puede iniciar vacía para desarrollo, pero el script habitual exige la semilla.

## Desarrollo guiado y skills instaladas

La [especificación](specs/001-flujo-local.md) relaciona requisitos, decisiones y aceptación. El [contrato JSON](specs/report-content.schema.json) define el borrador; `domain.ts` añade invariantes y el API comprueba revisiones y pertenencia de fotos.

Cinco skills locales en `.agents/skills/`: `hpi-sdd`, `hpi-tdd`, `hpi-branding`, `hpi-docker-datos` y `hpi-ux-informes`. Cada una tiene `SKILL.md` y metadata de interfaz. `AGENTS.md` las referencia. No se instalaron globalmente ni se cambiaron otros proyectos.

La precisión de UX añade vista previa continua a la derecha y editor flotante al pulsar una imagen. El comentario se actualiza en el borrador mientras se escribe. El botón Añadir texto a observación hace esa transferencia explícita. Listo cierra el editor; Guardar confirma persistencia. En pantalla estrecha se abre Vista previa con su botón. Gemini queda desactivado también en las rutas heredadas: responden 503 `AI_DISABLED`, sin inferencia ni fallback. Las claves heredadas se ignoran.

Se conservan 1.837 recursos de imagen, con 989 preseleccionados inicialmente por dimensiones mínimas de 200 × 120 px. No es clasificación técnica. La galería oculta por defecto los recursos pequeños y permite mostrarlos. La normalización única de los 43 borradores iniciales elevó su revisión a 2; no alteró fuentes ni borradores editados por el usuario. Reimportar conserva revisiones y cambios.

La marca portable vive en `brand/`. El logo se coteja por SHA-256 con el original compartido mediante `harness/sync-brand.ps1`; `tokens.css` es sólo paleta, sin reglas globales sobre encabezados. Los contenedores copian esa fuente a sus recursos de construcción; las exportaciones incrustan el logo.

## Pruebas y respaldo

```powershell
./harness/test-local.ps1
./harness/backup-local.ps1
```

TDD guarda evidencia red/green en `.local/validation/`. El primer script recrea **únicamente `hpi_test`**, base desechable distinta de `hpi_local`, y ejecuta dominio e integración real. Requiere reconstruir el API si se cambiaron las pruebas: `docker compose up -d --build`.

El segundo conserva un dump y lo restaura en `hpi_restore_check`, comparando conteos. También hay que respaldar `.local/data` para conservar los bytes de PDF/imágenes y `.env` por separado en ubicación privada; el dump sólo incluye referencias a archivos. No se ha configurado respaldo remoto.

## Límites del modo local

Se implementó la base del flujo azul: alta/edición, componentes dinámicos, fotos asignables, lecturas manuales, tipo/gráfico, persistencia, versiones y exportación pendiente de aprobación. La posición de foto agrupa y ordena evidencia dentro del componente; no es un editor libre de páginas. Los gráficos sólo muestran lecturas numéricas no negativas con unidad común; no determinan conformidad.

La plantilla final y las tablas históricas necesitan revisión humana. La aprobación por roles, Word definitivo, interfaz ERP, OCR adicional, modelos, embeddings y RAG no están implementados en este modo. La precisión técnica de la extracción no se deduce de compilar o pasar pruebas. Este servicio está pensado para el equipo local; no habilitar acceso LAN/Internet como si ya tuviera autenticación empresarial.
