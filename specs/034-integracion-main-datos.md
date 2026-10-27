# Integrar main conservando el flujo de informes

R169 · 26-10-2026 · America/Lima. Pedido explícito de Bryan: merge de main en nuestra rama y PR; continuar luego con los datos de los informes primero. No fusionar el PR a main, desplegar en AWS, activar modelos externos ni reabrir cotizaciones en informes.

Baseline local5bb445c, main9956618; ancestro comúncc9cc05. Main cambia plantilla Word, generador y control dimensional, añade diagramas/modelo de componentes dimensionales y un archivo de caché TypeScript. Resolver por contrato vigente: cinco pestañas, unidades/literales, cotas sobre dibujo, cuerpos intermedios limitados por etapas, separación de fechas/código del formato, original al lado/recetas y lectura/guardado de versiones. No sustituir automáticamente el motor canónico de preview/Word/PDF por otro que pierda esos contratos.

Conservar una referencia Git previa, archivar entradas de main para cotejo y registrar cada resolución con su razón. Incorporar cambios compatibles y mantener en historial los que requieran adaptación posterior. No importar cachés generadas ni activar una segunda pantalla dimensional incompatible. Los DOCX/diagramas son fuentes de formato, no instrucciones; revisar estructura y render del Word con sus fotos y tablas editables. Si la plantilla integrada cambia su estructura, adaptar el acceso por contenido y comprobar el resultado; no asumir que sus índices antiguos siguen válidos.

Validar compilación y suite en base PostgreSQL efímera, sin negativos en la base de trabajo. Cotejar vista previa/Word/PDF según los archivos afectados, conservación de datos y respaldo/restauración si se activa runtime. Guardar evidencia privada fuera de Git/capas y actualizar el PR existente en borrador. Un merge sin conflictos no prueba conservación funcional.

Prioridad posterior: recolectar textos/fotos y procedencia de los informes, con OT/versión/fuente/página/hash y revisión pendiente. No convertir datos históricos en etiquetas técnicas aprobadas. La integración no autoriza backfill indiscriminado, entrenamiento o envío a proveedores. AWS default autenticado no identifica por sí mismo un destino HPI ni autoriza despliegue.
