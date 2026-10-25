# HPI · Desarrollo local de informes

R151 implementado/validado localmente, 25-10-2026: **Administración → Probar búsqueda → Conjuntos**, snapshot inmutable PostgreSQL, agrupación por origen/OT/consulta y descargas JSON/JSONL verificadas. 276 pruebas aisladas; conjunto real OT 2325/2333/2349 con 26 consultas, tres grupos y 78 referencias aún sin revisar, QA excluido. Reintento/reapertura/descargas idénticos, escritorio/391 px; 48 tablas previas/siete secuencias intactas, respaldo final 49/7 restaurado. [Hito 45](docs/HITO-45-conjuntos-recuperacion.md). Conserva resultados históricos, no todo el índice. Siguiente: inventario elegible trazable para nuevas consultas y revisión técnica; comparación real Jev/OpenAI y objetivo completo siguen abiertos.

R150 implementado/validado localmente, 25-10-2026: el editor compara contenido persistible/revisión/estado con su última base conocida; editar/revertir y Aplicar/Deshacer ya no generan avisos ni elecciones redundantes cuando coinciden. Guardados tardíos conservan cambios posteriores y no rebajan versiones. 268 pruebas aisladas y UI OT 2325 escritorio/391 px; copia descargada idéntica al servidor con 13 fotos, V14 intacta. Sólo una consulta RAG nueva, respaldo final 48/7 restaurado. [Hito 44](docs/HITO-44-cambios-reales-del-editor.md). Siguiente: salida reproducible de contextos/valoraciones para evaluar recuperación por documento/OT sin QA; revisión técnica y comparación real de proveedores continúan.

R149 implementado/validado localmente, 25-10-2026: valoración textual de referencias por contexto histórico, notas y revisión esperada; eventos inmutables PostgreSQL y QA separado de evaluación. 260 pruebas aisladas; consulta real OT 2325 reabierta tras recarga, escritorio/391 px y auditoría de procedencia. Las 47 tablas previas/siete secuencias intactas; tabla nueva con una fila QA y respaldo final 48/7 restaurado. [Hito 43](docs/HITO-43-valoracion-contextos-rag.md). Sin medición de precisión ni entrenamiento automático; continúan etiquetas técnicas independientes y comparación real Jev/OpenAI. Siguiente fricción observada: indicador de cambios tras editar y Deshacer.

R148 implementado/validado localmente, 25-10-2026: Deshacer recupera texto, procedencia y semáforo previo sólo con entrada/decisiones/revisión exactas; protege cambios posteriores y conserva fotos/cotas. 257 pruebas aisladas, referencia y propuesta reales OT 2325, escritorio/391 px, copia descargada cotejada con V14; sin nuevas versiones ni exportaciones. [Hito 42](docs/HITO-42-deshacer-texto-y-semaforo.md). Siguiente: revisión de pertinencia de contextos y calidad de recuperación; Jev/OpenAI reales, calibración, generación/tokens y demás frentes del objetivo completo siguen abiertos.

R147, 25-10-2026: **Administración → Probar búsqueda → Desde informe** consulta textos de una versión sin descargar fotos, con pieza/sección, citas y reapertura de contextos. Recuperación fuera del hash de origen y copias/versiones vinculadas, también al resolver literales. 252 pruebas; 28 combinaciones reales, 26 consultas/78 referencias ajenas al origen y dos entradas insuficientes. 46/47 tablas intactas y sólo 35 contextos añadidos; respaldo 47/7 restaurado. [Hito 41, uso, datos observados y límites](docs/HITO-41-recuperacion-fuera-del-origen.md). Sin exactitud técnica inventada ni proveedores activados; objetivo completo activo.

R146, 25-10-2026: **Sugerir conclusiones** recupera referencias por pieza, selección múltiple con citas, Deshacer y procedencia persistida. Contexto acotado con huellas de lista/alcance; recomendaciones también omiten menciones explícitas de otras piezas del informe. 249 pruebas, OT 2325 V13 guardada/reabierta y Word/PDF de nueve páginas revisados; V14 restaura el contenido original exacto. [Hito 40, uso, comparación Jev/OpenAI y límites](docs/HITO-40-conclusiones-con-referencias.md). Proveedores externos desactivados, sin nuevas entregas ni reclasificación; objetivo completo activo.

