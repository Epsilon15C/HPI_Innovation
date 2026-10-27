# Zonas en el contexto de recuperación

R166 · 25-10-2026 · America/Lima. Rama `codex/flujo-informes-local`.

Un listado general podía aportar «Pulido de asiento de oring en tomas» al consultar el pistón de OT 2349, aunque su observación y recomendación no nombran esa zona. Compartir la acción pulido no establece esa relación. Se cotejó el literal en el PDF original OT 2182, página 6; aparece en Maquinados y recuperaciones, sin vínculo documental al pistón consultado. Esto identifica falta de contexto, no una imposibilidad geométrica.

## Comportamiento y datos

Las consultas nuevas exigen que las zonas específicas reconocidas en una referencia aparezcan también en la observación o recomendación actual. El criterio actúa después de pieza/etapa/trabajo y antes del ranking/límite, y se vuelve a comprobar al preparar o resolver textos. Una referencia genérica sigue disponible para revisión. No se consulta el cliente ni otra pieza para dar por mencionada una zona.

`rag_region_scope_configs` conserva versiones inmutables en PostgreSQL; activar otra requiere versión coincidente. El vocabulario inicial contiene seis entradas de contexto: toma/puerto, bocina, rótula, cáncamo, espiga y rosca/agujero roscado. Son términos de los documentos/catálogo recibidos y señales de contexto propuestas, sin aprobación mecánica. No se equiparan bocina/rótula ni cáncamo/horquilla. El catálogo recibido continúa sin seleccionar para recuperación. La fuente privada `02_catalogo_hallazgos_y_zonas.json` conserva SHA-256 `85830f7544d34858673fe69c7ba5a521ea9dfc195db750090fae1e67522d9045`.

El algoritmo recibe las entradas desde la tabla, sin excepciones por OT o cliente. Reconoce palabras completas, acentos y plurales sencillos. El rol **Requiere mención** aplica el filtro; **Sólo referencia** conserva una entrada informativa. Administración → Vocabularios → **Zonas** reutiliza tarjetas, edición flotante, prueba de texto, revisión de diferencias, confirmación única e historial. Probar, cancelar y descartar no activan ni llaman modelos.

Los índices nuevos usan `frozen-search-index-v3` y `context-candidates-v2`, con snapshot del vocabulario, texto contextual y contador `regionRejected`. Recibo, resumen y contexto deben coincidir. Las políticas v1/v2 mantienen su reproducción anterior. Una consulta sin el criterio actual o con vocabulario obsoleto se puede leer, exportar y reproducir; para generar o resolver textos nuevos exige buscar otra vez antes de modelos/escrituras. La procedencia aplicada previamente continúa guardable con sus snapshots originales.

El paquete de generación conserva el límite de 6.000 bytes y tres referencias. Sólo añade la huella al foco; no envía el vocabulario completo, vectores, fotografías o cabecera comercial al generador. El filtro no requiere otra inferencia ni activa OpenAI/Jev.

## Pruebas

Rojo observado: 35 trabajos específicos mejor puntuados ocupaban los tres resultados y desplazaban un trabajo genérico válido. La implementación conserva ese genérico y cuenta 35 descartes de zona antes de ordenar. Otros casos comprueban mención positiva, alias arbitrarios, roles, límites, duplicados/solapamientos, instrucciones, huellas, versión coincidente, preview sin escritura, historial, inmutabilidad y rechazo de contexto obsoleto antes de modelos. Alterar texto, criterio, miembro o contador impide verificar el índice.

Resultado final: **356/356 pruebas** en `hpi_test` nuevo sobre tmpfs, retirado al terminar. API y tres entradas web compiladas. La primera pasada intermedia tuvo dos fixtures incompatibles con el criterio nuevo: R161 ahora usa una superficie lateral genérica para aislar la selección de fuentes; R164 incorpora el perfil vigente para que su negativo alcance la comprobación de origen. No se relajó el filtro. Permanecen los avisos de compilación por tamaño del visor y una importación estática/dinámica previa; no se atribuye optimización de ese paquete a este incremento.

Comparación SELECT-only: cada par usa el mismo corpus, perfiles de pieza/trabajo, consulta y vectores archivados; sólo cambia el criterio de zonas. La rama sin zonas reconstruye exactamente el índice/paquete R165.

