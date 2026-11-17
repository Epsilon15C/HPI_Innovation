# Referencias 3D y fotografías por zona

Actualizado: 02-11-2026, America/Lima. Implementación local R195; especificaciones055 y056.

## Uso

1. Abrir el conjunto3D del informe en modo trabajador y elegir la pieza.
2. Pulsar Añadir punto.
3. Elegir Referencia fotográfica. El modelo coloca un ancla aproximada y muestra el encuadre recomendado.
4. Seleccionar explícitamente una o varias fotos de esa pieza. Ajustar el punto sobre el modelo si hace falta.
5. Guardar el punto y después guardar el informe con su mecanismo normal.

Ubicar manualmente mantiene el flujo libre. La referencia no clasifica el daño ni cambia su semáforo. El cliente abre las fotos propias del punto y conserva observación, recomendación y recetas. La ubicación es orientativa y no se convierte en una medición.

## Zonas de captura

| Pieza | Referencias disponibles |
|---|---|
| Camisa | Interior/bruñido; boca/asiento de tapa; exterior; ojo/caras de anclaje; toma hidráulica |
| Vástago | Cromado; espiga/rosca; ojo de anclaje; caras laterales del ojo |
| Tapa | Alojamientos de sellos; taladros de fijación; cara de toma/roscas; brida/exterior |
| Pistón | Ranuras de sellos; caras; alojamiento del vástago; diámetro exterior |
| Cuerpo intermedio | Interior; exterior; alojamientos/extremos |

Son20 zonas versionadas. Para un ojo, tomar una vista axial del alojamiento y ambas caras. Para cromado, una vista longitudinal y un detalle con luz rasante. Para una tapa, una foto completa de su frente, otra de alojamientos y otra de toma/fijaciones. Estas vistas apoyan el registro; no garantizan que un defecto sea visible o medible.

Contrato: referenceZoneId opcional en AssemblyPoint. La zona debe pertenecer a la familia y las fotos a la pieza. Los puntos anteriores conservan su ubicación y sus fotos. No se cambia una posición guardada cuando cambia el catálogo. El esquema del API y la proyección cliente permiten este campo; el contenido se conserva mediante el guardado JSON versionado existente, sin migración de tabla. Prueba real de PostgreSQL de este lote pendiente por Docker detenido.

## Fidelidad del conjunto155-3653

| Before | After | Why |
|---|---|---|
| Tapa como aro genérico | Brida de ocho taladros abiertos, alojamiento escalonado y toma lateral con fijaciones | Rasgos visibles en las fotos del informe |
| Camisa abierta simple | Brida, cuello y ojo transversal con alojamiento | Reconocer las partes fotografiadas |
| Vástago sin ojo | Ojo transversal, tramo cromado y espiga roscada en extremo opuesto | Relacionar superficie, anclaje y unión |
| Pistón con sellos instalados ilustrativos | Alojamientos vacíos y cara rebajada | Las referencias muestran el componente desmontado |
| Pistón fuera del cuerpo en la primera prueba del montaje | Pose de referencia con pistón dentro de la camisa y unión con el vástago | Coherencia visual del conjunto |
| Puntos numerados sin zona estándar | Referencias con nombre, fotos propias y encuadre sugerido | Captura repetible y evidencia más fácil de encontrar |

La selección usa fabricante y conjunto exacto normalizado; no OT, cliente, observación o modelo de máquina solo. Desconocidos mantienen esquema genérico. Este catálogo versiona una representación fotográfica, no un CAD del fabricante ni una reconstrucción dimensional. No reproduce corrosión, picaduras o rayaduras como geometría acreditada.

La [ficha oficial155-3653](https://parts.cat.com/en/catcorp/product/155-3653) confirma su compatibilidadD8T. La [guía de partes D8T distribuida por Thompson Tractor](https://thompsontractor.com/wp-content/uploads/2021/05/D8T-Dozer-Parts-Reference-Guide.pdf), página12, identifica el conjunto de levante del ripper. No se obtuvo despiece dimensional completo o identificación por serie. La tapa155-3849 encontrada es una candidata no confirmada, y no determina el modelo.

## Base privada del corpus

Inventario local:43 documentos,37 grupos de identificación,27 con número de conjunto y5 referencias de vástago revisadas visualmente. Una variante dispone de geometría de referencia; las demás conservan su revisión pendiente. Las fotos de detalle parcial no confirman extremos o proporciones que no muestran.

La agrupación utiliza fabricante normalizado y número de conjunto; los documentos sin número quedan separados. Se conservan los identificadores y contextos originales. La frecuencia es documental y no representa la frecuencia de ejes del mercado.

Generador: harness/build-reference-catalog.py. Salida privada JSON/CSV/galería en .local/exportaciones/2026-11-02/catalogo-ejes/. Reejecuciones generan una carpeta nueva si ya existe un catálogo. Fotos copiadas sin transformación y comprobadas porSHA-256. Miniaturas no revisadas se identifican como candidatas. No se publica este corpus en el informe compartido del cliente.

## Validación

38 pruebas acotadas aprobadas:5 de geometría/ensamblaje,4 de zonas/esquema/proyección y29 regresiones. Revisión semántica de siete módulos raíz sin diagnósticos; no es la comprobación completa del frontend.

QA con informe realOT2323: fotos/forma de las cuatro piezas, vistas frontal/isométrica, giro, corte, montaje/repetir/omitir, continuidad de un Canvas y móvil emulado391×844 sin overflow. Dos zonas se crearon, guardaron y reabrieron en la copia de prueba de la pestaña; se verificó la foto correcta. Esa copia usa almacenamiento de sesión de QA y no acredita guardado en PostgreSQL.

Se verificó el rechazo de zonas de otra familia/fotos ajenas y la conservación del identificador en la proyección cliente. Docker no tiene daemon disponible; queda pendiente integración API/BD aislada. No hubo publicación, reclasificación, modelos externos, consumo API ni cambios de PDF/Word/autenticación. Evidencia local en .local/exportaciones/2026-11-02/referencia-piezas/.
