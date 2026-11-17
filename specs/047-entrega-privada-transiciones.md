# 047 · Entrega privada y transiciones del visor

Pedido de Bryan, 29-10-2026: simplificar los botones de informes guardados y Compartir; enlace privado con clave para ver el 3D y descargar el PDF; transiciones perceptibles del conjunto, fondo claro.

## Contrato

- Acciones existentes conservadas, botones con jerarquía visual, foco visible y área mínima 40 px. Sin filas de controles nativos sin estilo. No añadir confirmaciones a consultas.
- Entrega individual como acción principal. Panel de todos los informes e historial quedan en apartados desplegables.
- Nuevo enlace sin secreto en URL; clave aleatoria de 256 bits separada, copiable con el enlace. Se reutiliza la sesión cliente existente: POST /api/client/session, hash en PostgreSQL, vigencia y revocación actuales. No crear credenciales de trabajador ni acortar la clave a un PIN débil.
- Pantalla de acceso por clave para /cliente/ y entregas sin sesión. Clave sólo en memoria y cuerpo POST, nunca en query, localStorage o logs. Errores permiten corregir/reintentar. Enlaces antiguos con fragmento conservan compatibilidad.
- La clave concede acceso a la entrega que identifica el servidor, no a una OT adivinada. El enlace aislado no concede acceso a un navegador sin sesión.
- Cambios de pieza, separación y vista animados también en trabajador; entrada inicial de trabajador inmediata. Cliente conserva su montaje explícito. Cámara breve e interrumpible, frame loop bajo demanda. Reduced-motion, página oculta o visor inactivo resuelven al destino sin animación.
- No modificar diagnósticos, PDF, cotas, clasificación ni permisos. Sin publicación de enlaces reales o despliegue en esta fase.

## Verificación

Pruebas previas del contrato de clave y política de movimiento; después compilación de entradas trabajador/cliente y pruebas de interfaz locales. Distinguir prueba con servicios simulados de persistencia PostgreSQL/WebGL real. El límite de USD 20 en OpenAI se verifica por separado antes de llamadas pagadas.
