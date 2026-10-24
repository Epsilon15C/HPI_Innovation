# Hito 13 · Conjunto 3D y comparación de fotografías

24-10-2026, America/Lima. Implementación local en `codex/flujo-informes-local`. Contratos escritos antes del código: [R105–R107](../specs/020-conjunto-3d-local-hallazgos.md) y [R108](../specs/021-realce-fotografias.md).

## Uso

1. Abrir Componentes evaluados → Vista 3D. Las casillas muestran una o varias piezas; Sólo esta pieza y Todas simplifican la selección. Arrastrar gira, la rueda acerca/aleja y Restablecer ajusta el conjunto. Separación reúne/separa las piezas; Ver interior abre las camisas de forma ilustrativa.
2. Añadir pieza permite una forma básica adicional, incluido cuerpo intermedio. El vínculo opcional identifica el componente del informe; añadir la forma no crea ni modifica una pieza física. Posición visual permite desplazar/superponer la instancia sin unidades mecánicas.
3. Seleccionar una pieza con fotos, Añadir punto y pulsar su superficie. Elegir una o varias fotos propias y Guardar punto. La observación específica es opcional: vacía muestra el comentario vigente de ese componente. Pulsar el punto o su fila abre evidencia y galería.
4. Pulsar la fotografía abre original y realce en paralelo. Arrastrar sobre la original elige una zona; también existen controles porcentuales. Contraste, iluminación, grises y bordes se combinan con intensidades y zoom. Descargar PNG y Receta JSON conservan archivos separados.
5. Guardar el informe con el control normal persiste `assemblyView` en JSONB y en su versión. Guardar punto cambia el borrador. El reporte completo consulta sin edición; Finalizado conserva su bloqueo hasta reapertura explícita.

Los modelos son formas ilustrativas, sin escala y sin reconstrucción CAD. La posición del punto representa una ubicación manual en ese esquema. Los filtros muestran variaciones de la imagen; no identifican ni confirman daños. El portal de clientes continúa como desarrollo posterior, conforme a R98–R104.

## Datos y herramientas

- `shared/cylinder-viewer.ts`: instancias con ID propio, transformaciones visuales y anclajes locales. No se resuelve evidencia buscando globalmente por nombre o familia. Una foto/componente retirado queda pendiente.
- `backend/src/local/assembly-view.ts`: forma acotada, coordenadas numéricas finitas previas a la coerción de AJV, IDs únicos y rechazo de fotos de otra pieza. Sin migración; hereda guardado transaccional, revisión, conflicto y cierre existentes.
- `shared/photo-inspection.ts`: catálogo `PHOTO_INSPECTION_TOOLS`, `validatePhotoRecipe` y `applyPhotoRecipe`. Receta versión 1 con fuente, orientación, región normalizada y pasos ordenados. La copia de análisis orientada tiene hasta 1600 px; el resultado no recupera detalle ausente.
- El worker procesa una copia; cambiar receta/cerrar termina el trabajo anterior e invalida respuestas antiguas. Sin red, modelos ni paquetes nuevos para los filtros. La receta no incluye base64 ni ejecuta un agente; es el contrato que podrá consumir uno después.
- Fotos originales, observaciones, tablas y exportaciones permanecen independientes del realce. La composición de páginas excluye los metadatos 3D. No se guardan los PNG de realce dentro del informe automáticamente.

## Comprobaciones

- Rojo real previo del dominio: tres fallos por las funciones 3D aún ausentes. Verde focal: tres aprobadas. El primer intento con Docker detenido se registró como fallo de entorno, sin contarlo como rojo.
- Prueba de API previa a la guardia: esperaba 400 y recibió 200 ante coordenadas inválidas. Después detectó coerción de null a cero; comprobación previa al validador corrige el caso. Integración aislada: estructura, evidencia propia, recarga, nueva versión, conflicto 409, cierre y bloqueo 423, historial conservado.
- Subagente de fotografías: siete fallos y una aprobada con implementación de identidad; ocho aprobadas tras implementar filtros. Inmutabilidad, alfa, ROI, orden, determinismo, límites, parámetros inválidos y superficies uniformes incluidos.
- API y ambas entradas web compiladas. Suite final: **131 aprobadas, cero fallos**, con `test-db` efímera/tmpfs y separada de `db`. Prueba de composición incluye un getter que falla si PDF/Word recorren `assemblyView`.
- Navegador real: informe EV-2325/OT2321, su copia ya identificada para distribución. Cuatro piezas iniciales, quinta forma añadida, una/varias, separación, giro, punto sobre superficie con dos fotos y comentario literal, galería, reapertura y recarga del borrador. Consulta del reporte sin botones de edición; sus nueve páginas conservadas.
- Fotografía real de camisa: original 648 × 449; región manual y PNG descargado de 200 × 209, coincidente con el JSON. Combinación de filtros y cierre durante cambio de receta; Escape cierra la comparación sin cerrar el diálogo padre. También accesible desde Ampliar fotografía en el formulario.
- Ventana de 391 px: comparación apilada, ancho de diálogo 391/391 sin desbordamiento; visor desplazable. Override retirado. Consola sin errores en la sesión comprobada.
- Veintidós huellas SQL iguales antes/después; no se guardaron/finalizaron informes existentes. Guardado/cierre del nuevo campo comprobados en PostgreSQL aislado. Los puntos visuales de QA quedan sólo en el borrador del navegador hasta guardar explícitamente.

Evidencia privada en `.local/validation/assembly-*` y `photo-inspection-*`: red/green, compilación, suite, huellas, captura del conjunto, original/realce, móvil, PNG y JSON descargados. No se añade corpus ni fotos a Git.

No se repitió una apertura de Word de escritorio ni una medición física del cilindro: el generador no cambia y esta validación comprueba composición y lector. La alternativa 2D se probó con su botón; no se forzó una pérdida de GPU.