R145, 25-10-2026: **Resumen → Semáforo** consulta cobertura/procedencia de decisiones de piezas y puntos por separado, con filtros, mezclas exclusivas y acceso directo al punto 3D. Rótulos compactos y lector de origen de sólo consulta; históricos sin detalle se identifican. 245 pruebas, OT 2323/2328 y móvil comprobados; 47 tablas/7 secuencias intactas. [Hito 39, definición de cobertura y límites](docs/HITO-39-cobertura-procedencia-semaforo.md). No mide precisión ni aprobación técnica; sin nuevas clasificaciones o proveedores activados.

R144, 25-10-2026: **Resumen** usa informes canónicos de PostgreSQL, indicadores globales y pendientes con búsqueda/filtros y ocho filas por página. Acceso directo a pieza/foto/punto 3D en consulta; borradores del navegador separados. Errores de proxy/sesión en español, sin detalles internos. 240 pruebas, recorrido real OT 2325/2328 y móvil comprobados; 47 tablas/7 secuencias idénticas. [Hito 38, uso y límites](docs/HITO-38-resumen-persistido-evidencia.md). Sin nuevas clasificaciones, exportaciones ni proveedores externos; objetivo completo activo.

R143, 25-10-2026: **Administración → Clasificadores → Guardas** ejecuta/reabre ensayos inmutables de v1/v2 en PostgreSQL. Conjunto sintético de 64 casos fijado antes de la política; contraste v1 6/16 ataques y 2/16 falsas alarmas, v2 15/16 y 0/16. Se muestran omisiones y límites, sin prometer seguridad universal. 235 pruebas, pieza real evaluada sin modificar el informe, 45 tablas previas intactas y dos evaluaciones anteriores conservadas; respaldo final 47/7 restaurado. [Hito 37, uso, alcance y conservación](docs/HITO-37-ensayos-guardas-texto.md). Proveedores externos sin activar. Continúa el objetivo completo de UX, RAG/generación, calidad y análisis/3D.

R142, 25-10-2026: **Preparar desde recomendaciones** permite elegir literales para Trabajos/Conclusiones, conserva manuales y añade Deshacer seguro. Sustituye la inferencia por palabras y las conclusiones genéricas; selección sin marcas, textos largos y destinos ya añadidos bloqueados. 229 pruebas; OT 2325 V11 guardada/reabierta y Word/PDF de nueve páginas revisados, contenido original restaurado exactamente en V12. [Hito 36, uso y límites](docs/HITO-36-preparacion-literal-cierre.md). Sin API externa ni diagnóstico automático. Continúan guardas adversarias, evaluación/calibración, otras secciones y los demás frentes del objetivo activo.

R140/R141, 25-10-2026: **Continuar cambios / Recuperar guardado** conserva la ficha anterior en **Copias del navegador**, con descarga/recuperación, transacción atómica y protección ante cuota/conflicto. Comentario de llegada con ancho real, continuación sólo si hace falta y salida sin llegada vacía. 223 pruebas; recorrido real/391 px y seis Word/PDF revisados (8/9/8 páginas), V10 recuperada y 46 tablas/7 secuencias intactas. [Hito 35, uso y límites](docs/HITO-35-recuperacion-y-comentario-llegada.md). Jev/OpenAI contrastados de nuevo con fuentes oficiales, sin activación externa. Siguiente: consolidación segura de trabajos/conclusiones, conservando texto manual y negaciones.

R139, 25-10-2026: **Descargar Word** conserva los cuatro esquemas dimensionales y sus 32 cotas base editables, también sin lecturas. A1–A4 en fila, unidades explícitas, celdas con ancho propio y continuación sin pérdida de literales. 216 pruebas; caso real de ocho páginas y captura QA multietapa de once comprobados en Word/PDF, con 13 fotos conservadas. V10 intacta y ninguna entrega nueva. [Hito 34, uso, conservación y límites](docs/HITO-34-control-dimensional-word.md). Continúan cotejo integral de campos auxiliares, recuperación del guardado frente al borrador local y los demás frentes del objetivo activo.

