# R193 · Informe inmersivo con continuidad

Pedido de Bryan02-11-2026: mejorar transiciones pensando en un nuevo formato de entrega digital inmersiva. Evolucionar la secuencia aprobada de piezas/evidencia y ensamblaje final, con fondo claro.

## Contrato de lectura

Una entrega digital debe conservar identidad y versión del informe, observación literal, evidencia y recomendación. El3D orienta; las fotos documentan. No convertir animación, montaje esquemático, color o geometría en reparación realizada o precisiónCAD. El enlace privado/versionado y elPDF de la plataforma siguen vigentes; este lote no modifica acceso, generación o permisos. No autoplay de capítulos/fotos ni tiempos de lectura obligados.

## Cambio observable

Una única escena/Canvas/contexto durante capítulos y montaje. Todas las piezas conservan sus grupos y coordenadas; las inactivas se mantienen invisibles en una disposición preparada, sin raycast que bloquee las activas. La anterior se desvanece mientras se aparta y la siguiente se enfoca, desde la posición actual incluso si se interrumpe. Cámara260ms y materiales sincronizados; nada de desmontar/recrear el renderer al llegar al final o repetir.

Montaje explícito: apertura260ms y cierre escalonado1800ms reutilizando tokens existentes; repetir/omitir y gesto de cámara interrumpen. Teclado, movimiento reducido, pestaña oculta o escena fuera de vista finalizan al estado correcto sin reproducción automática al volver. Evidencia con entrada breve direccional e interrumpible, sin mostrar textos o fotos del capítulo anterior sobre el nuevo. Se conserva foco y navegación inmediata.

Cierre: conclusiones reales, si existen, junto al montaje. Sin páginas/espacios vacíos. Navegación de capítulos accesible y acciones disponibles al leer textos largos. Escritorio evidencia al costado, móvil debajo. Contrato de recomendaciones/hallazgos/recetas/semáforo intacto; no invocar IA o cambiar datos.

## Aceptación

TDD: estado activo/inactivo, fases y progreso, saltos instantáneos y retarget desde pose actual. Prueba observable antes/después con MutationObserver del fixture que cuenta Canvas distintos: pasar de piezas a montaje/replay debe conservar uno. QAWebGL con snapshot realOT2323, interrupción rápida, fotos/modal y escritorio/móvil. Build integrado y regresiones de recorrido/geometría. No fulltypecheck nuevo por límiteR189, no DB/API/deploy. Guardia1CPU/512MiB en builds/tests. Servidor manual sólo loopback con plazo explícito, anterior retirado sólo después de preparar el nuevo bundle.

## Resultado local

Rojo3→verde4, regresiones10/10. QAWebGL snapshotrealOT2323: baseline2Canvas al montaje y candidato1 por capítulos/replay, mismo identificador de sesión. Escritorio/móvil, teclado, fotos/modal probados. Conclusiones ausentes se omiten. Ver informe-inmersivo/revision-y-validacion.md. No release/deploy o validación completa de tipos/BD/PDF/auth; conservan límitesR189/R192.
