# Hito 32 · Conjunto de evaluación y revisión

Implementado y validado localmente el 25-10-2026, America/Lima (UTC−05:00), en `codex/flujo-informes-local`. [Contrato R137](../specs/030-madurez-asistencia-segura.md). El objetivo completo de madurez continúa activo.

## Uso

Abrir **Administración → Clasificadores → Revisar casos**. Preparar conjunto conserva la configuración y las versiones actuales de los informes. Seleccionar un conjunto anterior lo reabre desde PostgreSQL. Estas acciones no ejecutan modelos ni cambian informes, colores o entregas.

La selección de Pieza muestra sólo casos disponibles. Observación y recomendación aparecen al lado, con niveles, revisor y motivo. Registrar revisión añade una versión; Dejar pendiente retira la etiqueta vigente mediante otra versión. Una pestaña con revisión anterior recibe 409 y puede Actualizar. El nombre del revisor es declarado: no equivale a identidad certificada ni aprobación industrial. No se muestran predicciones de la pieza en este formulario antes de etiquetarla.

Evaluar local se habilita después de registrar la revisión. Ejecuta la pieza/versiones/configuración congeladas, aunque luego cambie la configuración activa. La propuesta se conserva en el historial existente, sin aplicarla al informe. Los proveedores externos siguen en Comparar y requieren su configuración privada; este incremento no los ejecuta en lote.

## Selección y trazabilidad

El servidor proyecta sólo identidad y textos desde PostgreSQL, sin descargar fotos ni datos del cliente. Resuelve sourceId, hash y OT contra las fuentes del corpus. Excluye documentos u OT usados en ejemplos, texto o cláusulas normalizados coincidentes, duplicados de documento/texto, fuentes desconocidas, OT discordantes, texto vacío, inseguro o fuera de límite. Los motivos se conservan incluso si hay varios para una pieza. La selección usa reglas generales; no hay excepciones por OT ni colores fijados por informe.

Una fuente de ejemplo no verificable impide declarar independiente el conjunto. Los diez criterios iniciales sin documento sólo se reconocen por coincidencia exacta de ID/nivel/texto con el JSON conservado en `170_work_classification.sql`. El conjunto conserva referencia y SHA-256 del archivo, hashes de esos criterios, configuración/hash e inventario de fuentes/hash. Cualquier otro ejemplo sin procedencia se considera desconocido. No se modifica la configuración activa para añadir estos datos.

Normalizar NFKD, diacríticos, formato invisible, mayúsculas, espacios y puntuación detecta copias exactas normalizadas. No detecta todas las paráfrasis ni prueba independencia estadística, ausencia de contaminación del preentrenamiento o calidad industrial. La separación se refiere a los ejemplos de esta configuración y al corpus disponible.

Tablas nuevas: `decision_datasets` y `decision_dataset_reviews`, ambas inmutables. Las revisiones usan bloqueo transaccional y versión esperada por caso. El conjunto conserva cada entrada/hash y versión; las etiquetas se registran por separado y nunca proceden automáticamente de una predicción. Acceso protegido por sesión de trabajador y clave de Administración existentes.

## Resultados reales y métricas

Se preparó y reabrió un conjunto real de **63 piezas: 10 disponibles y 53 excluidas**, todas sin etiqueta técnica registrada. Configuración 2 con 50 ejemplos intacta. Motivos: 37 sin fuente verificable, 36 con texto repetido, 14 vacías y dos duplicadas; las cifras se superponen.

| Informe / OT | Piezas disponibles |
|---|---|
| INF-000010 / 2323 | Pistón |
| INF-000011 / 2328 | Pistón |
| INF-000021 / 2325 | Tapa principal, pistón |
| INF-000022 / 2333 | Tapa principal, elementos sellantes y accesorios |
| INF-000023 / 2349 | Camisa, vástago, tapa principal, elementos sellantes y accesorios |

Las dos evaluaciones anteriores se mantienen. Una coincide con una entrada disponible: abstención local de sellos OT 2333, política histórica v1. La otra queda fuera por coincidencias textuales con ejemplos; no se fuerza su inclusión. Resultado actual: **1/10 evaluadas, 0 clasificadas, 1 pendiente, exactitud sin dato**. Preparar/reabrir no llamó a modelos; no se generaron etiquetas ni nuevas inferencias reales durante esta prueba.

Las métricas separan proveedor, modelo solicitado/resuelto, perfil local, política completa/hash y configuración. Requieren entrada/hash idénticos. Por grupo se usa la evaluación más reciente de cada caso; no se duplica su peso por reintentos. Se informa proporción evaluada, cobertura, abstenciones y no disponibles. Exactitud por conjunto de niveles y precisión/recobrado por clase se calculan sólo sobre piezas revisadas y clasificadas, con su denominador. Las abstenciones revisadas se cuentan aparte. Sin etiquetas, valores null/—; no se convierte coseno en probabilidad ni se presenta calibración.

## Validación y conservación

- Rojo de negocio: la operación de preparar no existía, respuesta 404. Verde final **207/207** en PostgreSQL efímero nuevo. Incluye separación documento/OT/texto/Unicode, origen incompleto, combinación de niveles, etiquetas pendientes, conflicto 409, retirada, autorización, inmutabilidad, configuración congelada y métricas con aciertos/errores/abstención/modelos separados.
- API y tres entradas web compiladas en Docker. `docker inspect` confirma API/rag-worker con la misma imagen `sha256:e5310c62a15e83dbf01e43892bdff86f1e4a24abd1349cb7c61f54142c411b25`; web `sha256:6e8f3f6407d1a643ff4d6451ca8dfa02a33bbb0efc4bd93f5059a34fdfcce8da`. Son los identificadores activos del índice de imagen; los manifiestos de plataforma individuales están en los logs de compilación.
- Preparación en la interfaz, cambio de pieza sin arrastrar casillas, recarga/entrada nueva y reapertura comprobadas. En 391 px: documento 376 px, panel/formulario 316 px, sin desborde observado. Consola del recorrido sin errores ni advertencias observados; sesiones QA cerradas.
- Script de sólo lectura cotejó cada texto con su versión y reprodujo exactamente las 63 selecciones/motivos. Cero revisiones reales inventadas. Las **43 tablas anteriores y siete secuencias permanecen idénticas** tras cerrar las sesiones de prueba. Dos tablas nuevas: un conjunto y cero revisiones. Informes/versiones/fotos/colores/puntos/entregas sin cambios.
- Respaldos previo `delivery-20261025-012712` (43 tablas/7 secuencias) y final `delivery-20261025-013642` (45/7) restaurados idénticos a cada origen; restore-db efímero retirado. La evidencia final conserva el conjunto nuevo y las cero revisiones reales.

Evidencia privada en `.local/validation/dataset-*`: rojo/verde, compilación, selección real, conservación, reapertura, consola y capturas. Textos de informes, fotos, claves y respaldos fuera de Git. No se repitieron PDF/Word/3D porque este incremento no modifica informes, exportación o visor.

Continúan revisión técnica de las diez piezas, ampliación a más documentos/puntos, comparación real de Jev/OpenAI y calibración, generación tipada con contexto/uso medido, controles operativos y análisis/3D. No se llamó a una API externa ni se configuraron claves. Preparar el conjunto no demuestra exactitud ni completa el objetivo general.