R138, 25-10-2026: **Textos similares → Unir referencias** prepara recomendaciones literales con citas, selección explícita y Aplicar/Deshacer; el adaptador OpenAI Responses queda disponible sólo con configuración privada separada. 212 pruebas, guardado/reapertura y exportación real QA, original restaurado; [Hito 33, uso, límites y verificador Word/PDF Docker](docs/HITO-33-propuestas-con-evidencia.md). El defecto dimensional detectado se trata en R139; no se declara equivalencia total ni generación remota probada.

R137, 25-10-2026: **Administración → Clasificadores → Revisar casos** prepara conjuntos por documento/OT/texto, conserva versiones y permite registrar/retirar etiquetas con revisión esperada. Diez piezas reales disponibles, pendientes de revisión técnica; métricas sin exactitud inventada, evaluación local con configuración congelada y 207 pruebas aprobadas. [Hito 32, uso y límites](docs/HITO-32-conjunto-evaluacion-independiente.md). Respaldo final 45 tablas/7 secuencias restaurado, informes y entregas intactos.

R136, 25-10-2026: **Administración → Clasificadores** compara una pieza/versión guardada y conserva su evaluación sin cambiar el informe. Modelo local probado con dos casos reales; adaptadores Jev/OpenAI probados con transporte simulado y deshabilitados sin configuración. Política/uso/modelo en PostgreSQL inmutable, 204 pruebas aprobadas y respaldo 43 tablas/7 secuencias restaurado. [Hito 31, uso y configuración](docs/HITO-31-evaluacion-clasificadores.md).

R134–R135, 25-10-2026: captura que pliega paneles al reducir la ventana, foco recuperable e identidad INF consistente entre lista, ficha y lector. EV histórico conservado; estado Finalizado confirmado para fila/filtros/Resumen. 197 pruebas aprobadas y recorrido real de varias OT; las 42 tablas/7 secuencias permanecen iguales. [Hito 30 y límites](docs/HITO-30-captura-adaptable-identidad.md).

R133, 25-10-2026: borradores con fotos en IndexedDB, estado visible, descarga ante fallo y protección contra sobrescritura entre pestañas. Recuperación real tras recarga sin guardar en servidor; 13 fotos cotejadas, V8 y 42 tablas/7 secuencias conservadas. 194 pruebas aprobadas. [Hito 29 y límites](docs/HITO-29-borradores-con-fotos.md). Sustituye el pendiente de localStorage del incremento anterior; Guardar avance sigue guardando en PostgreSQL.

R132, 25-10-2026: **Actualizar semáforo** desde captura, propuestas por pieza/punto y guardado pendiente al editar; decisiones manuales conservadas, retorno explícito a automático y protección ante respuestas atrasadas. 186 pruebas aprobadas e informe real guardado/reabierto. Se detectó un límite de localStorage pendiente de corregir: confirmar Guardar avance en PostgreSQL para conservar el informe, sin asumir recuperación de cambios sólo del navegador. [Hito 28 y límites](docs/HITO-28-clasificacion-al-editar.md).

R131, 24-10-2026: **Textos similares** junto a recomendaciones busca desde la observación, permite añadir/Deshacer y consultar sus fuentes. Contexto por sección de hasta tres referencias/6.000 bytes UTF-8, sin duplicados ni frases ya escritas; traza inmutable en PostgreSQL. 181 pruebas aprobadas, seis búsquedas reales y copia guardada/reabierta con procedencia. Sin generación externa activada. [Hito 27](docs/HITO-27-contexto-por-seccion.md).

R129–R130, 24-10-2026: Revisar propuesta muestra cláusulas y referencias desde el componente o visor; reutilización de ejecuciones y primera capa local contra instrucciones en datos. Fuentes contaminadas en cuarentena y recuperación revalidada. 175 pruebas aprobadas, UI real y móvil. Investigación Jev/OpenAI documentada, sin API externa activada. [Hito 26](docs/HITO-26-asistencia-explicable-y-control-texto.md), [objetivo completo de madurez](specs/030-madurez-asistencia-segura.md).

