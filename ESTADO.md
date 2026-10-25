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
- [ ] Corregir y reevaluar clasificación/impuestos del caso «no disponible»: 4B conserva precio null, pero propuso requerimiento e impuestos incluidos sin respaldo. Mantener revisión humana y originales; no reiniciar el lote de 500 por cambios de UI.
- [ ] Completar la inferencia extensa y el cierre de aceptación R21–R34; conservar límites de calidad sintética frente a documentos/voces reales.
- [ ] Publicar y verificar este incremento de respuestas/UX móvil en la rama existente, sin fusión.
- [x] Publicar y verificar implementación d606fdafa9cb1f6565ed5a3e94cbae543dd4074a en GitHub, rama codex/cotizaciones-inteligentes, sin fusión. Datos originales/modelos/credenciales/backups excluidos. Ajuste final de preview fotográfico: prueba roja 10,26 millones de caracteres frente a límite de dos millones → verde, resolución acotada sin alterar original/OCR; siete regresiones Python verdes y procesador de trabajo actualizado. QA continúa el TXT sin reiniciar su worker por ese cambio de preview que no usa el texto.

Resultado: mejoras de respuestas y UI móvil implementadas/validadas localmente; app 5180 saludable con imagen sha256:eb3fb6a9a437588216e8808745e7671670d14830aa3f5430b0501bb8f97c8ed0. Work/demo conservan revisión 0 y MD5 a422168184217f190687925cd735e93d. QA sigue aislada en hpi_quotes_test; la prueba de 500 TXT está activa en llm:16/84, heartbeat de seis segundos, tras recuperar ocho bloques de su ejecución interrumpida. El objetivo completo permanece activo. No se modifica el perfil/modelo de ese lote ni se repite ahora la suite destructiva. Respaldo QA 130154 SHA-256 1E4BBA36FD288BBBF6C7E632F2E57320257964E5218A8468ACB08F1BEF94D21A; respaldo trabajo 132616 SHA-256 99EE4F561A8AA1722C50779D2995C187D11178CB1BE6434848199ED5B650E702. Checkpoints posteriores siguen en la base viva: no restaurar un dump antiguo sobre ellos. OCR O/0, cantidades/unidades de voz y clasificación/impuestos negativos requieren contraste; ninguna confianza aprueba equivalencia. [Contrato](modules/cotizaciones/docs/CONTRATO-INGESTA.md) y [evidencia](modules/cotizaciones/docs/MULTIMODAL-003.md). Siguiente acción: publicar el incremento validado, conservar el lote hasta terminar y corregir/evaluar el negativo antes de auditar R21–R34. Fecha: 25-10-2026 13:30, America/Lima (UTC-05:00).

## Frente Operación diaria UI/UX · incremento 004

Pedido vigente: más mejoras prácticas de UI/UX, colores, etiquetas y funcionalidades. Rama `codex/cotizaciones-inteligentes`, checkout principal de este estado.

- [x] Registrar [R35–R38 y aceptación](modules/cotizaciones/specs/004-operacion-ux/spec.md) antes del código; seis pruebas iniciales y una regresión adicional rojas → verdes.
- [x] Implementar centro de atención por OT/Resumen, orden por prioridad, filtros activos, densidad y CSV con fuente/moneda/impuestos; conservar protecciones de base y ejemplo.
- [x] Revisar navegador y Docker local; registrar [evidencia y límites](modules/cotizaciones/docs/UIUX-004.md). Escritorio 1280×720 y marco de navegador real de 391 px con tarjetas, controles y formulario contextual; no teléfono físico.
- [x] Verificar 36 pruebas unitarias y 19 comprobaciones API/PG desechable; build e imagen saludables. Estado work/demo, revisiones y hashes conservados.
- [x] Guardar y publicar en la rama existente: UI/UX `5088e0e20547fb8776243793fa01f801649b33a9` y preparación multimodal `8713c50`, verificados en GitHub. Sin fusión ni despliegue externo.

Resultado: UI/UX implementada, validada localmente y publicada en la rama de desarrollo. Aplicativo en http://localhost:5180/?ejemplo=1. El centro muestra dos prioridades de DEMO-2401 y cinco entre dos OT; programar un recordatorio contextual en el ejemplo reduce cinco → cuatro y registra versión 2. CSV preserva fuente, cantidades, moneda/impuestos y cero real; contenido probado, guardado por gestor de descargas del sistema sin certificación. Servidor temporal móvil 5189 cerrado; prueba 5182 detenida, puerto ajeno 5183 conservado. Siguiente acción: continuar el flujo multimodal de SDD 003, que permanece activo. Fecha: 25-10-2026 00:59, America/Lima (UTC-05:00).
