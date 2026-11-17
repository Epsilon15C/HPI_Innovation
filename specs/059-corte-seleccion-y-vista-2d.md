# R197 · Corte visible, selección y controles compactos

Pedido de Bryan, 02-11-2026 America/Lima: compactar controles, orientar el corte para ver interior sin cilindro acostado, quitar puntos duplicados del modelo, corregir 2D y distinguir piezas metálicas seleccionadas. Investigar opciones inmersivas posteriores sin implementarlas automáticamente.

C1: Corte interior activa una vista orientada hacia el lado abierto y con el eje largo vertical en pantalla. Desactivar devuelve a isométrica. Ver recorrido conserva orientación de corte. Órbita manual disponible y cotas/datos sin cambios.

C2: En presentación cliente no mostrar puntos, líneas o carteles superpuestos al 3D; fotos y tarjetas conservan vínculos, recetas y evaluaciones. Edición manual puede mostrar referencias durante colocación. No borrar puntos del informe.

C3: La pieza seleccionada usa tinte azul turquesa y contorno de aristas, reversibles al seleccionar otra; resto conserva material metálico. Selección es distinta de verde/amarillo/rojo de evaluación. No modificar evaluaciones ni colores guardados.

C4: La vista local 2D sirve los cinco dibujos originales del formato por ruta estática local propia. El portal real conserva su assetBase autorizado. No sustituir dibujos por geometría inventada. Cambiar pieza y ampliar conserva imagen y cotas. Falla observable si recurso ausente, sin pantalla vacía silenciosa.

C5: Acciones principales visibles y controles secundarios dentro de Ajustes, activables con teclado. En móvil botones de al menos44px y sin desborde. Fondo claro. No se agrega panel/modal de confirmación.

Aceptación: TDD selección reversible, cámara y política de referencias; compilación acotada; QA copia real OT2323 en escritorio/móvil emulado: corte abierto y vertical, elección de pieza, fotos, 2D de familias, zoom y vuelta3D, movimiento/arrastre previos. SinAPI/modelos/deploy/DB. Investigación con fuentes primarias y opciones propuestas por prioridad, coste relativo y datos requeridos.

## Resultado local · 2026-11-02 14:48 America/Lima

C1–C5 implementados y comprobados en copia realOT2323, escritorio/móvil emulado.28pruebas pasan;6raíces de tipos sin diagnósticos; compilación final sin advertencias. Los5dibujos originales se sirven con hash exacto. Lectura de cotas habilitada. Investigación con10opciones en docs/investigacion/2026-11-02-informe-inmersivo-clientes.md. Evidencia privada corte-compacto/resultado-verificado.json. Sin cambios de contrato, BD, clasificación o despliegue.
