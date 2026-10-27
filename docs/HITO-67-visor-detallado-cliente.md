# Visor detallado de inspección para clientes

R173 · 27-10-2026 · America/Lima. [SDD038](../specs/038-inspeccion-3d-detallada.md). Selección expresa de Bryan: opciones1,2,3,5,6,8,9,10,12 y11 con encendido/apagado. Se conserva fondo claro; no se activan proporciones desde cotas ni plano de corte móvil.

## Implementación

Perfiles de revolución con biseles y detalles esquemáticos de sellado/unión, ranuras y anillos. Acero/cromo y sellos oscuros, iluminación de estudio y sombras proyectadas entre piezas/sobre suelo. Semáforo conservado en bandas y puntos, también franjas de niveles combinados. No son daños generados ni un CAD del cilindro fotografiado.

Seleccionar resalta el contorno y atenúa el resto, sin perder el contexto. Ensamblado/Separado y slider hacen despiece sobre el eje, con espacio calculado según perfiles/cantidad; offsets e identidades conservados. Vistas isométrica/lateral/frontal. El recorrido enfoca la zona manual aproximada y coordina la evidencia; se puede reenfocar un punto ya activo. El arrastre manual interrumpe la cámara.

Puntos con anillo, número y miniatura real al hover/foco; teclado/toque/clic mantienen el acceso a la evidencia. Entrada finita de acercamiento/encaje una vez por informe en la sesión del visor. Omitir termina cámara y piezas. Movimiento reducido/visibilidad y cuadros bajo demanda conservados; sin rotación automática.

Cotas apagadas al entrar, botón Cotas con estado accesible. Sólo lecturas registradas de la pieza seleccionada, con símbolos y unidades literales, sin inferir unidades históricas. El encuadre incluye las medidas al activarlas; rótulos alternados a ambos lados. Comparaciones inválidas usan la validación existente y rojo, sin tolerancias. Las referencias sin anclaje definido quedan en 2D, con contador visible. Una etapa de nombre ambiguo no toma la tabla general silenciosamente. Longitudes/líneas son referencias esquemáticas; no se reconstruye escala.

## Validación

Cuatro casos nuevos de perfiles finitos/cerrados, despiece axial sin solape al final, valores/unidades/invalidación y separación por etapa. Fallo inicial por módulo ausente y fallo de etapa antes de implementar su resolución; verde final376/376 en PostgreSQL efímero/tmpfs retirado. Corrección de un umbral de cantidad de vértices demasiado estricto del primer test; se conservan cierre y finitud. Tres entradas compiladas; auditor de carga con siete controles trabajador y cinco cliente verdes. Auditor final: JS inicial trabajador442.416bytes/gzip135.047 y cliente279.634/gzip88.594; herramientas diferidas y sin herramientas de trabajador en la entrada cliente. Sin medición de latencia o FPS.

- Entrega real existente OT2323/INF-000010V10: entrada/encaje finitos registrados en muestras, Omitir por clic nativo y proyección detenida en cuatro muestras posteriores; los selectores automáticos perdían el botón por su duración breve. Despiece0→100→0, tres vistas, recorrido Camisa/Vástago/Tapa, reenfoque del punto activo, ampliación/Escape y giro manual real (proyección de flecha cambia279→229) comprobados. Foto/observación/recomendación de la misma pieza conservadas.
- Cotas on/off: siete lecturas literales de Camisa, todas dentro del visor al enfocar. La OT original no trae unidad en estas lecturas: no se añadió mm por suposición. Unidades mm/pulg y captura inválida se comprueban con datos aislados. Referencias ausentes no inventadas; sin equivalencia de escala CAD.
- Correcciones por QA: etiquetas inicialmente juntas se alternaron a ambos lados; con Cotas se encuadra la pieza completa y los marcadores circulares se retiran temporalmente, conservando flechas/etiquetas de acceso a evidencia. En tapa móvil cuatro rótulos sin superposición geométrica de sus cajas. En784px lista de piezas arriba y modelo/evidencia juntos para dar ancho al dibujo.
- Escritorio1280×900,784px y emulación391×844/320×812 sin desbordamiento horizontal. Selector, Cotas, accesos Evidencia/Volver al modelo y vistas operativos. No teléfono físico ni preferencia reducida del sistema operativo modificada; política reducida por código/helpers. No se midieron FPS o latencia.
- Página dimensional6de8 y descarga PDF conservadas.53tablas/diez secuencias exactas, incluidas sesiones, sin nuevas entregas/enlaces/informes/inferencias/exportaciones. PDF idéntico3.227.545bytes/SHA256 cddf1afcd6ef3a1a2724033f52c2dbf97b553a1b89d907414fd19ef7aa2decb3.
- Evidencia privada `.local/validation/r173-*`: rojo/verde/suite, muestras temporales, cotas/cajas en móvil, giro, capturas, huellas y PDF. Fuera de Git/capas. No se usa una captura estática como prueba de movimiento.

Sólo web final `sha256:44fd158dbe1ca4dfafa26c3cab53d9485cac0a04b9d8cded737bd7d514441ff1` activada. API/worker `abed3a2a88b8`, vectorizador y base conservados. Logs efectivos desde16:51:28UTC:40líneas sin marcadores error/fatal/panic/exception/failed. Consola tras recarga final sin errores, sólo aviso THREE.Clock de la dependencia. El default PCFSoft de Fiber produce aviso de retirada en Three0.186; se configuró PCFShadowMap explícito y el aviso ya no aparece en la muestra final. Las sombras siguen visibles. El aviso de precisión PMREM observado en R172 no apareció en esta recarga; no se atribuye una solución general para otros controladores.

Captura final a tamaño normal, Tapa principal aislada y foto real al costado, Cotas apagadas. Viewport de prueba restablecido. La vista frontal puede superponer referencias alineadas en profundidad; la lateral facilita leerlas. Esquema replicable con detalles genéricos, sin reconstrucción CAD, escala o diagnóstico automático. Probar otros controladores y teléfono físico sigue fuera de esta validación.

## Recuperación y alcance

Sólo web local; imagen previa `hpi-informes-local-web:r172-before-details` y código previo `ec35ddd0eb3dd18bea9a160a4758fcadfc99285c`. Sin migración, cambio de datos, esquema, plantilla oficial, permisos, proveedor externo o AWS. Las funciones del trabajador conservan geometría/material/despiece anteriores; la resolución de cotas por instancia también corrige su fallback 2D. Objetivo completo continúa; después retomar recolección/cotejo de informes y fotos.
