# UI/UX 004 · Prioridades y herramientas de operación

Validado el 25-10-2026, America/Lima. Requisitos y plan anteriores al código: [SDD 004](../specs/004-operacion-ux/spec.md), [mapa](../specs/004-operacion-ux/plan.md).

## Resultado

- Centro «Tu siguiente paso» por OT y en Resumen. Muestra OT, proveedor/responsable y acceso a reprogramar, registrar respuesta o programar seguimiento. Los ítems sin proveedor también generan una acción. Las listas largas muestran tres acciones y permiten desplegar el resto.
- Orden por pendientes, referencia o descripción; densidad cómoda/compacta; filtros activos con retirada individual y limpieza conjunta. El selector de proveedor actualiza los conteos y el número de solicitudes visibles. La cobertura de la OT conserva su alcance global explícito.
- CSV UTF-8 con BOM, delimitador `;`, campos entre comillas y protección de fórmulas. Exporta únicamente ítems/proveedores filtrados, una fila por combinación, sin sumar alternativas. Incluye cantidades, precio unitario, moneda, impuestos, vigencia, revisión y fuente. Precio ausente y cero siguen siendo distintos.
- Celdas con vigencia y todas las condiciones pendientes, incluidos faltante de cantidad, revisión técnica e impuestos. HPI turquesa/petróleo para navegación/acciones; dorado y verde/ámbar/rojo/gris con texto/iconos. Navegación activa con `aria-current`; fecha/responsable/nota en reprogramación.

## Evidencia comprobada

| Requisito | Comprobación |
|---|---|
| R35 | Seis pruebas iniciales fallaron con funciones vacías antes de implementación. Prueba adicional roja: un recordatorio futuro ocultaba un plazo de respuesta vencido. Corregido sin duplicar una solicitud que ya tiene recordatorio vencido. |
| R35 | Navegador: OT DEMO-2401 muestra dos prioridades. Reprogramar abre nota/responsable/fecha correctos. Registrar respuesta abre DEMO-2401 / Industrial Norte / Portal a 391 px. |
| R35 | Resumen muestra cinco acciones de dos OT, tres vencidas. Desplegar muestra las dos acciones sin programación. Programar desde DEMO-2402 / Sellos del Centro y guardar en el ejemplo reduce cinco → cuatro prioridades y crea «Recordatorio programado», versión 2. |
| R36 | Pendientes primero sitúa GUI-080 antes del buje por revisar y de los cotizados. Filtro revisión + Sellos muestra 1 de 4 ítems; densidad compacta y limpieza conjunta funcionan en navegador. |
| R37 | Pruebas: selección de filas, cero real, ausencia de precio, BOM, escape de comillas y texto que comienza con fórmula. Botón en navegador pasa 12 filas → 1 fila con los filtros. La revisión no certifica el archivo guardado por el gestor de descargas del sistema. |
| R38 | Capturas revisadas: escritorio 1280×720 y marco real de 391 px con la compilación actual, controles/tarjetas y formulario contextual. No es prueba de teléfono físico. Ancho de documento escritorio = viewport de contenido: 1265 px, sin desbordamiento global. |

36 pruebas unitarias verdes (incluyen siete de R35–R38 y seis del contrato preparatorio multimodal); 19 comprobaciones API/PostgreSQL verdes desde esquema desechable vacío. Build TypeScript/Vite y Docker correctos. Consola del tab final en 5180: cero errores capturados. `git diff --check` correcto.

Contenedor `hpi-cotizaciones-app-1` saludable en 127.0.0.1:5180. Imagen comprobada `sha256:6d7d2b34ac33411defa7ff2d62909593d4a0699c795ccd6dc6e942dad708fc7d`. Espacios work/demo conservan revisión 0 y hash MD5 de comparación `a422168184217f190687925cd735e93d`, idénticos antes/después. El hash se usa aquí para comparar el estado de la prueba, no para sustituir la auditoría SHA-256 del aplicativo.

Evidencia privada excluida de Git: `.local/validation/uiux-004/`: rojo, regresión de recordatorio futuro, unitarias, integración, build, Docker, estados y capturas desktop-attention / desktop-filtered / desktop-matrix / desktop-summary / mobile-attention / mobile-controls / mobile-action. Servidor estático temporal para el marco móvil: sólo compilación pública de ejemplo, sin API ni secretos.

## Límites

Las acciones sugeridas no envían mensajes ni aprueban compras. El ejemplo público mantiene sus cambios durante la visita; se reinicia al recargar y no escribe en PostgreSQL. Las mismas acciones del espacio autenticado usan los comandos y la auditoría existentes. No se crean cuentas privilegiadas de QA ni se cambian credenciales personales.

El objetivo completo de [ingesta multimodal 003](../specs/003-ingesta-multimodal/spec.md) sigue activo: contratos preparados no equivalen a OCR, transcripción o LLM integrados. Este incremento no acredita procesamiento de cientos de ítems ni conexión automática a WhatsApp/correo.