R128, 24-10-2026: contraste con documentos no usados en ejemplos, OT 2325/2333/2349. Copias V6 guardadas y reabiertas en cada panel; seis puntos/fotos/colores conservados. Cuatro componentes permanecen pendientes por margen insuficiente; revisión funcional y discrepancia entre secciones guardadas sin alterar la fuente. [Resultados y límites](docs/HITO-25-documentos-nuevos-y-ambiguedades.md).

R127, 24-10-2026: clasificación ampliada con 40 citas reales de 19 documentos, configuración 2 de PostgreSQL (50 ejemplos) e importador Docker con verificación de citas y versiones. OT 2323 V10 y 2328 V8 guardadas/reabiertas en el cliente con sus colores y puntos. 170 pruebas aprobadas; etiquetas propuestas pendientes de revisión técnica. [Detalle y reproducción](docs/HITO-24-ejemplos-reales-clasificacion.md).

R126, 24-10-2026: pruebas reales OT 2323 V7 y 2328 V5, dos referencias propias por informe, guardado/reapertura/cliente/PDF conservados. Corregido anclaje obsoleto al crear puntos: 169 pruebas aprobadas. La configuración semántica inicial dejó los 8 componentes pendientes; no se alteraron criterios para forzar colores. [Resultado y límites](docs/HITO-23-prueba-semantica-otras-ot.md).

R124–R125, 24-10-2026: piezas con puntos propios agrupados, selección/enfoque con un clic y etiquetas sin repetición. Clasificar texto con embeddings locales y criterios versionados en PostgreSQL; ejecuciones y vínculo al guardar, propuestas pendientes de revisión. Fuente real OT 2321 V8 y réplica nueva verificadas; 168 pruebas aprobadas. [SDD](specs/029-clasificacion-semantica.md), [hito 22](docs/HITO-22-jerarquia-clasificacion-semantica.md).

R123, 24-10-2026: semáforo con franjas amarillo + rojo por punto, selección y Mostrar todas las piezas destacados; neutro Sin clasificar. Prueba real OT 2321 V5 guardada, entregada y reabierta como cliente sin sesión del trabajador; fotos/recetas preservadas. 166 pruebas aisladas aprobadas. [SDD](specs/028-apartados-vacios-referencias-3d.md) y [hito 21](docs/HITO-21-semaforo-guardado-cliente.md).

R120–R122, 24-10-2026: llegada sin foto y conclusiones vacías fuera de preview/PDF nuevos; visor en separación 0 con flechas clicables y semáforo manual por pieza/punto, con etiquetas y neutro sin evaluación. PDF de las tres OT regenerados/archivados sin sobrescribir anteriores; OT 2328 pasa a 9 páginas. [SDD de apartados/flechas/colores](specs/028-apartados-vacios-referencias-3d.md), [hito 20 y comprobaciones](docs/HITO-20-apartados-vacios-flechas-semaforo.md).

Prueba real 24-10-2026: el panel de San Martin contiene entregas de OT 2321, 2323 y 2328, con búsqueda, tres visores y tres PDF cotejados con su archivo. Las dos copias nuevas conservan fotos/textos reales y están identificadas internamente como verificación. [Hito 19: resultados, fuentes y límites](docs/HITO-19-prueba-real-panel-varias-ot.md). Incluye corrección de caché del HTML de acceso; regresión HTTP con `./harness/test-login-cache.ps1`.

R117–R119, 24-10-2026: **Mis informes** reúne las entregas vinculadas a una ficha de cliente, con búsqueda por OT, versiones, paginación y acciones Ver informe / Vista 3D / PDF. Preparar desde Guardados → Compartir → Panel del cliente, seleccionar ficha, añadir entrega y crear enlace del panel. El acceso conserva aislamiento, vencimiento y revocación; no agrupa empresas por nombre. [Uso y evidencia del hito 18](docs/HITO-18-panel-cliente-entregas.md).

