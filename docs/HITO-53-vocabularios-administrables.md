# Hito 53 · Vocabularios administrables

Implementado y validado localmente el 25-10-2026, America/Lima. Rama `codex/flujo-informes-local`; PR #2 abierto en borrador. El objetivo completo continúa activo.

## Resultado

**Administración → Vocabularios** permite administrar Piezas y Trabajos sin editar JSON ni código. Se pueden buscar términos, editar alias y roles, agregar entradas, retirar entradas del borrador y revisar señales de negación/condición. Los identificadores permanecen estables; los nuevos evitan colisiones. El borrador de cada vocabulario se conserva al cambiar de pestaña durante la sesión administrativa.

Probar texto usa el borrador y el motor actual del servidor. Devuelve Pasa el filtro, Queda fuera o Revisar; no llama modelos ni guarda el texto. Revisar cambios muestra entradas, términos, roles, orden y señales antes de una única confirmación Aceptar/Cancelar. Cancelar conserva el borrador. Activar usa la revisión esperada y un snapshot exacto; bloquea dobles envíos. Ante otra sesión más reciente, conserva el borrador y exige comparar contra la versión activa, incluidas las retiradas. No hay sobrescritura forzada.

Versiones muestra el historial con fecha de Perú. Copiar una versión antigua sólo crea un borrador: requiere revisar y activar como versión nueva. Lectura/repetición/descarga de contextos anteriores conservan sus perfiles. El servidor mantiene autenticación, límites, validación estricta y filtros de instrucciones. Los detectores internos no se copian al navegador; sólo se comparten contratos de datos sin código ejecutable.

El buscador tiene tamaño/borde coherentes con HPI y el índice usa la pestaña Procesos para distinguir sus tareas de los Trabajos del informe.

## SDD y TDD

[SDD R159](../specs/030-madurez-asistencia-segura.md#r159--vocabularios-editables-y-prueba-sin-modelos) escrito antes del código. Rojo de rutas preview/history ausentes y entrada UI inexistente. **330/330 pruebas** finales en PostgreSQL `hpi_test` tmpfs nuevo y retirado; API y las tres entradas web compiladas. Los dos ajustes visuales posteriores se recompilaron y comprobaron en navegador, sin cambiar la lógica probada.

Cobertura: protección, campos extra, límites/paginación/versiones, señales de instrucciones, diferencias, probes positivos/negativos/revisión, CAS obsoleto y conservación exacta de tablas/secuencias durante preview/historial. Clientes instrumentados con cero llamadas. Ayudantes de borrador cubren IDs, roles, límites, clonación, refresco/conflictos y respuestas tardías sin perder ediciones.

Prueba nativa: Escape/cancelación/reapertura del editor, conservación entre pestañas, prueba de recomendación real, activación única y recarga, conflicto entre dos sesiones con comparación completa, historial a borrador y descarte. Escritorio y modal a 391 px sin desborde. Consola sin advertencias/errores observados. Sesión/pestañas temporales cerradas y viewport restablecido.

## Datos reales y repetición

Se activó únicamente **Trabajos versión 2**, con 12 acciones: se añaden Rellenado (`Rellenado`, `rellenar`, `relleno`) y Barrenado (`Barrenado`, `barrenar`) a partir de recomendaciones reales de OT 2328. Propuesta lingüística, no diagnóstico ni etiqueta técnica. Piezas sigue en versión 1. No hay versión 3 de Trabajos.

INF-000011 / OT 2328 / V8 / Cilindro-camisa: una consulta nueva, tres referencias, **3.490 bytes** dentro del presupuesto de 6.000 bytes/tres referencias. Recupera rellenado/barrenado del cáncamo, rectificado de tomas/agujeros y relleno/maquinado de caras de cáncamo. Requieren revisión de zona/aplicabilidad; no se aplicaron al informe. La descarga anterior OT 2349 es idéntica byte por byte después de activar v2. La consulta nueva se repitió desde su JSON/vectores congelados sin corpus actual ni modelos.

Auditorías sin fallos: **20 búsquedas/cinco índices/1.369 miembros**, tres conjuntos/86 casos/diez grupos sin etiquetas técnicas; cinco contextos/dos perfiles de intención/una abstención/doce referencias. Reserva OT 2333 no se usó para ajustar. Evidencia privada `.local/validation/r159-*`.

## Conservación y límites

**50/52 tablas y ocho/nueve secuencias idénticas.** Sólo una consulta (79→80), una versión de vocabulario y su secuencia (1→2). Las 79 filas anteriores de contextos conservan su huella exacta. Versión 1 de Trabajos conserva datos/fecha/versión; sólo su indicador activa pasa a falso. La huella derivada al restituir ese indicador coincide con la anterior. Sesiones temporales retiradas: huella de acceso igual a la inicial. Informes, versiones, fotos, Word/PDF, propuestas, fuentes, vectores, clasificaciones, conjuntos y entregas intactos.

No se cambió compositor ni se generó Word/PDF en R159. El control sigue siendo léxico y parcial: compartir acción no demuestra equivalencia de objeto/zona/dimensión ni pertinencia mecánica. Las señales no garantizan ausencia de prompt injection; QA no equivale a evaluación técnica. Se requiere revisión independiente, cobertura de vocabulario y evaluación real de proveedores.

## Proveedores

[Diseño 031](../specs/031-proveedores-clasificacion-generacion.md) responde al pedido de una sola clave: OpenAI principal para Decisions/Responses y Jev opcional, con roles/permisos independientes. Disponibilidad pública oficial comprobada; cuenta no probada. El registro compartido de credenciales es **diseño pendiente**, no implementación. Hoy existen dos archivos de configuración privados separados. Sin claves creadas, roles externos activados ni llamadas/envíos reales.

Respaldo `.local/backups/delivery-20261025-115321` restaurado en PostgreSQL temporal: **52 tablas/nueve secuencias idénticas**, SHA-256 `7fc260bae8478474e90bf4284b00374bafe77ae80bd1e758c1de183787ad3091`. Base final igual al respaldo; contenedores test/restore y archivos temporales propios retirados. API/worker locales `0296a642b6018affbfe98989402cafde0d452034383e5fc9dce4715767264dae`, web `8b6b0b83e9675306a275b953aee024375a0d1772cb52ad5694a5395f369ed709`; vectorizador conservado. Sin ERROR/FATAL/Unhandled/Traceback observados en ventana de logs de 20 minutos. Sin fusión ni despliegue externo; datos/secretos/evidencia/respaldos privados fuera de Git/Docker.
