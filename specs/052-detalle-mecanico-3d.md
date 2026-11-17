# R191 · Detalle mecánico del visor 3D

Pedido de Bryan del 02-11-2026: el 3D sigue básico y necesita una apariencia más real. El incremento anteriorR190 sólo cambió la pantalla. Aplicar detalles al modelo paramétrico cliente, conservando fondo claro.

Entrada: familia de pieza existente, perfil esquemático, corte interior, selección y semáforo actual. Salida: geometría más legible con collares mecanizados, anillos de sellado/guía, rosca referencial y caras de corte cerradas; acero/cromo/sello diferenciados. No afirmar reconstrucción del cilindro real. Detalles genéricos sin escala, sin inventar daños, cotas, tolerancias, conexiones o números de parte.

Los objetos quedan dentro del grupo original, conservan identidad y coordenadas de puntos y reciben selección a través del mismo callback. No cambiar cámara/montaje/despiece/clasificación/persistencia/auth/PDF. Referencias/puntos/colores siguen alimentados por los datos existentes. Nada de modelos externos, descargas, nuevas dependencias o API.

SDD/TDD: probar primero el constructor geométrico con stub vacío (fallo por ausencia de detalle). Luego verificar perfiles cerrados, hueco interior libre, caras del corte, límites acotados al perfil, materiales transparentes sin profundidad en ghost y liberación de recursos. Compilar el AssemblyScene real con fixture sintético y comprobar WebGL en escritorio/celular y selección/puntos/despiece/corte. No fulltypecheck: límite anteriorR189 conservado. Un proceso pesado por vez, guardia1CPU/512MiB agregados/Job352MiB, servidor loopback5188TTL150s. Datos reales y despliegue fuera de este pase.

## Resultado local

Rojo3/3 y verde3/3; buildreal y QAWebGL escritorio/móvil realizados. Incidencia de encuadre tras alternancia rápida registrada, no corregida al conservar lógica de cámara. Evidencia detallada en .local/exportaciones/2026-11-02/3d-mecanico/revision-y-validacion.md. No despliegue o reconstrucción del equipo real.