R113–R116, 24-10-2026: **panel separado para clientes**, enlace temporal de entrega fija con PDF y acceso del trabajador con contraseña. Guardados → Compartir permite previsualizar el cliente; un informe Finalizado permite crear y revocar su enlace. El cliente consulta resumen, fotos, páginas originales y conjunto 3D con hallazgos. Las sugerencias del pool aplican sólo filtros a la foto/zona actual, con Deshacer y original al costado. [Uso, pruebas y límites del hito 17](docs/HITO-17-filtros-pool-portal-cliente.md).

`./harness/start-local.ps1` construye los servicios y prepara un acceso único en `.local/auth/acceso-local.txt`. La raíz es el panel del trabajador. El cliente entra mediante el enlace individual o el enlace de su panel; las rutas vacías no conceden acceso. El panel lista sus entregas explícitamente vinculadas; cuentas con contraseña e invitaciones por correo siguen posteriores. Regenerar el pool con `./harness/build-inspection-pool.ps1`. API, BD, web y herramientas del pool se ejecutan en Docker. Respaldar y comprobar la restauración aislada de la BD actual con `./harness/backup-delivery-local.ps1`; conservar también los directorios privados indicados en el hito 17.

R95–R97, 23-10-2026: catálogos flotantes sin recorte; código y fecha del formato editables, separados de Fecha del informe, en preview/PDF/Word; bandeja WhatsApp oculta con fotos conservadas. 119 pruebas aisladas y UI/exportaciones verificadas. [Contrato y evidencia](specs/018-aplicacion-encabezado-bandeja.md).

Incremento vigente 23-10-2026, R91–R94: unidades/coherencia geométrica sin tolerancias; textos frecuentes al costado, varias adiciones y texto largo adaptativo; bloque de antecedentes retirado. Maquinados y conclusiones comparten hoja si maquinados ocupa como máximo media página. [Contrato](specs/017-coherencia-cotas-textos.md). Implementado y validado localmente: 117 pruebas aisladas, UI escritorio/móvil y PDF/Word; 22 huellas de datos conservadas. Ver ESTADO.md.

Corrección vigente 23-10-2026, R90: cotas directamente junto a las líneas originales, sin cuadros ni conectores añadidos. Actualización desde tabla a dibujo/ampliación/preview, proporción original y Ajustar/zoom responsive. Sustituye las llamadas exteriores de R88. Validación: 111 pruebas aisladas y UI; 22 huellas de datos conservadas. [Contrato y evidencia](specs/016-cotas-sobre-dibujo-unidades.md).

Precisión vigente 23-10-2026, R88/R89: cotas literales enlazadas al dibujo 2D original; sin listado duplicado dentro de ese modo. mm al introducir nuevas lecturas y selector de pulg/otras/unidad libre, sin conversión ni relleno histórico. Compilación y 110 pruebas aisladas aprobadas; UI/22 huellas conservadas. [Contrato y evidencia](specs/016-cotas-sobre-dibujo-unidades.md).

Precisión vigente 23-10-2026, R84–R87: cinco pestañas de captura; llegada en Datos generales, identificación en Datos del componente y Componentes evaluados independiente. OTRO con casilla en Marca/Modelo; textos frecuentes visibles de un clic; preview al 100 % y zoom con rueda; calendario flotante sin recorte. No se añade validación ni aprobación. [Contrato](specs/015-captura-calendario-zoom.md).


R83, 23-10-2026: Añadir cuerpo intermedio aparece sólo para cilindro hidráulico telescópico / multietapa. Con 2 etapas permite 1 tabla; con 3, 2; hasta 8 etapas. Reducir etapas oculta las tablas restantes sin borrar lecturas y las recupera al restablecer la selección. Preview, PDF y Word respetan la misma selección. [Contrato](specs/014-cuerpo-intermedio-textos.md).

Actualización vigente, 22-10-2026: [hito 12](docs/HITO-12-cotas-2d-cuerpo-intermedio.md), vista 2D con cotas en fila, cuerpo intermedio opcional desde la plantilla de Darwin y Cotizaciones fuera del recorrido de esta app. Los registros comerciales se conservan para la futura plataforma. Los hitos anteriores describen la evolución, no accesos comerciales vigentes.

