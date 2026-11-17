# R196 · Exploración mecánica ilustrativa

Pedido ampliado de Bryan, 02-11-2026 America/Lima: mover piezas con mouse, comparar dos/tres, ver corte y recorrer un movimiento con botones.

M1: controles compactos Corte interior, Mover piezas y Ver recorrido; dentro del recorrido, iniciar/pausar, posición0–100% y restablecer. Selección múltiple usa las piezas visibles existentes. Fondo claro y selección de evidencia conservados.

M2: arrastre directo sobre la pieza en modo Mover piezas, plano paralelo a cámara; fondo continúa permitiendo giro. Desplazamientos locales de vista limitados±20, sin escribir offsets del informe ni alterar puntos/fotos/cotas. OrbitControls se desactiva sólo durante arrastre; soltar/cancelar libera captura. Restablecer posiciones devuelve a la pose inicial.

M3: recorrido esquemático del vástago/pistón en una extensión y retorno por acción explícita, repetible y pausable; deslizador manual0–100%, sin unidad real. La variante revisada mantiene el pistón dentro del cuerpo. Corte usa geometría existente. Cámara considera la envolvente del recorrido; no se recreaCanvas al mover o reproducir.

M4: sin solver de contacto/rozamiento, cargas, presión, profundidad de rayas ni atribución de causa. Mensaje breve: Movimiento ilustrativo; no determina la causa del daño. Las fotos/puntos documentados permiten comparación, no reconstruyen cinemática histórica. Ningún contacto visual acredita una interferencia real.

M5: animación en refs/useFrame e invalidate, sin renderReact por fotograma. Cambios de lectura permanecen legibles. Pausa al ocultar/desactivar escena o preferencia reducida; con movimiento reducido permanece deslizador manual. Sin autoplay o simulación al abrir informe.

TDD: desplazamiento de vástago/pistón y piezas fijas, límites de arrastre y pureza, extensión/retorno acotados y detención. QA con copia real: dos/tres piezas, arrastrar/restablecer, corte, movimiento/pause/scrub y evidencia. No guardar ninguna nueva evaluación o diagnóstico ni modificar DB.

## Validación local · 2026-11-02 14:32 America/Lima

Implementado en R196. Resultado y límites en docs/FOTOS-POR-ZONA-Y-EXPLORACION-MECANICA.md y evidencia privada fotos-por-zona/resultado-verificado.json. 25 pruebas pasan; tipos nuevos sin diagnósticos; QA con copia OT 2323 en escritorio y móvil emulado. Guardado de QA en sesión, no acreditación de persistencia PostgreSQL.
