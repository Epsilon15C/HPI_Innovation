# Hito 27 · Referencias por sección y contexto acotado

24-10-2026, 23:39, America/Lima (UTC−05:00). Rama `codex/flujo-informes-local`. Implementado y validado en Docker local; sin despliegue externo. Continúa el objetivo completo de [madurez del producto](../specs/030-madurez-asistencia-segura.md).

## Cambio observable · R131

En Componentes evaluados, junto a recomendaciones, **Textos similares → Buscar según observación** recupera hasta tres referencias del corpus habilitado. Cada botón añade el texto literal, conserva lo escrito y permite Deshacer. Fuentes muestra el documento/página y la revisión pendiente. No vuelve el apartado retirado de Antecedentes y sugerencias, ni se muestran hashes/tokens en la captura.

Cambiar identidad, pieza u observación/recomendación invalida las opciones anteriores inmediatamente; cerrar cancela las solicitudes. Aplicar vuelve a resolver la fuente/modelo actuales. El parche funcional comprueba la firma del texto vigente antes de añadirlo; una respuesta atrasada no sobrescribe otra edición. La fuente puede ser General si su importación no identifica componente: sigue siendo referencia histórica para revisión, no un diagnóstico del equipo actual.

## Contrato, presupuesto y persistencia

- `POST /api/local/rag/context` recibe sólo identificadores de informe/pieza, nombre de pieza, observación, texto actual y sección. Rechaza propiedades adicionales y señales conocidas de instrucciones antes de vectorizar. No recibe fotos/base64 ni cabecera del cliente.
- Comparte búsqueda híbrida/perfil exacto y filtros con RAG: fuentes actuales/válidas/habilitadas, componente o General y exclusión del ID del informe actual. Recupera hasta 32 candidatos; no baja el umbral para rellenar tres opciones.
- `section-context-v1`: máximo tres textos completos y **6.000 bytes UTF-8 del JSON del paquete**, incluyendo claves, comillas y escapes. Omite textos que no caben y prueba los siguientes. No corta frases. Sólo permite páginas/archivo/hash en metadatos de procedencia; no copia propiedades arbitrarias al paquete.
- Deduplica Unicode, mayúsculas y espacios. Excluye equivalencias exactas con líneas/párrafos ya escritos; conserva negaciones, condiciones y números distintos. Descarta variables sin completar y señales conocidas de instrucciones, con contadores por motivo.
- Migración `180_rag_context.sql`: tabla inmutable `local_hpi.rag_contexts` con solicitud, paquete, política, huellas, perfil, presupuesto y descartes. `GET /api/local/rag/context/:id` protegido recupera la selección histórica. Guardar un texto aplicado conserva su `contextId` en la cita de la versión del informe.
- Estimación nominal `ceil(bytesUTF8/3)`, sin tokenizador del proveedor ni garantía de tokens máximos. `usage=null`: no se midieron tokens/coste de generación. El paquete tampoco incluye el futuro envoltorio de instrucciones del proveedor. Jev/OpenAI siguen sin adaptador activado ni llamadas externas.

La auditoría histórica no habilita una fuente: si después se desactiva, Resolver rechaza su aplicación aunque GET permita consultar la traza anterior. No hay ejecución de herramientas, decisiones de aprobación ni guardado automático a partir del texto recuperado.

## Validación

TDD: dos subpruebas de negocio fallaron con 404 por endpoint ausente. Durante la UI real se detectó una referencia ya escrita que ocupaba un lugar; nueva prueba focal roja confirmó el fallo y se corrigió. Resultado final: **181 pruebas aprobadas, cero fallos**, en PostgreSQL nuevo/efímero `test-db/hpi_test`. Incluye UTF-8/escapes, presupuesto completo, máximo tres, negaciones distintas, propiedades no permitidas, cuarentena, sección/identidad, fuente deshabilitada, inmutabilidad, GET sin sesión y modelo caído. Los fallos de compilación intermedios no cuentan como evidencia roja de negocio.