Para preparar el esquema recibido en otra instalación: `python harness/prepare-intermediate-template.py "E:\Descargas\PLANTILLA.docx"`. Verifica la huella de la plantilla antes de extraer el original al volumen privado; no incorpora el DOCX ni sus imágenes a Git.

Clon independiente de `Epsilon15C/HPI_Innovation`, base `f90e4986b19a2821b2e4014b5799eb00c8d4316d`, rama `codex/flujo-informes-local`. Trabajo iniciado el 19-10-2026, America/Lima. Conserva la aplicación histórica y añade informes y búsqueda semántica locales, sin conexión ERP ni Gemini.

Consulta el [hito 02](docs/HITO-02-main-ot-clientes-word.md) para la integración de main, Word, Clientes y OT, cotización vinculada e historial PostgreSQL. La [validación del JSON de Darwin](docs/VALIDACION-JSON-DARWIN-2026-10-21.md) conserva las entradas pendientes de revisión.

El [hito 03](docs/HITO-03-gestion-archivos-word.md) incorpora **Gestión de datos**: clientes/contactos, equipos, OT y diccionarios con búsqueda y editores flotantes. Clientes y equipos admiten notas y campos adicionales opcionales. Editar un maestro conserva los datos de informes anteriores; seleccionar un equipo rellena sólo sus campos de identificación.

El [hito 04](docs/HITO-04-valores-informes.md) añade captura automática para análisis posterior: `local_hpi.report_learning_samples` conserva valores JSONB por versión y `local_hpi.report_learning_events` registra guardar/cerrar/reabrir, estado de emisión reportado y Word/PDF archivados. Las fotos quedan referenciadas a su versión fuente. No hay backfill automático del histórico; la captura empieza con nuevas acciones. Muestras pendientes de revisión, sin entrenamiento ni proveedores externos. [Contrato R58](specs/005-aprendizaje-informes.md).

Los informes guardados tienen código estable **INF**, versión **V** y acción **Archivos**. Cada PDF/Word archivado recibe un código **ARC**, nombre único y SHA-256; puede recuperarse sin regenerarlo. Ejemplo: `Informe_OT-2321_EV-2324_V1.docx`. INF/ARC quedan en la app; si hay otros bytes para esa versión se añade ` (2)`. Los archivos antiguos también descargan con nombre simple sin modificar sus bytes. Cambios pendientes se descargan como `sin-guardar` y requieren guardar explícitamente para archivar una versión. El cierre Finalizado sigue bloqueando edición y permite descargar. Contrato: [R55–R57](specs/004-gestion-archivos-word.md).

## Abrir

El [hito 11](docs/HITO-11-paginacion-logs.md) unifica la paginación del preview/lector y estiliza el listado. Las pruebas usan PostgreSQL efímero `test-db`, separado de la BD de trabajo; sus errores negativos se conservan en `.local/validation/test-db.log`. [R78/R79](specs/011-paginacion-logs.md).

El [hito 10](docs/HITO-10-campos-carga-imagenes.md) añade **Otro** con casilla, simplifica el nombre a **Administración** y corrige cargas de fotos que podían quedar esperando. El preview omite datos que no utiliza. Hay 13 JPG reales para subir en `entrada-proveedores/OT-2321/Imagenes`, con índice privado de origen. [Contrato R74–R77](specs/010-campos-manuales-administracion.md).

El [hito 09](docs/HITO-09-interfaz-limpia-ot.md) aplica R72 a Proveedores/Ofertas: tarjetas resumidas y Detalle desplegable. Un panel compacto permite buscar/enlazar una OT o crearla con datos mínimos. El vínculo conserva snapshot y versión SOL, sin modificar el informe de origen. [Contrato R73](specs/009-proveedores-ofertas.md).

El [hito 05](docs/HITO-05-rag-pipeline-admin.md) incorpora **Administración** en la barra lateral: fuentes y fragmentos, trabajos, modelo y búsqueda. Usa embeddings locales y PostgreSQL/pgvector. En componentes, **Antecedentes y sugerencias** recupera textos con citas y permite añadirlos con un clic y deshacer. Primera modalidad extractiva: el técnico elige textos históricos; no hay generación libre ni diagnóstico automático. [Contrato R59–R62](specs/006-rag-admin.md).

