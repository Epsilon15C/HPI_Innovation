# R59–R62 · Pipeline vectorial y administración RAG local

Pedido vigente 21-10-2026, America/Lima: avanzar RAG, vectorizar los ejemplos existentes y disponer de un pipeline/panel de administración. Autoriza embeddings locales; Gemini y envío de informes a proveedores siguen desactivados. Usar skills SDD/TDD, Docker/datos y UX del repositorio.

## R59 Fuentes y fragmentos

Sincronizar corpus PostgreSQL con documento/hash/página/bloque, JSON de Darwin desde carpeta privada fija y valores R58 por informe/versión. No ejecutar instrucciones de documentos. Del paquete externo sólo se admiten catálogos estructurados y reglas con códigos resolubles; ejemplo inconsistente, instrucciones de sistema y visión quedan excluidos/cuarentena con motivo visible. Conservar copia recibida y puntero JSON/hash; no inventar procedencia técnica por tener procedencia de archivo.

Fuentes/fragmentos tienen identidad/hash, tipo, categoría, componente si existe, revisión y habilitación para búsqueda. Históricos son antecedentes pendientes de revisión; habilitar consulta no certifica ingeniería ni entrenamiento. JSON/valores nuevos comienzan excluidos de sugerencias hasta selección explícita del administrador. Sincronizar es idempotente; contenidos cambiados invalidan vectores antiguos y no pueden recuperar texto/vectores desactualizados. Fuentes retiradas quedan inactivas, sin eliminar originales ni informes.

## R60 Vectorización

PostgreSQL 17/Alpine actual más pgvector compilado desde fuente/version/hash fijados, sin cambiar de familia de imagen ni borrar volumen. Respaldo y restauración independientes antes del cambio. Modelo local Xenova/multilingual-e5-small, revisión fijada, ONNX q8, mean pooling, normalización y prefijos query/passage; 384 dimensiones. Modelo/versión/configuración asociados a vectores; no mezclar perfiles. Descarga inicial sólo de pesos/tokenizador públicos; inferencia local, sin textos privados a terceros. Caché persistente fuera de Git/capas.

Pipeline administrable con trabajos persistidos: sincronizar → segmentar → vectorizar → consultar. Progreso, conteos, etapa, errores y fechas Perú; cancelar en punto seguro y reintentar sin duplicar fragmentos/vectores. Un worker reclama trabajos con bloqueo/lease; reinicio recupera trabajos vencidos. Comprobar finitud, norma y dimensiones antes de escribir. Un vector obsoleto o de otro modelo no participa en búsquedas. La ausencia del modelo devuelve error explícito, nunca vectores simulados como resultados reales.

## R61 Panel admin

Pantalla en barra lateral: Fuentes, Trabajos, Modelo y Probar búsqueda. Resumen de fragmentos/vectores/pendientes; sincronizar, vectorizar, cancelar y reintentar; filtrar/listar fuentes y fragmentos con citas. Habilitar/deshabilitar una fuente con revisión esperada y nota; cuarentena estructural no se habilita sin corregir el origen. Agregar ejemplos manuales con referencia declarada; alta no modifica informes.

Acceso de administración local con clave aleatoria privada generada en .env y copia privada en .local/rag/admin-access.txt; no imprimirla ni incluirla en respuestas/código/Git. API admin valida credencial, limita intentos y no acepta escrituras sin ella. Interfaz de login y cierre de sesión, credencial sólo en memoria del panel. No se presenta como un sistema empresarial de usuarios/roles. Publicar sólo loopback.

## R62 Recuperación y sugerencias

Búsqueda vectorial local con citas, filtros por categoría/componente y score de similitud (no probabilidad diagnóstica). En editor, Buscar antecedentes desde observación/componente, resultados revisables y usar texto con un clic/deshacer; mantener escritura libre y no sobrescribir cambios concurrentes. Conservar origen, modelo y versión en appliedAiSuggestions/R58. Excluir muestras del informe actual y fuentes deshabilitadas/cuarentena/vectores desactualizados. Ejemplos recuperados no se convierten en observaciones comprobadas del equipo actual. Sin resultados adecuados, mostrar ausencia; no fabricar texto.

Precisión de la validación visual del 21-10-2026: ordenar por coseno más coincidencias de palabras en español, para evitar que antecedentes de otras piezas con vectores casi empatados precedan a los del componente buscado. Mantener el umbral y el score mostrado como coseno sin transformarlo en probabilidad. Bonificación léxica acotada: `0.15 * ts_rank_cd(...,32)`, consulta OR de hasta 80 términos alfanuméricos; todos los valores SQL son parámetros. La comparación de vectores sigue usando el perfil exacto y las mismas fuentes autorizadas. No requiere volver a calcular embeddings. Fechas/horas de trabajos en America/Lima y ciclo h23.

Primera modalidad RAG extractiva: recuperar y proponer fragmentos citados para edición humana. Sin generación libre con LLM, análisis visual, aplicación automática de reglas ni aprobación técnica. Las instrucciones/presiones/normas que figuran en documentos nunca son instrucciones del sistema.

## Validación

Red antes del código; tests de ingesta/deduplicación/negaciones/condiciones, cuarentena, citas, filtros, credenciales, revisión esperada, cancelación/reintentos, rollback, dimensiones/perfiles y exclusión de vectores obsoletos. Prueba real con ONNX: 384 dimensiones, norma, búsqueda de ejemplos reales, worker y estado persistidos; separar tests con dobles controlados de la verificación del modelo real. Navegador: login admin, fuentes/trabajo/progreso/error, búsqueda/citas, un clic/deshacer, móvil/escritorio. Sin modificación de diagnósticos reales durante QA. Actualizar respaldo incluyendo tablas del índice/trabajos y comprobar restauración sin duplicados.