API y las tres entradas web compilan en Docker. API y rag-worker ejecutan la misma imagen `sha256:4e726081e8cb8601a70408e14170d5e1d80007507c1621b93e1ff7fd2d0c23f4`. Web final recargada por UI y archivo de entrada contrastado con el build.

Seis búsquedas reales: camisa/vástago de OT **2323, 2325 y 2328**, tres referencias por paquete, **3.027–3.540 bytes**. Las seis se recuperan idénticas por GET; el proceso de consulta no cambia revisión/hash de los informes. Se verifican procedencia, política, presupuesto y tipo, sin afirmar precisión técnica ni calibración.

UI en copia **INF-000030**, fuente OT 2325:

1. Buscar, añadir un texto y Deshacer conserva el contenido manual; los resultados antiguos desaparecen al cambiar el texto.
2. Repetir con web final, reclasificar el texto modificado, guardar V3 y abrir desde Guardados: texto añadido y Deshacer siguen disponibles. La cita en PostgreSQL apunta al contexto que contiene ese literal y versión de fuente.
3. Deshacer, reclasificar y guardar V4: textos, fotos, llegada, repuestos, trabajos, conclusiones y ejecución original coinciden con V1. La inserción y su traza permanecen en V3; no se sobrescribe el historial. Las entregas de clientes anteriores no se regeneraron.
4. En 391 px, sidebar/preview plegados: tres opciones completas, ancho 306 px y `scrollWidth=clientWidth=306`. La prueba es del bloque nuevo; no certifica toda la aplicación móvil. Capturas reales de escritorio/móvil y cierre de sesión del trabajador.

Evidencia privada, excluida de Git: `.local/validation/context-red.log`, `context-duplicate-red.log`, `context-final-green.log`, `context-final-api-build.log`, `context-final-web-build.log`, `context-final-activation.log`, `context-runtime-proof.json`, `context-saved-proof.json`, `context-preservation-proof.json`, `context-mobile-proof.json`, `context-real-desktop.png`, `context-real-mobile.png`.

## Conservación y recuperación

Respaldo previo `delivery-20261024-232818`, restaurado: **40 tablas/7 secuencias idénticas**. Respaldo final `delivery-20261024-233737`, restaurado: **41 tablas/7 secuencias idénticas**; dump SHA-256 `309f9e694903465fce81a9c051604ddc7c56dfa27b85a95ddd9356e37ec79888`.

Comparación entre ambos orígenes: 34 tablas anteriores sin cambios, incluidas fuentes/páginas/evidencias/corpus/configuraciones/archivos/entregas. Cambian únicamente las seis tablas esperadas de guardado/historial, aprendizaje, ejecución y vínculo de clasificación por la prueba de INF-000030. Única tabla nueva: `rag_contexts`. Sesiones temporales cerradas; no quedan runners ni bases de restauración/prueba activas. El volumen de trabajo no se eliminó.

## Límites y siguiente paso

No hay generación libre, evaluación Jev/OpenAI, comparación de costes real ni revisión experta de las referencias. No se cambió el diseño/renderer de PDF/Word ni se hizo un cotejo completo nuevo de esos formatos; las exportaciones entregadas permanecen intactas. Los filtros de señales conocidos no garantizan seguridad universal.

La prueba también confirmó una fricción existente: editar texto con clasificación vinculada exige reclasificar antes de guardar. Próximo frente de UX: gestionar esa obsolescencia de forma explícita y accesible desde el editor, conservando los semáforos manuales y la trazabilidad; no atribuir colores antiguos al texto nuevo. También siguen pendientes la identificación EV entre borradores/guardados, adaptadores comparables, generación tipada/evaluada y análisis/3D del objetivo completo. El preview móvil abierto puede cubrir la captura; aquí se usó su botón visible para plegarlo, sin afirmar que ese recorrido ya está optimizado.
