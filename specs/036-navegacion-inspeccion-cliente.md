# Inspección integrada y navegación del informe cliente

R171 · 27-10-2026 · America/Lima. Bryan rechaza la composición R170 y precisa: fondo claro, mejor navegación, útil/vistosa/moderna. La selección anterior de fondo oscuro queda revocada. Reutilizar capacidades reales y las skills Elaya/Higgsfield con marca HPI.

## Contrato observable

- Abrir el informe en Inspección: piezas,3D y evidencia juntos, sin ventana modal inicial ni bloqueo de scroll. Cabecera compacta; fotos/comentarios/recomendación de la selección visibles en la misma superficie clara. No cambiar formato oficial ni convertir la vista en una portada editorial.
- Piezas/puntos/modelo actualizan la misma selección. Anterior/Siguiente hallazgo recorre referencias existentes, incluidos componentes con observaciones sin punto; límites deshabilitados, sin inventar hallazgos. Fotos de la pieza lleva a la galería filtrada.
- Ampliar abre el visor existente conservando pieza/punto; volver a la inspección conserva esa selección. Resumen, galería, PDF archivado e informe paginado siguen disponibles. La carga del visor permanece diferida en el grafo, con espera/error/reintento inline al incrustarlo; nunca un modal de carga por abrir el informe.
- Móvil apila navegación/pieza/modelo/evidencia, con selector compacto de pieza/puntos y Más piezas para recuperar visibilidad múltiple. Evidencia/Volver al modelo permiten saltos directos y respetan movimiento reducido. Ancho intermedio muestra modelo y evidencia lado a lado. Ningún desbordamiento horizontal en391/320px. Teclado/foco/Escape y retorno al panel con búsqueda conservados. Fondo claro, sin cambio de clasificación, colores/recetas/valores o permisos.

Prueba roja/verde del recorrido por referencias, identidad de puntos/piezas y límites. Compilar tres entradas, auditor de carga y QA real en escritorio/móvil: inspección inline, pieza/punto, siguiente/anterior, ampliación, galería, páginas y descarga. Comparar PDF/huellas PostgreSQL sin guardar el informe. Recuperar web anterior por imagen antes de activar; no tocar API/base/modelos/AWS.
