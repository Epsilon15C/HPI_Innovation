# Estado — Cotizaciones inteligentes HPI

## Objetivo
Pedido vigente de Bryan, 24-10-2026, America/Lima: aplicativo independiente parecido al de informes, con carpeta propia, SDD/TDD y Docker. Gestionar cotizaciones por OT, ítems y proveedores; reunir comunicaciones y documentos, mostrar semáforos y cobertura gráfica y dar seguimiento a ventas con recordatorios. Investigar similares y preparar integración LLM con contratos tipados.

Ampliación del mismo pedido: logo/paleta HPI, usuarios/contraseñas/permisos, panel de administración, historial de entradas/resultados por usuario y servidor PostgreSQL compartido. Bryan eligió rama nueva en HPI_Innovation. No se cambia el aplicativo de informes.

## Pendientes y resultado de la base
- [x] Investigar Odoo, ERPNext, RFQ y contratos tipados; [fuentes y decisiones](modules/cotizaciones/docs/REFERENCIAS.md).
- [x] Instalar Specify 1.1.0 y skills SDD/TDD del módulo; [especificación](modules/cotizaciones/specs/001-base/spec.md), [plan](modules/cotizaciones/specs/001-base/plan.md) y [mapa R01–R13](modules/cotizaciones/specs/001-base/tasks.md).
- [x] Implementar OT/ítems/proveedores/solicitudes, respuestas y adjuntos originales, ofertas por fuente, matriz con semáforos, agenda, borradores y versiones históricas.
- [x] Implementar cuentas admin/ventas/lectura, scrypt con sal, cambio inicial obligatorio, sesiones opacas y revocación, bloqueo temporal y panel de usuarios.
- [x] Reutilizar servidor PostgreSQL existente con base y rol exclusivos. Trabajo `hpi_quotes`; pruebas `hpi_quotes_test`, con rol distinto. Sin segundo servidor PostgreSQL.
- [x] Validar 13 pruebas de dominio/contraseñas, 18 comprobaciones de integración desde esquema vacío y recorrido de navegador de OT a ítem cotizado/100 %. Corregida regresión visual de fechas. [Validación y límites](modules/cotizaciones/docs/VALIDACION.md).
- [x] Generar respaldos privados; restauración de prueba con nueve tablas/dos secuencias idénticas. Retirar contenedor/base temporales de QA.
- [x] Documentar adaptadores estándar y validación Zod de propuestas LLM; sin envío ni conexión externa.
- [x] Publicar y verificar [rama `codex/cotizaciones-inteligentes`](https://github.com/Epsilon15C/HPI_Innovation/tree/codex/cotizaciones-inteligentes) en el repositorio privado HPI_Innovation. Commit de implementación `f85232ffdf6eef0dce158bac83f77f889ccd410e` idéntico al remoto. Sin fusión ni despliegue externo.

## Siguientes integraciones del pedido, aún sin activar
- [ ] Bryan cambia su clave inicial y designa cuentas/responsables; revisar visualmente escritorio ancho y teléfono de 391 px (la revisión real actual fue a 622 px).
- [ ] Facilitar muestra y acceso autorizado de WhatsApp/correo/portales para implementar conectores reales, firmas/webhooks y reglas de envío.
- [ ] Elegir proveedor/modelo y criterios de extracción/equivalencia para OCR/LLM, conservando fuente y revisión humana.
- [ ] Cerrar contrato SOL/OT con informes y ERP antes de conectar sus datos.

## Último avance
Implementado y validado localmente en http://localhost:5180. Checkout independiente basado en main `99566182fdf9cabc40db864fbe642e32429ced9c`; rama `codex/cotizaciones-inteligentes`. Código del módulo en `modules/cotizaciones`; único estado en esta raíz Git. [Guía de uso](modules/cotizaciones/README.md). Espacios trabajo/demo vacíos, cuenta inicial bryan con cambio obligatorio; clave privada en `modules/cotizaciones/.local/acceso-inicial.txt`. Un contenedor adicional: muestra de 68,67 MiB, no medición de capacidad. Historial PostgreSQL con actor, entrada, resultado, fecha, snapshot y hash. Sin canales automáticos, LLM externo, ERP, compra ni despliegue público.

La revisión automática rechazó crear una cuenta administrativa temporal en trabajo; se completó la revisión en la base desechable con los usuarios de la suite. El contenedor de QA y su base de restauración ya se retiraron. No hay bloqueo para usar la base local. Fecha: 24-10-2026 23:38, America/Lima (UTC-05:00).

## Siguiente paso
Bryan puede iniciar sesión, cambiar la clave inicial y cargar el ejemplo en Demostración o registrar sus primeras OT en Mi trabajo. Siguiente incremento funcional: conectar un canal autorizado con muestra representativa y evaluar extracción bajo los contratos ya definidos.

## Frente Ejemplo completo y mejoras prácticas de UI/UX · 25-10-2026

Pedido vigente: abrir una OT con varios ítems/proveedores, respuestas parciales, semáforos y recordatorios; incorporar más mejoras de interfaz, colores, labels y funcionalidades prácticas. Este frente continúa la base anterior y no activa integraciones externas.

- [x] Especificar R14–R20 antes del código y mapear reglas, componentes y pruebas en [SDD 002](modules/cotizaciones/specs/002-seguimiento-ux/spec.md) y [tareas](modules/cotizaciones/specs/002-seguimiento-ux/tasks.md).
- [x] Mejorar semáforos con icono/texto, cantidades ofrecidas/requeridas/faltantes, filtros por estado/proveedor/búsqueda y vistas Matriz/Por ítem. Respuesta recibida y cotización completa se distinguen; tarjetas por proveedor muestran cobertura y próxima acción.
- [x] Añadir agenda filtrable por estado/responsable/búsqueda, fecha Lima y vencimiento relativo; completar/reprogramar/posponer un día/copiar seguimiento y acceso a conversación.
- [x] Preparar [ejemplo interactivo](http://localhost:5180/?ejemplo=1) sin credenciales ni cuentas adicionales: cuatro ítems/tres proveedores y canales, parcial explícito, revisión y sin respuesta, recordatorios vencido/programado/completado. Cambios durante la visita; no escribe en PostgreSQL ni envía mensajes. El espacio autenticado conserva persistencia.
- [x] TDD rojo de resúmenes/filtros/labels/vencimientos → 23 pruebas unitarias verdes. API/PG desechable: 19 comprobaciones verdes; URL de ejemplo no abre API privada. Build/Docker y estados/revisiones/hashes work/demo conservados.
- [x] Navegador real: filtro de revisión/proveedor, Matriz/Por ítem, faltante de tres bujes; respuesta/oferta nuevas llevaron cobertura 50 → 75 %; completar recordatorio cambió vencidos 1 → 0 y completados 1 → 2, con historial temporal. Escritorio 1280 × 720 sin desbordamiento global. [Evidencia y límites](modules/cotizaciones/docs/UIUX-002.md). Revisión real de 391 px sigue pendiente.
- [x] Publicar el incremento en la rama `codex/cotizaciones-inteligentes`; commit de implementación `83a1a3533db1a3baa83f55ad9b59da44f7f1cd92` idéntico en local y GitHub. Bundle Docker revisado en 5180, cero errores de ejecución asociados a esa dirección; servidor temporal 5182 cerrado.

Resultado: incremento implementado y validado localmente; servicio en 5180 y ejemplo en `/?ejemplo=1`. No hay usuario temporal de QA, cambio de contraseña personal, migración de datos, envío ni despliegue externo. Se conserva una sola base/rol de trabajo en el servidor PostgreSQL compartido. Fecha: 25-10-2026, America/Lima (UTC-05:00).

Siguiente acción: revisar el ejemplo mediante sus cinco accesos de recorrido y recoger ajustes de Bryan. Datos reales se registran desde el acceso autenticado; canales/LLM/ERP siguen según sus permisos y contratos. Estado único en esta raíz; rama codex/cotizaciones-inteligentes.

## Frente Ingesta multimodal · objetivo vigente

Pedido: completar el flujo de texto, voz/audio, fotografías, PDF y tablas; OCR/ASR/LLM local, contratos claros, revisión, tabla estandarizada y gestión de cientos de ítems. [SDD 003](modules/cotizaciones/specs/003-ingesta-multimodal/spec.md) conserva el alcance completo.

- [x] Registrar requisitos R21–R34 y plan de implementación; preparar contrato de extracción estricto y pruebas de normalización/evidencia.
- [x] Implementar cola persistente PostgreSQL con lease/heartbeat, reintentos/cancelación, ejecuciones y fuentes originales; API protegida, corrección con CAS, aplicación transaccional/idempotente y tabla paginada. Imagen actual: 42 pruebas unitarias, diez comprobaciones de ingesta y 19 de regresión base verdes. Siete regresiones Python y cuatro comprobaciones PostgreSQL de checkpoints; nueve comprobaciones API del historial.
- [x] Ejecutar worker real con texto, PDF nativo/escaneado, PNG y WAV: cinco filas; CSV estándar: 500 filas. Originales, segmentos, OCR, transcripción y llamadas al modelo se conservaron en pruebas. Evidencia privada `.local/validation/multimodal/smoke-report.json`; no son documentos de proveedores reales.
- [x] Restaurar respaldo del lote en hpi_quotes_test: 18 tablas, seis fuentes y 505 filas. Respaldo privado SHA-256 FD833CCBC4E998F543F82C848D7EA4819BCA9BCDCCE21721B384E952E196D472. La regresión posterior se ejecutó desde esquema vacío; el lote se restauró otra vez para QA visual.
- [x] Revisar Entradas en navegador: pegar texto → cola → fila; PDF junto a página; WAV reproducido, corregido según referencia sintética y aplicado; PNG cargado desde selector, revisado y aplicado. Lectura y equivalencia técnica separadas, coma decimal normalizada sin adivinar valores ambiguos. Canal WhatsApp importado conservado en la oferta. QA en localhost:5184 usa sólo hpi_quotes_test y sus usuarios existentes.
- [x] Comprobar 500 filas CSV → requerimiento/ítems → solicitud → 500 filas XLSX → ofertas por lotes con replay; añadir faltante 501 conserva las ofertas y permite recordatorio. Matriz de 50 filas en DOM, Entradas de 25 y selector con 501 seleccionados conservados al buscar. Semáforos quedan pendientes de revisión técnica.
- [x] Integrar y evaluar Qwen3-4B local, Tesseract y ASR small/medium/turbo con formatos reales y casos sintéticos difíciles. Prompt 1.2 corrigió referencia/cita del caso nativo. Caché Docker propia, GGUF/hash verificados; modelo observado listo a 5,704 s y petición tras reposo 24,472 s. Pipeline turbo agrupado y normalizador 1.2 verificados: precio/año correctos, cantidad dudosa pendiente de aclaración.
- [x] Interrumpir worker real tras bloque 1 de TXT de 12 líneas; reintento conserva ejecución fallida y reutiliza ese bloque. Resultado: 12 filas, referencias únicas, cantidades/precios/vigencia y coincidencias exactas; enlace a llamada anterior en perfil del bloque. Evidencia privada checkpoint-runtime-result.txt.
- [x] Actualizar aplicativo local 5180 y activar procesador propio. Salud comprobada; work/demo conservan revisión 0 y MD5 JSON a422168184217f190687925cd735e93d, migración aditiva de nueve a 18 tablas. No se modificaron servicios de informes ni KUIDDA. Respaldos/contratos en [evidencia](modules/cotizaciones/docs/MULTIMODAL-003.md).
- [ ] Terminar y verificar la inferencia real de 500 líneas sin tabla: fuente ccdd2156-1d6d-4f96-811b-d2b902c39f3b, 84 bloques esperados, cola durable de QA. No usar el lector CSV como sustituto de esta prueba.
- [x] Confirmar pipeline turbo con perfil/modelo/revisión/hash/CPU y normalizador 1.2. Resultado de la fuente f02a8d0a-2e9d-47c6-8860-c068512fff8b: un ítem, siete frases/tiempos originales, precio 0, vigencia 2026-12-01 y cantidad null con quantity_context_ambiguous. No copia el día de la fecha como cantidad. Navegador mostró audio, siete frases, campo vacío y precio cero; unidad mal transcrita sigue pendiente de aclaración. Lectura/equivalencia empiezan falsas.
- [x] Revisar Entradas/Bandeja con navegador real en marco de 391 × 850 px: formulario, fuente, corrección, respuesta sin precio y original. Selección y reapertura de la misma fuente llevan foco/scroll al detalle; acceso directo a conversación y retorno a listas. Capturas privadas mobile-response-final.png y mobile-conversation-final.png; no teléfono físico.
- [x] Registrar respuesta del proveedor sin exigir oferta: mensaje/adjunto único, fecha del registro HPI, evento/snapshot, contexto fijo y aplicación posterior sin duplicar. Cuatro pruebas nuevas API/PG rojas → verdes con rollback exterior, sin borrar el esquema ni perder el lote activo; 42 unitarias y build verdes. QA conservó sus 504 ofertas; la respuesta negativa se corrigió con auditoría y sin aprobar equivalencia.
- [x] Comparar candidato Qwen3-1.7B Q6_K: 1/9 frente a 4B 8/9 en nueve peticiones sintéticas con esperados explícitos. Candidato descartado/detenido y contenedor temporal retirado; 4B y procesadores propios reanudados. El perfil 1.2 del lote extenso se conserva.
- [x] Corregir clasificación/impuestos negativos en prompt 1.3; caso enfocado verde con precio/moneda/plazo/vigencia null y cita completa tras rechazo de la primera cita. Mantener bruto, reintento y revisión humana; nueva regresión completa aún pendiente.
- [x] Comprobar contrato único Zod/JSON en builds de las dos imágenes: 43 unitarias y ocho Python verdes. Control de divergencia de máximo de filas rechazado y bytes restaurados. Prueba roja/verde: una política de ejecución distinta ya no reutiliza checkpoints.
- [x] Auditar 48 originales por hash, métodos/formatos y perfiles; crear PDF sintético de dos páginas con preview nativo/OCR y 25 palabras/cajas. [Auditoría R21–R34](modules/cotizaciones/docs/ACEPTACION-003.md). Dos fuentes nuevas negativas/multipágina en cola, pendientes del pipeline 1.3.
- [x] Ejecutar 19+10+4 comprobaciones API/PG desde esquema vacío en ventana respaldada; restaurar 48 originales, 504 ofertas y 22 bloques completos del TXT. Respaldo QA 140226 SHA-256 0A00B3D14C3E6B336510D0ABE7A618BAE770106DD8DC769752458A864DC19B48.
- [x] Aprobar nueve casos sintéticos con contrato 1.1/prompt 1.5/normalizador 1.3/batching 1.1/evidencia literal-spans/1.1; dos pipelines cortos y aplicación con navegador comprobados. Adoptar perfil en procesadores propios y reintentar las 500 sin mezclar checkpoints de otros perfiles.
- [x] Corregir hoja/fila de CSV/XLSX con rojo/verde, marcador de procedencia, lector completo y pipeline de dos hojas; etiquetas comprobadas en navegador. 46 unitarias y 15 Python verdes. Las posiciones históricas no se inventan.
- [ ] Completar la inferencia extensa y el cierre de aceptación R21–R34; conservar límites de calidad sintética frente a documentos/voces reales.
- [x] Publicar y verificar respuestas/UX móvil: aeda528f0aac2c8ff4815a4b8f40aeebffa316c4 idéntico en local/GitHub, rama codex/cotizaciones-inteligentes. Sin fusión ni despliegue externo.
- [x] Publicar y verificar implementación d606fdafa9cb1f6565ed5a3e94cbae543dd4074a en GitHub, rama codex/cotizaciones-inteligentes, sin fusión. Datos originales/modelos/credenciales/backups excluidos. Ajuste final de preview fotográfico: prueba roja 10,26 millones de caracteres frente a límite de dos millones → verde, resolución acotada sin alterar original/OCR; siete regresiones Python verdes y procesador de trabajo actualizado. QA continúa el TXT sin reiniciar su worker por ese cambio de preview que no usa el texto.

Resultado actual: app trabajo/QA en imagen 78d89f9b6a656cd5e7e8150c6959f75987387c9863ec9eedbd27df273ec51421; procesadores 12962bef1482741c509303ab34ca5fb0316f13b51c7cc3ee44c221de271a7238. Lector standard-table/1.1 conserva hoja/fila real; 46 unitarias y 15 Python verdes, libro de dos hojas procesado y etiquetas Repuestos/fila4 y Servicios/fila2 comprobadas en navegador. QA tiene 51 originales válidos, 505 ofertas y siete mensajes; ningún registro comercial nuevo del libro. Respaldo 162842 conservado. Trabajo/demo mantienen revisión0 y MD5 a422168184217f190687925cd735e93d; app saludable y QA health200. El TXT500 NO sigue activo: ejecución 8db97a50-bc5c-45f5-b596-9c8e3b9fd0fe falló en bloque2 tras dos timeouts y salida truncada a2048tokens, con citas amplias repetidas. Conserva un bloque actual y todos los históricos, todavía sin500 filas finales. Los nueve casos cortos aprobados no prueban esa escala. Contrato vigente separado de notas de candidatos; siguiente corrección especificada: rangos tipados de evidencia y cita literal resuelta con bruto/origen explícitos, sin reducir campos ni500 ítems. Siguiente acción: implementar esa corrección, validar nueve casos más bloque7–12 y pipelines; después repetir las mismas500 con un perfil consistente. Objetivo activo; rama codex/cotizaciones-inteligentes, sin fusión ni despliegue externo. Fecha: 2026-10-25 16:30 -05:00, America/Lima.

## Frente Operación diaria UI/UX · incremento 004

Pedido vigente: más mejoras prácticas de UI/UX, colores, etiquetas y funcionalidades. Rama `codex/cotizaciones-inteligentes`, checkout principal de este estado.

- [x] Registrar [R35–R38 y aceptación](modules/cotizaciones/specs/004-operacion-ux/spec.md) antes del código; seis pruebas iniciales y una regresión adicional rojas → verdes.
- [x] Implementar centro de atención por OT/Resumen, orden por prioridad, filtros activos, densidad y CSV con fuente/moneda/impuestos; conservar protecciones de base y ejemplo.
- [x] Revisar navegador y Docker local; registrar [evidencia y límites](modules/cotizaciones/docs/UIUX-004.md). Escritorio 1280×720 y marco de navegador real de 391 px con tarjetas, controles y formulario contextual; no teléfono físico.
- [x] Verificar 36 pruebas unitarias y 19 comprobaciones API/PG desechable; build e imagen saludables. Estado work/demo, revisiones y hashes conservados.
- [x] Guardar y publicar en la rama existente: UI/UX `5088e0e20547fb8776243793fa01f801649b33a9` y preparación multimodal `8713c50`, verificados en GitHub. Sin fusión ni despliegue externo.

Resultado: UI/UX implementada, validada localmente y publicada en la rama de desarrollo. Aplicativo en http://localhost:5180/?ejemplo=1. El centro muestra dos prioridades de DEMO-2401 y cinco entre dos OT; programar un recordatorio contextual en el ejemplo reduce cinco → cuatro y registra versión 2. CSV preserva fuente, cantidades, moneda/impuestos y cero real; contenido probado, guardado por gestor de descargas del sistema sin certificación. Servidor temporal móvil 5189 cerrado; prueba 5182 detenida, puerto ajeno 5183 conservado. Siguiente acción: continuar el flujo multimodal de SDD 003, que permanece activo. Fecha: 25-10-2026 00:59, America/Lima (UTC-05:00).

## Frente Visibilidad operativa UI/UX · incremento 005

Pedido vigente: más mejoras prácticas de UI/UX, colores y etiquetas. Rama codex/cotizaciones-inteligentes; mismo checkout principal. Conserva el frente multimodal 003 y sus cambios locales.

- [x] Especificar R39–R41 antes del código: filtros de OT, accesos por proveedor y actividad con fechas de Lima.
- [x] Comprobar rojo → verde de filtros/búsqueda, OT vacía, última recepción y recordatorios abiertos; cinco pruebas nuevas, 55 unitarias verdes en el árbol actual.
- [x] Validar build y navegador: filtros/limpieza, proveedor sincronizado y semáforo local; marco391×850 y ancho607 sin desbordamiento global. Captura de píxeles no disponible por timeout.
- [x] Actualizar sólo la interfaz sobre backend publicado1.1; imagen4f70a3ae saludable, 51 unitarias de release verdes. Work/demo revisión0 y hashes idénticos; respaldo SHA-2566D15D290B8853BB631AEB2927E256DE502AF42CF1C858348F1D104693BE9B95B.
- [x] Publicar y verificar el incremento005: f8bc4a060b7bed8446cee91cc7105674cf85a710 idéntico en local/GitHub, rama codex/cotizaciones-inteligentes.

Resultado comprobado: [UIUX-005](modules/cotizaciones/docs/UIUX-005.md) y [SDD005](modules/cotizaciones/specs/005-visibilidad-operativa/spec.md). Aplicativo principal5180 actualizado; ejemplo abierto. Sólo filtros/etiquetas/actividad y estado local del proveedor, sin migraciones, usuarios nuevos ni comunicaciones. El candidato multimodal sigue aparte. Siguiente paso: continuar la validación de003. Fecha: 25-10-2026 17:49, America/Lima (UTC-05:00).
