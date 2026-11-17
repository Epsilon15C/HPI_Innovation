# R192 · Recorrido por piezas y montaje final

Pedido directo de Bryan del02-11-2026: una escena por pieza, con sus problemas y fotografías al costado, seguida de ensamblaje final. Sustituye la propuesta de pasos generales del agente. Fondo claro.

Entrada: piezas/puntos/fotos/observación/recomendación existentes del informe. Generar un paso por pieza, en el orden del informe, y un único paso final de montaje. Sin nombres, colores o diagnósticos específicos hardcodeados porOT. No fabricar hallazgos o fotos; ausencias explícitas. Sin modeloexterno o llamadasAPI.

Recorrido opcional desde el visorcliente. Anterior/Siguiente manuales, salto directo a pieza, puntos y fotos de esa pieza, retorno a exploración libre. Selección de una pieza muestra sólo esa geometría y la evidencia correspondiente. En móvil escena arriba/evidencia debajo. Final: conjunto completo y animación de ensamblaje escalonada, replay explícito. No implica reparación terminada.

Movimiento: cámara interrumpible conserva el estado actual; volver al conjunto sin selección encuadra todas las piezas. Transición espacial existente260ms; montaje1800ms con desfase dentro de ese total. Teclado y movimiento reducido cambian de paso inmediatamente. No reproducción automática de fotos ni tiempos que obliguen a leer deprisa.

Conservar auth/clasificación/persistencia/semáforo/ID/coordenadas y fotos originales. Mejorar únicamente detalles referenciales de mecanizado, sin inferir daños. TDD previo sobre recorrido dinámico, objetivo de cámara y progreso escalonado; luego QAWebGL y evidencia real deOT2323 de snapshot local, sólo lectura. Guard1CPU/512MiB para build/tests, sin fulltypecheck nuevo porR189. No despliegue.

## Resultado local

Recorrido integrado y probado con snapshot realOT2323: cuatro piezas y montaje final. Rojo3/3→verde3/3, regresiones6/6; QAWebGL escritorio/móvil y retorno real al visor comprobados. Snapshot sin puntos explícitos/estados pendientes conservados; no prueba de clasificación, recetas con puntos reales, auth/PDF/BD o release. Evidencia en .local/exportaciones/2026-11-02/recorrido-piezas/revision-y-validacion.md. Vista temporal local; no desplegado.
