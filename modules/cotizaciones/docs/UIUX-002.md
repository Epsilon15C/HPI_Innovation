# Mejoras de seguimiento y ejemplo · 25-10-2026, America/Lima

## Resultado

UI actualizada en el aplicativo Docker local. Acceso al ejemplo: http://localhost:5180/?ejemplo=1. OT DEMO-2401, cuatro ítems y tres proveedores ficticios. Cobertura inicial 50 %: kit/vástago cotizados, buje por revisar/parcial según proveedor y anillo sin oferta. Canales WhatsApp/correo/portal representados manualmente, sin mensajes enviados.

Novedades: semáforo con texto/icono, cantidades ofrecidas/requeridas y faltantes; matriz con contexto fijo y alternativa Por ítem; búsqueda, filtro de estado/proveedor con contadores; cobertura gráfica; tarjetas de proveedor con estado y próxima acción; agenda con filtros/búsqueda/responsable, vencimiento relativo y fecha Lima; completar, reprogramar, posponer un día y copiar seguimiento; acceso directo a conversación; labels en español, tipografía más legible y marca HPI. Las funciones técnicas de JSON se reservan al administrador.

## Ejemplo y trabajo real

El ejemplo no crea usuarios ni concede acceso a datos privados. Sus comandos y versiones son temporales en la página y se reinician al recargar; la UI lo indica. No se guardan en PostgreSQL y no ejecuta avisos externos. El espacio autenticado conserva el comportamiento PostgreSQL y sus roles, sesiones, CAS y auditoría. No se cambió la contraseña de Bryan ni se agregaron cuentas administrativas de QA.

## Comprobaciones

- Rojo inicial: siete pruebas de negocio para resumen/filtros/vencimiento/labels fallaron con comportamiento pendiente. Se añadió una regresión roja para no exagerar el tiempo vencido al cruzar una hora/día.
- Verde: 23 pruebas unitarias de dominio, contraseñas, presentación y consistencia del ejemplo. 19 comprobaciones de integración contando el grupo padre, exclusivamente en hpi_quotes_test desde esquema vacío.
- La prueba R18 confirma HTML de ejemplo público 200, API de trabajo/demo/usuarios 401 sin sesión y comando sin sesión 401; trabajo idéntico antes/después.
- Build TypeScript/Vite y Docker correctos. Estados work/demo reales conservan revisión y hash de payload antes/después del arranque. No migración de datos ni cambios en servicios de informes.
- Navegador real: filtrar revisión, alternar Matriz/Por ítem, elegir proveedor y abrir faltante de tres bujes; registrar una respuesta ficticia nueva y oferta por cuatro unidades llevó la cobertura 50 → 75 %; completar recordatorio llevó vencidos 1 → 0 y completados 1 → 2; historial temporal conservó respuesta, oferta y acción con sus versiones.
- Durante iteración con Vite se observó montaje duplicado de React por recarga de código; se reutiliza la raíz del contenedor en las siguientes recargas. Se conserva el registro de desarrollo separado de la revisión del bundle Docker.

Capturas y registros en `.local/validation/uiux/`. Revisión real de escritorio a 1280 × 720, documento de 1265 px sin desbordamiento global. Las tablas tienen desplazamiento propio y una vista alternativa por ítem. No se afirma prueba real de 391 px ni aceptación completa en todos los dispositivos.

La comprobación final del bundle Docker en `localhost:5180/?ejemplo=1` registró cobertura inicial 50 %, celdas verdes/amarillas/rojas y cero errores de ejecución asociados a esa dirección. El registro de errores de Vite durante la edición se mantiene separado. La captura `matriz-final.png` muestra cantidades, faltantes y semáforos; `runtime-final.json` conserva el alcance de esta comprobación.

Sin conectores reales, OCR/LLM externo, compra, envío ni despliegue público. El ejemplo sirve para evaluar el flujo; sus ofertas/precios/contactos no acreditan stock ni condiciones comerciales reales.
