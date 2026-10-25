# 002 · Seguimiento práctico y ejemplo interactivo

Pedido vigente de Bryan, 25-10-2026 America/Lima: abrir una OT completa con varios ítems/proveedores, respuestas parciales, semáforos y recordatorios; ampliar mejoras de UI/UX, colores, labels y funciones prácticas.

- R14: verde sólo para cobertura completa vigente/revisada. Recibir mensaje es información, no cierre. Resumen por proveedor distingue sin respuesta, respuesta sin oferta, parcial, revisión pendiente y completo; muestra cantidades y próxima acción.
- R15: matriz legible con columnas fijas de contexto, búsqueda por ítem/referencia, filtro de faltantes/revisión/cubiertos y proveedor. Alternativa Por ítem para pantalla estrecha con los mismos datos y acciones. No sumar alternativas ni monedas.
- R16: agenda con filtros de vencidos/programados/completados, búsqueda y fecha absoluta Lima junto a vencimiento relativo. Completar/reprogramar conserva el historial existente.
- R17: labels de canal en español, estado acompañado de texto/icono, tipografía legible, botones con contexto y estados vacíos que expliquen cómo continuar. Navegación compacta cerrada fuera del foco, diálogo y atajos Escape conservados.
- R18: ejemplo interactivo en `/?ejemplo=1`, sólo con datos ficticios del cliente, sin llamadas a datos privados/API, credenciales ni cuentas nuevas. Cambios del ejemplo viven durante la visita y se reinician al recargar. Etiquetarlo claramente; el trabajo autenticado conserva PostgreSQL. Entrada desde login y recorrido guiado OT → proveedores → respuestas → recordatorios → historial de la visita.
- R19: escenario ficticio consistente: cuatro ítems, tres proveedores y tres canales; cantidades/precios descritos literalmente en mensajes propios, verde/amarillo/rojo, parcial explícito y recordatorios vencido/programado/completado. No fingir mensajes enviados o documentos leídos.
- R20: protección y flujo de trabajo existentes sin rebajas. Pruebas rojas/verdes para resúmenes y filtros, compilación, API/PG desechable y navegador real. Conservar trabajo y datos privados. El incremento no activa conectores/LLM ni envía comunicaciones.

Criterio de aceptación: el lector identifica qué falta y con quién continuar sin abrir cada conversación. Puede filtrar y cambiar matriz/tarjetas sin cambiar cobertura. En el ejemplo registra una respuesta/oferta o completa un recordatorio y ve el cambio y el historial de la visita, con aviso de su carácter temporal. API privada sigue exigiendo sesión.
