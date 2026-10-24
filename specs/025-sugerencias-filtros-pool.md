# R113 · Filtros sugeridos desde el pool

Pedido de Bryan, 24-10-2026, America/Lima: usar el pool para sugerir filtros por foto del informe y probarlos con un clic, conservando la original al costado. Continúa R111/R112.

## Contrato previo

- Preparar un índice privado de los casos del pool: descriptores numéricos de iluminación/color/contraste/textura del original y de su zona, receta, caso/OT/página y utilidad visual registrada. Reutilizar el pipeline y motor existentes. No ejecutar modelos ni interpretar estos números como diagnóstico.
- Comparar la foto orientada actual con los originales del pool; si existe zona manual, compararla con las zonas de referencia. Muestreo acotado (máximo 64×64) en worker, sin enviar píxeles al servidor ni a terceros. Orden determinista por distancia descriptiva y utilidad visual; máximo tres familias de filtros distintas. No usar nombres de archivo, texto del informe ni etiquetas de daño para deducir hallazgos. Las referencias de iluminación no son ejemplos de daño confirmado.
- Mostrar botones breves junto a la comparación, con referencia consultable del caso/OT/página y límite si el realce fue limitado. No mostrar un porcentaje de confianza diagnóstica ni rellenar observaciones. No aplicar una sugerencia automáticamente.
- Un clic sustituye los filtros actuales por una copia de la receta elegida. Conserva ID/nombre/orientación de la foto actual, zona manual y original. Nunca copiar región ni identidad de la foto de referencia. Deshacer restaura sólo los filtros anteriores mientras no hayan sido editados manualmente; una nueva zona no se pierde.
- Original a la izquierda y detalle a la derecha también en pantalla estrecha, sin desbordamiento de la página; zoom/desplazamiento propios. Herramientas manuales plegables y disponibles si falla o falta el pool. Error breve local con reintento; sin panel de confirmación ni dependencia del RAG.
- Las recetas aplicadas siguen el guardado existente por punto/foto R109–R110, cierre del comparador al borrador y Guardar informe para PostgreSQL. Consulta/Finalizado admite exploración temporal. No cambia el contenido del original, PDF/Word ni campos del informe. No añade un nuevo estado ni aprobación.
- Índice y fotos privados bajo `.local/data/inspection-cases/v1/`, fuera de Git y capas Docker. Endpoint local de lectura limitado al índice; caché de sesión breve con reintento. Cerrar/cambiar de foto cancela resultados antiguos y no puede aplicar recetas al punto equivocado.

## Aceptación

- TDD: extracción acotada/inmutable, brillo/textura distinguibles y deterministas; índice inválido rechazado; clasificación estable/diversidad y ausencia de pool sin recetas inventadas; transferencia conserva fuente/zona y copia independiente; deshacer seguro. Endpoint sirve sólo índice y no depende de PostgreSQL.
- Reconstruir índice de 30 fotos reales/10 informes; verificar huellas de originales y salidas existentes. Suite aislada y compilación API/ambas entradas web.
- Navegador real con varias fotos del informe: sugerencias distintas según foto/zona, un clic/deshacer, original siempre disponible al costado y controles manuales. Guardar/reabrir una copia de QA con receta sugerida en un punto; comprobar PostgreSQL y original intacto, sin alterar informes de trabajo. 391 px y consola.

Límite: heurística visual de bajo nivel para elegir ajustes. No comprende piezas ni causas de daño, no mide tolerancias y no constituye un modelo de detección validado.
