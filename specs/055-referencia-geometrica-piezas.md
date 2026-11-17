# R195 · Forma de las piezas a partir de referencias

Pedido de Bryan, 02-11-2026, America/Lima: comparar fotos con tapa y demás piezas, buscar referencias de partes y corregir las diferencias del 3D. Mantener fondo claro y recorrido inmersivo.

## Referencias y límites

OT2323 identifica marca CATERPILLAR, modelo CAT D8T y conjunto155-3653. Las fotos locales muestran tapa de ocho taladros y toma lateral, camisa con ojo y cuello, vástago con ojo transversal/espiga roscada y pistón con ranuras vacías. La ficha oficial del conjunto confirma compatibilidad D8T; la guía Cat D8T distribuida por Thompson Tractor, página12, identifica155-3653 como Ripper Lift Cylinder. No se obtuvo despiece dimensional completo ni serie del equipo. La ficha155-3849 es candidata de tapa, sin confirmar pertenencia a este conjunto.

Fuentes: https://parts.cat.com/en/catcorp/product/155-3653 y https://thompsontractor.com/wp-content/uploads/2021/05/D8T-Dozer-Parts-Reference-Guide.pdf . Formas visibles desde fotos; dimensiones de fabricación, tolerancias, superficies ocultas y correspondencia exacta por serie no acreditadas. No reproducir desgaste, corrosión ni rayaduras como diagnóstico geométrico.

## Contrato

G1: catálogo de modelos versionados separado del informe. Selección automática sólo por fabricante y número de conjunto exacto normalizado; no porOT, cliente, nombre del informe, modelo de máquina solo o texto de daño. Desconocidos conservan el esquema genérico. Sin mutar el informe ni sus fotos/IDs/cotas/unidades/clasificación.

G2: variante de referencia155-3653 con brida de ocho taladros realmente abiertos, alojamiento escalonado y toma lateral con cuatro fijaciones; camisa con brida, cuello y ojo transversal; vástago con ojo y rosca en extremo opuesto; pistón con alojamientos vacíos y cara rebajada. Proporciones ilustrativas, no CAD. No añadir sellos instalados cuando las referencias muestran alojamientos desmontados.

G3: conservar eje localY, identidad/grupos de pieza, offsets y puntos guardados. Malla y geometría auxiliar pertenecen a la misma pieza y reciben clics. Taladros y ojos no se representan con discos pintados. Cotas siguen literales y esquema sin escala; no deducir unidades ausentes ni redimensionar por lecturas históricas sin unidad.

G4: referencia aplicada en recorrido y exploración del cliente. Cámara/encuadre y despiece consideran la extensión de ojos y bridas. Interior muestra corte coherente de la variante. Transiciones/replay/omitir, teclado y movimiento reducido mantienen el contratoR193. No nuevo autoplay ni librería.

G5: indicación breve de modelo referencial y acceso a procedencia/límites. Fallo de selección o falta de evidencia mantiene esquema genérico/fotos accesibles. Datos y anotaciones persisten con su contrato actual; no cambia DB/API/exportación/acceso.

## TDD y aceptación

Primero prueba roja: selección exacta/fallback, rayos que atraviesan taladros y ojos y chocan en material contiguo, corte sin tapar el alojamiento, geometría finita, transparencia y liberación de recursos. Verde y regresiones existentes de modelo/recorrido/movimiento. Build integrado Three/Fiber real con recursos acotados y evidencia local.

QA en snapshot realOT2323: comparar tapa/camisa/vástago/pistón con sus fotos, vistas frontal/isométrica/lateral, interior, capítulos/cambios rápidos/montaje/replay/omitir y retorno a explorar. Escritorio y móvil emulado sin overflow/errores; conservar fotos y snapshots por hash. No afirmar precisión CAD, FPS/dispositivo físico, fulltypecheck, PDF/cloud o aceptación técnica sin esa evidencia.


Ampliación vigente: SDD056 añade referenceZoneId opcional y cambia validación/proyección delAPI; no migraciónPG. QA detectó pose de pistón exterior y se corrigió con anclaje de montaje ilustrativo sin alterar offsets guardados. Verde38pruebas; integraciónPG pendiente por daemonDocker no disponible.