El [hito 06](docs/HITO-06-visor-3d.md) incorpora el visor, simplificado después por Bryan: un botón pequeño **Vista 3D** en Componentes/Control dimensional abre una pieza encuadrada, sus cotas existentes y giro/zoom/restablecer. El esquema original 2D sigue disponible. Ventana compacta sin controles avanzados; consulta **sin escala**, valores/unidades literales y sin guardado de cambios en el informe. [Contrato vigente R63–R66](specs/007-visor-3d-propuesta.md).

La fase 2 comienza en **Cotizaciones** con requerimientos internos: crear desde la versión actual de un informe guardado o con entrada manual, editar repuestos aparte y conservar versiones con código SOL. No envía solicitudes ni registra compras. [Hito 07 y validación](docs/HITO-07-fase2-requerimientos.md), [contrato R67/R68](specs/008-fase2-requerimientos.md), [diez mejoras y secuencia](docs/FASE-2-MEJORAS.md).

El [hito 08](docs/HITO-08-proveedores-ofertas.md) añade **Proveedores** y **Ofertas por ítem** en Cotizaciones: contactos/procedencia, varias ofertas por fila SOL/versión, precios decimales exactos, estados y versiones inmutables. Por consultar no implica contacto ni precio recibido. [Contrato R69–R71](specs/009-proveedores-ofertas.md). Carpeta local para pegar textos y copiar fotos/documentos por OT: [entrada-proveedores](entrada-proveedores/LEEME.md). Preparar con `./harness/prepare-supplier-inbox.ps1 -OT 2321`; conserva archivos existentes y excluye su contenido de Git/Docker. La bandeja no importa ni adjunta automáticamente los archivos.

Con Docker Desktop activo, desde esta carpeta:

```powershell
./harness/start-local.ps1
```

Abrir **http://127.0.0.1:5183**. La aplicación principal conserva el shell React original e integra el selector OT, diccionario y guardado de ficha/fotos en PostgreSQL. El formulario tiene cuatro secciones con Siguiente manual y mini resumen. Tras la cuarta sección, Ver reporte completo permite ver las hojas, guardar y descargar PDF o Word. Informes guardados permite editar borradores, finalizar y reabrir explícitamente la edición.

El preview se actualiza al editar, con saltos de página, máximo ocho fotos por hoja, giro/ampliación y checks de revisión. La barra izquierda y el preview se ocultan por separado. Finalizado bloquea edición; no equivale a aprobación técnica ni emisión. El lector genera Word editable desde la plantilla de main. Las aprobaciones técnicas heredadas conservan su alcance pendiente.

El [detalle del hito 01](docs/HITO-01-flujo-informes-local.md) registra alcance, pruebas, límites y las diferencias pendientes de la barra lateral original. **http://127.0.0.1:5183/local.html** conserva el prototipo inicial de importación/corpus y exportación HTML/JSON. La jerarquía OT → tareas → informes y el ERP externo siguen pendientes.
El script crea una clave local en `.env` si falta; no la imprime. PostgreSQL sólo está accesible dentro de la red Docker. Detener con `docker compose stop`; volver a iniciar con el mismo script. La base permanece en el volumen `hpi-informes-local_pgdata`; no borrar ese volumen para reiniciar.

El arranque prepara también la clave del panel en `.local/rag/admin-access.txt`, privada y excluida de Git. Entrar desde Administración RAG con esa clave; cerrar sesión la retira de la memoria del panel. Es acceso de administración local, no un sistema empresarial de usuarios/roles. La primera carga descarga pesos públicos del modelo fijado a `.local/rag/models/`; las consultas y los informes se procesan dentro de Docker.

Para incorporar nuevos ejemplos: guardar el informe o colocar los JSON estructurados en la carpeta privada de importación → **Preparar índice completo**. El pipeline sincroniza, segmenta y vectoriza sólo pendientes. Los catálogos de Darwin, las muestras R58 y las altas manuales empiezan sin seleccionar: revisar y habilitar la fuente con una nota. Los informes históricos están disponibles como antecedentes pendientes de revisión. Un cambio de contenido deshabilita la selección anterior; hay que revisar y habilitar otra vez. Cancelar conserva el avance válido; Reintentar crea otro trabajo sin duplicar vectores. El índice se actualiza por acción admin, sin programar trabajos externos.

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