| OT y pieza | Candidatos R165 | Candidatos R166 | Descartes de zona | Resultado observado |
|---|---:|---:|---:|---|
| 2321 · Pistón / émbolo | 313 | 216 | 97 | Conserva las tres referencias |
| 2328 · Tapa principal | 33 | 31 | 2 | Conserva referencias de tomas/roscas mencionadas |
| 2349 · Pistón | 15 | 9 | 6 | Sustituye el trabajo de tomas por una referencia de pulido/limpieza de diámetros |
| 2323 · Pistón | 16 | 10 | 6 | Conserva las tres referencias |

Cuatro consultas reales nuevas coinciden con esos resultados y tamaños; ninguna edición de informe, aplicación de propuesta o valoración técnica. Paquetes de 3.064, 3.297, 3.080 y 3.011 bytes respectivamente. OT 2349 usa 24 tokens del vectorizador local; no son tokens de un LLM externo ni ahorro económico medido.

Navegador: prueba de texto negativa/positiva, cambio de rol en borrador, comparación/cancelación/descarte e historial con versión 1 conservada. Consulta real OT 2349 creada/verificada/descargada, recarga y reapertura desde Consultas recientes con mismo ID, referencias y contadores. Descarga y servidor iguales en todos los campos; archivo descargado SHA-256 `7c33081554bd245bf3ff4201eb5f4df31f4894129cb2184d38b997847c959535`. Cuatro exportaciones R165 conservan todos sus campos exactamente. Consola sin advertencias/errores observados. Viewport 391×844: documento 376px, panel/resultado 316px y seis tarjetas sin desbordamiento medido. Se restableció el viewport y se cerraron ambas sesiones y la pestaña temporal.

`Page.captureScreenshot` volvió a agotar su espera. La comprobación de interfaz es funcional y de geometría DOM; no se afirma revisión visual por captura ni prueba en teléfono real.

## Conservación y operación

Antes de activar, las 52 tablas/nueve secuencias coincidían con el respaldo R165 restaurado. Tras migrar, todas esas tablas/secuencias permanecieron exactas; sólo se añadió el vocabulario con una fila y su secuencia. Después de las consultas y de cerrar las sesiones QA, 50 tablas previas siguen exactas, incluidas fotos/contenido/versiones/corpus/configuraciones/clasificaciones/propuestas/entregas. Las 91 consultas y 13 índices anteriores conservan sus filas exactas. Sólo se añaden cuatro consultas/cuatro índices: total 95/17, 53 tablas y diez secuencias. El vocabulario activo no cambió durante la prueba nativa.

Auditorías sin fallos: 35 consultas reproducidas/17 índices/3.780 miembros; intención 13 contextos/dos perfiles/una abstención/35 referencias; 12 propuestas/tres subconjuntos/32 párrafos; tres conjuntos/86 casos/diez grupos; cobertura documental cinco fuentes/161 fragmentos/118 con pieza/43 generales. Los conjuntos siguen sin etiquetas técnicas independientes; no se calcula precisión.

Evidencia privada en `.local/validation/r166-*`, fuera de Git. Respaldo final `.local/backups/delivery-20261025-161732` restaurado en tmpfs: 53 tablas/diez secuencias exactas, dump SHA-256 `492fbfff6fcdf1d734290ed2e1380500b39412015959b38204a7d9fb9559ef07`. Índice fotográfico conservado con hash `6c6823fcaa8f496e01766aa61328b15726b5c35fb9f8b54b436b73d0face9c88`. Sin cambios de compositor ni nuevas exportaciones Word/PDF, sin claves/solicitudes externas y sin despliegue cloud. La API/worker/web se activaron sólo localmente; vectorizador conservado. Contenedores API/worker `7e3104353155`, web `2c8acb53acc7`; la base final coincide con el respaldo después de la última comprobación. Logs desde la activación sin marcadores de error/fatal/panic/exception. Se retiraron los 18 temporales propios de la API y el dump temporal de PostgreSQL; evidencia y respaldo privados conservados.

## Límites y siguiente trabajo

El criterio no comprende negaciones, relación de cada acción con cada zona ni toda variante lingüística. Términos no reconocidos o referencias genéricas aún requieren revisión. Mencionar una zona no aprueba un trabajo. Los casos de esta comparación son QA conocido, no una reserva ciega ni una medición de pertinencia mecánica. Continúan contradicciones, evaluación/calibración independientes, 38 fuentes por cotejar y ocho informes sin vínculo de origen comprobado. Acceso real Jev/OpenAI, cobertura de guardas de generación, UX/operación/análisis/3D y el objetivo completo permanecen activos.
