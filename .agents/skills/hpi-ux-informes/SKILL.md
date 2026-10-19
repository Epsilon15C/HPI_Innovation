---
name: hpi-ux-informes
description: Mejora la edición de informes HPI mediante imágenes pulsables, editor flotante y vista previa a la derecha. Usar al ajustar recorridos de captura, comentarios, componentes y páginas; conservar el modo manual sin Gemini.
---

# UX de informes HPI

La decisión vigente de Bryan es priorizar rapidez de edición manual. Una imagen debe abrirse con un clic, permitir texto y componente en un editor flotante y reflejarse en la vista previa. No esperar una llamada IA ni simular una detección. Gemini permanece desactivado.

Corrección posterior del mismo día: **primero recuperar tal cual la interfaz original del clon**, incluida la barra lateral, barra superior y distribución; después integrar mejoras. No sustituir el shell original por una nueva aplicación. La ruta principal debe servir la interfaz base. El prototipo nuevo se conserva en `/local.html`, con sus datos reales separados de las demos originales, hasta adaptar el flujo sobre la interfaz original. La restauración visual no significa que esa interfaz ya utilice el nuevo PostgreSQL.

Requisitos registrados para esa integración: cada OT tiene nombre editable; si la fuente no lo trae, proponer uno y marcarlo generado. El campo ya existe por informe, aún sin maestro compartido. Una OT puede contener tareas y varios informes; cada informe conserva revisiones y exportaciones propias. No identificar una OT con un solo informe ni fusionar registros por similitud. La jerarquía de tareas sigue pendiente de implementación.

La ficha original ahora incorpora `ReportPagesPreview`: rojo para obligatorios faltantes; amarillo para datos/revisión pendientes; verde para mínimos completos y check vigente. Una edición invalida el check. En dimensiones sin datos, exigir declaración No aplica explícita para cerrar esa sección. No convertir checks visuales en aprobación técnica. Los checks de esta ficha se conservan con su almacenamiento original del navegador, mientras la integración PostgreSQL está pendiente.

Conservar **todo el flujo azul** del [diagrama original](../../../specs/references/flujo-azul-verde.png). El [mapa escrito](../../../specs/references/flujo-azul-verde.md) registra los bloques y sus límites. Se guardaron por pedido expreso de Bryan para futuras referencias y para mantener esta skill.

Conservar el borrador mientras se navega. Mostrar cambios sin guardar y confirmar guardado desde el servidor. El texto de imagen va a su comentario; moverlo a observación exige un botón explícito para no duplicar hallazgos. `shared/photo-editing.ts` conserva una sola asignación por imagen y no altera el original recibido.

Mantener imagen completa, acceso al tamaño original, origen de página y clasificación pendiente. Ocultar por defecto los pequeños recursos gráficos del PDF en la galería, con control para volver a verlos; no eliminarlos de la evidencia. Tamaño de imagen no es clasificación técnica.

Vista previa fija a la derecha en escritorio; en pantalla estrecha, botón Vista previa abre un panel. Distinguir esa composición orientativa del HTML exportado y su paginación. El editor flotante debe cerrar con Escape, restaurar foco y no atrapar al usuario fuera del teclado.

Comprobar en navegador: seleccionar OT, pulsar foto, escribir, comprobar cambio de preview, cerrar, guardar y recargar. Usar un caso de prueba o texto respaldado por la fuente; no guardar un diagnóstico inventado en una OT real. Guardar capturas privadas en `.local/validation/`. Aplicar el logo y colores de `brand/` según `hpi-branding`.
