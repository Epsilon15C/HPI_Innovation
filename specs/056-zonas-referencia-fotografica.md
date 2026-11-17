# R195 · Zonas de referencia fotográfica

Ampliación del pedido de Bryan, 02-11-2026, America/Lima: estandarizar dónde se fotografía cada subparte y vincular imágenes al punto correspondiente.

F1: catálogo de zonas versionadas por familia (camisa/vástago/tapa/pistón/cuerpo intermedio), etiqueta, posición local aproximada y encuadre recomendado. Las anclas de variantes revisadas pueden diferir del esquema genérico; no inferir profundidad o ubicación de daño a partir de una foto.

F2: campo opcional referenceZoneId en AssemblyPoint. Los puntos históricos sin campo conservan posición/fotos/recetas. Guardado JSON versionado existente en PostgreSQL conserva el nuevo campo, sin migración de tabla. Validación de zona perteneciente a la familia tanto en cliente como servidor. El contrato ejecutado es backend/src/local/assembly-view.ts; report-content.schema.json pertenece al otro contrato documental y no se modifica.

F3: edición trabajador permite elegir una referencia, ver la orientación sugerida y marcar varias fotos propias. Seleccionar zona coloca un ancla aproximada ajustable; no enlaza fotografías por heurística ni cambia el diagnóstico. Selección manual sigue disponible. Guardar exige foto propia y revisión normal del informe; informe finalizado conserva bloqueo.

F4: cliente ve el nombre de la zona en punto/recorrido y abre sus fotos, observación y recetas existentes. No publica el catálogo privado de otros clientes. Colores/clasificación conservan su fuente; ninguna zona genera un semáforo.

F5: inventario local reproducible de conjuntos vistos en el corpus con fuente/hash, identificadores originales, recuentos por documento/grupo, fotos candidatas y revisión geométrica pendiente. No equivale a todos los ejes del mercado ni a todos los modelos 3D implementados. Separar variante renderizable, referencia visual parcial e identificación sólo documental.

Aceptación: rojo y verde para catálogos independientes, pertenencia por familia, rechazo de foto ajena, ida/vuelta JSON y contrato servidor; UI trabajador crea punto, cliente lo muestra y abre sólo fotos elegidas. Persistencia real en PostgreSQL se acredita sólo tras prueba aislada; JSON en memoria no la sustituye.
