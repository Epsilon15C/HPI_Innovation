# Navegación de inspección para el cliente

R171 · 27-10-2026 · America/Lima. [SDD036](../specs/036-navegacion-inspeccion-cliente.md). Dirección vigente de Bryan: fondo claro, navegación útil y moderna con modelo y hallazgos juntos.

## Resultado

El informe abre en **Inspección**, con piezas, modelo y evidencia en una misma superficie. Desaparece el modal como requisito para comenzar a explorar; el cuerpo de la página conserva su desplazamiento normal. En escritorio hay tres columnas; en ancho intermedio, piezas arriba y modelo/evidencia lado a lado. Sólo las referencias de la pieza activa se dibujan sobre el conjunto para reducir ruido; las otras piezas siguen disponibles y conservan sus colores.

Anterior/Siguiente recorre las referencias reales, incluidos componentes con observación sin punto manual, y deshabilita los extremos. La selección actualiza modelo, foto, observación, recomendación y contador. Ampliar abre el visor existente con la misma pieza/punto; cambiar allí de pieza también se refleja al volver. Las acciones de selección no desplazan la página en escritorio.

En celular se utiliza un selector compacto de pieza y sus puntos. **Más piezas** recupera la lista completa para mostrar varias simultáneamente. **Evidencia** y **Volver al modelo** dan acceso directo a ambos bloques, respetando movimiento reducido. En320px, el modelo pasó de Y635 a Y503 tras revisar la primera composición; en391px queda visible en la primera pantalla. No se fuerza una composición de tres columnas en un teléfono.

Resumen conserva el contenido completo, Fotos mantiene filtro por instancia/Todas y el informe paginado conserva la plantilla oficial. La cabecera se mantiene compacta al navegar por inspección, fotos y páginas. PDF archivado, comparación/zoom, 2D/cotas, semáforo, recetas y permisos permanecen. La carga del visor es diferida en el grafo; al ser la vista inicial, comienza al entrar en Inspección, con espera/error/reintento inline. No se promete que el3D no se descargue durante la entrada.

## Validación

- Dos casos nuevos: secuencia, identidad de pieza/punto, referencia general, pieza sin referencia, inmutabilidad y límites. Rojo de módulo ausente antes de implementarlo; prueba nativa anterior registró cero inspecciones inline y modal con body bloqueado. Verde final: **369/369** en PostgreSQL efímero nuevo/tmpfs retirado.
- Tres entradas web compiladas. Auditor final: siete controles trabajador/cinco cliente correctos, sin herramientas de trabajadores en la entrada cliente. Sin dependencias nuevas.
- Entrega real existente OT2323 / INF-000010 V10: recorrido1→4, último deshabilitado, Camisa/Vástago/Tapa/Pistón, cambio en visor ampliado y regreso, galería4 y retorno a la misma selección, comparación de fotografía, página6 de8, descarga PDF y retorno al panel conservando búsqueda2323. Enlace3D directo del panel sigue abriendo el visor.
- Escritorio1280×800, ancho600 y emulación391×844/320×812 sin desbordamiento horizontal. Modelo girado con interacción real, selección múltiple Vástago/Tapa desde Más piezas, accesos de desplazamiento móvil y cierres/Escape/foco. No equivale a prueba en teléfono físico. Capturas privadas de escritorio, ancho intermedio, modelo/evidencia móvil.
- Cero errores de consola observados; nueve avisos acumulados del mismo tipo de obsolescencia THREE.Clock durante las aperturas. El ajuste fino de materiales del modelo sigue siendo esquemático; no se atribuye diagnóstico, escala o reconstrucción real.

## Datos y operación

Las **53 tablas y diez secuencias son idénticas** antes/después, incluidas sesiones. Se reutilizó el acceso vigente: sin crear entrega, enlace, sesión nueva, informe o exportación. El PDF descargado conserva3.227.545bytes y SHA256 `cddf1afcd6ef3a1a2724033f52c2dbf97b553a1b89d907414fd19ef7aa2decb3`, igual a R170. Word/PDF y sus motores no cambian; no se repite edición manual de Word por este incremento de navegación.

Imagen previa `hpi-informes-local-web:r170-before-navigation` conservada antes de construir. Sólo se reemplaza web; API/worker/vectorizador/base permanecen. Sin migraciones, backfill, inferencias, proveedores de imágenes o AWS. Evidencia privada `.local/validation/r171-*` excluida de Git y capas, con huellas, pruebas, runtime, consola y capturas; no incluir tokens en documentos.

Se aplicaron composición, jerarquía y movimiento funcional de las adaptaciones locales Elaya/Higgsfield de Segundo Cerebro, junto a las skills HPI SDD/TDD/UX/marca/Docker. Se conserva la identidad empresarial HPI y la prioridad posterior de recolectar/cotejar datos antes de ampliar algoritmos. El objetivo completo sigue activo.
