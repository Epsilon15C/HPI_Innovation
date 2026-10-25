# Plan técnico completo · Multimodal

1. Contratos y pruebas: entrada, ejecución, evidencias, filas decimales, revisión y aplicación; versiones y casos negativos antes del código.
2. Persistencia/API: fuentes originales y cola/ejecuciones/segmentos/filas en tablas propias, junto a historial/snapshots existentes. Transacciones e idempotencia; paginación de cientos de líneas.
3. Worker local: Poppler por página y OCR Tesseract, faster-whisper para voz/audio/video, lector de CSV/XLSX. Salidas con procedencia; conexión exclusivamente al servidor local llama.cpp con Qwen cuantizado y JSON restringido.
4. Interfaz: centro de entradas, avance de trabajos, tabla estándar paginada, revisión junto a evidencia, contexto explícito y aplicación seleccionada. No alterar el ejemplo público para hacerlo pasar por datos operativos.
5. Evaluación completa: motores reales de cada modalidad; referencia conocida y ausentes/negaciones/instrucciones maliciosas; 500 ítems; recuperación, revisión/aplicación y navegador. Publicar código sólo después de registrar el alcance comprobado.

Hardware observado al iniciar: RTX 3050 Ti Laptop 4 GiB, GPU compartida con otro servicio; RAM física disponible aproximada 2,8 GiB. Docker 11,57 GiB/16 CPU. Candidato: Qwen3-4B-Instruct-2507 Q4_K_M, con capas GPU acotadas, una solicitud, contexto limitado y reposo que descarga memoria; ASR CPU small y descarga al terminar. La elección definitiva depende de la evaluación, no sólo de la ficha del modelo.

Descargas de modelos en `.local/models`, fuera de Git y capas Docker; no se envían documentos a Hugging Face. Fuentes/modelos/versiones y mediciones se registran en docs del frente. El servidor de GPU KUIDDA se inspeccionó sólo para evitar colisión; no se reinicia ni se modifica.

Evaluación de rendimiento R25/R28/R34: comparar Qwen3-1.7B Q6_K con las peticiones sintéticas ya registradas de Qwen3-4B. Mismo prompt/contrato, sin herramientas, identidades ni aprobación; modelo/hash diferenciados. Criterio: conservar todos los ítems del bloque de seis, campos comerciales esperados, ausencia de precio ante negación/ausentes, cero real y evidencia literal; medir tokens/segundo, tiempo y memoria. Interrumpir el worker sólo después de conservar un bloque completo, guardar el estado fallido/reintentable y mantener un único LLM GPU activo. El candidato no sustituye el modelo de trabajo mientras no pase la comparación. Si falla, recuperar el 4B y sus checkpoints.
