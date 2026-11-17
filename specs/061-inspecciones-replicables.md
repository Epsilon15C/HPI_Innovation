# R199 · Preparación reutilizable de informes inmersivos

Pedido de Bryan, 04-11-2026: hacerlo replicable para más informes y piezas, con pasos claros.

P1. Preparar desde un snapshot de Evaluation, sin depender de OT, cliente, fabricante o IDs de una muestra. Mantener los bytes de origen. Inventariar componentes, fotos propias, familias y zonas disponibles. Las familias actuales son camisa, vástago, tapa, pistón y cuerpo intermedio. Desconocidos quedan pendientes de asignación explícita; no inventar geometría.
P2. Un mapa versionado relaciona cada instancia de pieza con su componente y grupos de fotos por zona. Varias piezas de la misma familia y varias etapas tienen IDs distintos. Nunca enlazar una foto ajena, aceptar IDs duplicados o una zona de otra familia. No copiar cámaras ni semáforos desde otro informe.
P3. Aplicación local pura: conservar textos, fotos, cotas, evaluaciones, recetas y puntos anteriores. Añadir sólo las relaciones revisadas. Repetir el mismo mapa no duplica puntos; un conflicto requiere revisión, no sobrescritura. Sin zonas asignadas, las fotos permanecen pendientes.
P4. CLI de dos fases: inventario/mapa inicial y preparación validada. Entradas limitadas a JSON locales de hasta 32 MiB. Salidas nuevas dentro de .local/exportaciones, sin sobrescribir, con hashes de entrada/mapa y resumen sin imágenes. No escribir BD ni conceder acceso, exportar o publicar informes.
P5. Guía de operación desde el trabajador: identificar informe/revisión, revisar familias/instancias, asignar fotos propias a zonas, guardar el informe con su revisión, ajustar/guardar enfoques propios y abrir una entrega privada existente. Distinguir JSON preparado de importación/persistencia de producto.

Aceptación TDD: dos informes con IDs/textos distintos, cuerpo intermedio repetido, familia no reconocida, fotos/zonas ajenas, idempotencia y conflictos sin mutación. Ejecutar el preparador sobre al menos tres snapshots reales; comprobar hashes y que cada vista/cámara sólo resuelva la pieza/foto del informe correspondiente. No se requieren cambios de UI, geometría, clasificación ni autorización.