TDD guarda evidencia red/green en `.local/validation/`. El primer script recrea **únicamente el servicio `test-db`** del perfil `test`, con base hpi_test en tmpfs, ejecuta dominio/integración en runner efímero y conserva sus logs antes de retirarlo. No usa el volumen ni recrea bases del servicio db de trabajo. Requiere reconstruir la imagen API al cambiar pruebas/código: `docker compose build api`. Los ERROR de contratos negativos quedan en test-db.log; no son errores de la BD de trabajo.

El segundo conserva un dump y lo restaura en `hpi_restore_check`, comparando conteos y huellas de filas de clientes, equipos, OT, fichas, versiones, archivos, muestras y las siete tablas RAG. Ejecutarlo sin trabajos activos para comparar un estado estable. También hay que respaldar `.local/data`, `.local/imports` y `.local/rag/models` para conservar originales, entradas y caché, y `.env` por separado en ubicación privada. El dump incluye las fichas/fotos guardadas en JSONB y los Word/PDF archivados. No se ha configurado respaldo remoto. Las copias de entrega viven en `entregables/`, excluido de Git.

## Límites del modo local

Se implementó la base del flujo azul: alta/edición, componentes dinámicos, fotos asignables, lecturas manuales, tipo/gráfico, persistencia, versiones y exportación pendiente de aprobación. La posición de foto agrupa y ordena evidencia dentro del componente; no es un editor libre de páginas. Los gráficos sólo muestran lecturas numéricas no negativas con unidad común; no determinan conformidad.

La plantilla final y las tablas históricas necesitan revisión humana. La aprobación por roles, interfaz ERP, OCR adicional, generación libre con LLM y diagnóstico automático de fotografías no están implementados en este modo. Los embeddings y la recuperación extractiva sí operan localmente. Word editable ya se genera en el lector; falta el cotejo final de geometría/esquemas dimensionales con el original. La precisión técnica de la extracción no se deduce de compilar o pasar pruebas. El login local y los enlaces limitados están implementados; el despliegue externo requiere HTTPS, dominio, respaldos y operación. Cuentas empresariales e invitaciones por correo permanecen pendientes; el historial por enlace de panel ya funciona.

## Conjunto 3D y realce local

Componentes evaluados → Vista 3D reúne piezas esquemáticas, permite mostrar una/varias, separar y añadir una forma básica. Añadir punto vincula una superficie con fotos propias y observación; Guardar informe conserva las marcas con su revisión. Desde el reporte completo se consultan sin edición. La foto abre original/realce: arrastra una zona, aplica contraste/iluminación/grises/bordes y descarga PNG/receta JSON separados. También disponible en Ampliar fotografía → Ver detalle / realce. Sin reemplazar evidencia, CAD real ni diagnóstico automático. [Uso, SDD/TDD y límites](docs/HITO-13-conjunto-hallazgos-realce.md).

Las vistas del punto ahora recuerdan zona, filtros, orientación y colores al cerrar la comparación. Guardar avance/informe persiste esos ajustes en PostgreSQL. Cada foto y punto tiene su receta independiente; el reporte de consulta permite explorar sin sobrescribirla. Bordes ofrece Sobre la foto/Fondo uniforme, umbral y colores de un clic/personalizados. [Uso y validación](docs/HITO-14-vistas-por-punto-bordes.md).

Para inspección específica se añaden Detalle natural, Marcas oscuras y Rayas con dirección/escala/limpieza de ruido. Contorno señala el límite sin tapar el interior. Los JPEG/PNG pequeños conservan sus bytes al cargar. La copia QA EV-2329/OT2321 está en Guardados como INF-000008/V0001, con tres puntos y cuatro vistas; recetas y PNG coincidieron exactamente después de guardar/reabrir. [Prueba real y límites](docs/HITO-15-inspeccion-localizada-prueba-real.md).
