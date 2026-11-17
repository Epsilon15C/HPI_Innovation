# R198 · Foto, corte, contexto y vista compartida

Pedido Bryan02-11-2026: implementar opciones1,2,3y4 de investigación, SDD/TDD, copia real y web/móvil. Mantener modelo sin puntos superpuestos. Precisión: corte también horizontal/acostado, inicial horizontal y opción vertical.

V1: Seguir foto activo por defecto. Seleccionar miniatura recupera enfoque manual guardado para esa foto; si falta, utiliza referencia aproximada de zona/pieza, declarada como tal. No calibración inferida ni daño inventado. Guardar enfoque captura cámara real actual sin cambiar observación/cotas. Vistas por foto en PostgreSQL, separadas del informe inmutable.

V2: Corte habilitable longitudinal/transversal, profundidad5–95%, horizontal/vertical. Un plano global consistente sobre todas las piezas, incluidas aristas. La geometría original no se modifica; el corte es de visualización, sin medición/interferencia. Horizontal inicial; reversión/reset y movimiento reducido. Materiales y planos se liberan/restauran al desmontar.

V3: Enfocar pieza con contexto atenúa las otras piezas visibles y encuadra la elegida. Reversible sin alterar semáforo ni evaluaciones. Las piezas ocultas permanecen ocultas. Selección turquesa permanece distinta del estado técnico.

V4: Guardar vista y copiar enlace recupera cámara, pieza/foto/punto, visibilidad, separación, corte y contexto de la revisión exacta. URL sólo ID opaco inspectionView; no concede acceso, no contiene clave/imagen/credencial. Lectura/escritura de vista requiere acceso actual a la entrega/panel o trabajador. Comprobar pertenencia de todos los IDs, perfil geométrico y revisión; no mezclar clientes ni aceptar campos externos. Nueva tabla local_hpi.inspection_views, datos de vistaJSONB e idempotencia requestKey. Límite100porinforme/revisión, sin modificar snapshot o PDF. Vistas del trabajador para revisión anterior quedan obsoletas al cambiar revisión; entrega conserva su revisión autorizada. Cliente puede guardar su vista sin editar informe.

V5: UI compacta; controles avanzados de corte y vistas desplegables, acciones de un clic, estados de carga/error/copiar y recuperación sin sobrescribir informe. Teclado/reduced-motion y botones44px en móvil. Persistencia fallida conserva escena actual e informa fallo; no afirmar guardado.

Validación: TDD normalización, IDs ajenos, números/cámara inválidos, revisión/perfil, corte/ejes, foco y reversibilidad; API+PGtmpfs aislado con negativos de sesión/entrega/revisión/idempotencia. QA copia realOT2323: fotos, corte horizontal/vertical/longitudinal/transversal, profundidad, foco/contexto, guardar/abrir enlace y datos coincidentes, web/móvil emulado. Sin desplegar, reclasificar, alterar informes o subir fuentes a proveedores. Recursos acotados1CPU/512MiB del frente; buildsNode192/Job352 y serviciosPG/runner limitados en prueba secuencial, sin activarGPU/ML.

V4b: conservar el aspecto del viewport al capturar cámara. Al abrir en una pantalla estrecha, aumentar distancia si el eje aparece horizontal para evitar recorte; conservar target/up y no alterar geometría o cotas. Las vistas antiguas sin aspecto siguen legibles.

V5b: recuperar el enlace inicial una sola vez por sesión del informe. Ir a2D y volver a3D no debe restaurar de nuevo la pieza/foto inicial ni pisar una selección posterior. Regresión observada en QA móvil antes de corregir.
