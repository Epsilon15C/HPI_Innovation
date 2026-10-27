# 007 · Visor 3D esquemático de componentes

21-10-2026, America/Lima. Pedido de Bryan: buscar una forma de ver mejor las piezas, ubicar el área y visualizar capas/cortes y distancias. Orden confirmado: primero conservar el avance en el PR y después investigar el 3D.

**Estado: primera implementación local autorizada y construida el 21-10-2026.** Bryan pidió visor esquemático con piezas separadas, cortes, selección de zonas y consulta de cotas existentes. La investigación se conservó después del checkpoint del PR #2, sin fusión a main. Contrato implementado y límites en [hito 06](../docs/HITO-06-visor-3d.md). Los apartados de investigación siguientes conservan propuestas futuras; anotaciones persistidas, CAD calibrado y medición entre puntos no forman parte de esta entrega.

## Contrato de la primera implementación autorizada

**Precisión posterior de Bryan, 21-10-2026: sustituye la interfaz amplia de esta primera entrega.** Dejar un botón pequeño Vista 3D para consulta de una pieza y sus cotas registradas, con giro/zoom/restablecer y esquema 2D. Ventana compacta, encuadre de la pieza seleccionada y selector de familia; sin despiece, controles de corte, zonas o evidencia adicionales en el recorrido. La camisa conserva el corte ilustrativo para ver su interior. Cotas literales de sólo lectura; no deformar la geometría con valores ambiguos ni afirmar que está calibrada. El motor avanzado queda como antecedente interno y en Git, sin controles visibles. Esta precisión prevalece sobre los controles y la ventana ampliada descritos a continuación.

Visor local de consulta, abierto desde Componentes y Control dimensional, cargado bajo demanda. Cuatro familias de geometría esquemática: camisa, vástago, tapa principal y pistón. Mostrar Montado/Separado con separación ajustable, giro/zoom/restablecer, aislamiento/ocultación y cortes longitudinal/transversal. El corte transversal se aplica a la pieza seleccionada con recorrido porcentual; la geometría cortada conserva el cierre de su perfil de revolución. La separación y los perfiles son ilustrativos y nunca se calculan desde lecturas del informe.

Piezas y zonas seleccionables por clic o lista accesible. Para componentes repetidos, elegir el componente del informe por su ID para consultar sus fotos/comentario/recomendación; las cotas actuales son generales por familia porque el contrato existente no almacena lecturas por componente. Un componente sin correspondencia conocida no se asigna a otra pieza automáticamente.

Cotas de sólo lectura, con texto y unidad literales, incluidas claves adicionales y cero. A1–A4 resaltan estaciones ilustrativas, sin coordenadas longitudinales medidas. Mostrar el esquema original para verificar la referencia; referencias sin anclaje revisado mantienen la lectura disponible y señalan ubicación pendiente. Camisa B y vástago B2 se incorporan a las referencias disponibles; conservar B1 existente sin renombrarlo ni tratarlo como B.

Abrir, seleccionar, cortar, separar o cerrar no modifica la evaluación ni guarda anotaciones/modelos nuevos en PostgreSQL. No se exportan renders al informe/Word ni se mezclan con fotos. No hay migración, edición 3D de medidas, cálculo de tolerancias/holguras, carga CAD ni diagnóstico. Ante fallo/contexto WebGL perdido, mantener lista, cotas y esquema 2D y ofrecer reintentar. Probar valores/cortes/mapeo con TDD, render real, selección, cierre y móvil/escritorio; conservar el flujo de captura existente.

## Evidencia disponible

La app usa React 19 y TypeScript. `DimensionalControl.tsx` conserva valores literales en `dimensiones` y unidades opcionales en `dimensionUnits`. Existen cuatro esquemas privados del informe original: camisa, vástago, tapa y pistón. Se inspeccionaron los cuatro; no se encontraron STEP/STP, STL, GLB/glTF u OBJ en este clon ni en el clon fuente local, incluyendo `.local/` y excluyendo Git/node_modules.

En los dibujos de camisa y vástago, A1–A4 son referencias de diámetros en varias posiciones longitudinales; no representan cuatro longitudes acumuladas. Los dibujos no proporcionan las coordenadas axiales numéricas de esas estaciones. Tapa y pistón muestran perfiles escalonados y referencias A–D; el significado y el punto exacto de cada anclaje deben revisarse contra el formato antes de convertirlo en geometría. Las fotos disponibles son evidencia visual; no constituyen por sí mismas una geometría calibrada.

## Alternativa recomendada y fuentes

Empezar con un cilindro esquemático parametrizable, con piezas independientes y procedencia declarada. Después admitir un CAD del componente real cuando exista número de parte/geometría y permiso de uso. Una biblioteca genérica ayuda a estudiar el mecanismo, pero la correspondencia con la pieza de una OT requiere identificación y revisión.

| Necesidad | Opción investigada | Aplicación propuesta |
|---|---|---|
| React/TypeScript | [React Three Fiber](https://r3f.docs.pmnd.rs/) | Renderer de Three.js integrado en React. La documentación vincula Fiber 9 con React 19; evitar el canal alpha de Fiber 10 en la primera implementación. |
| Giro y selección | [Controles Drei](https://drei.docs.pmnd.rs/controls/introduction) y [eventos R3F](https://r3f.docs.pmnd.rs/api/events) | Orbitar, acercar y seleccionar pieza/superficie con clic. |
| Etiquetas sobre la pieza | [Html de Drei](https://drei.docs.pmnd.rs/misc/html) | Nombre, lectura y referencia anclados a objetos de la escena. |
| Corte por posición | [Clipping de Three.js](https://threejs.org/docs/pages/Material.html#clippingPlanes) y [ejemplo oficial](https://threejs.org/examples/webgl_clipping_stencil.html) | Plano deslizable longitudinal o transversal; estudiar el cierre visual de la sección para que un sólido cortado se entienda bien. |
| CAD preparado para web | [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) y [especificación Khronos](https://registry.khronos.org/glTF/) | GLB/glTF con nodos identificados por pieza, origen, versión y unidades verificadas. La convención glTF usa metros; convertir explícitamente al mostrar milímetros. |
| Encontrar CAD de fabricante | [Bosch Rexroth CAD](https://www.boschrexroth.com/en/de/downloads/cad-files/) y [Parker CAD Center](https://discover.parker.com/CAD-CENTER-APAC-ANZ) | Búsqueda por material/número de parte o configurador. Algunas descargas requieren cuenta; no se inició sesión, no se descargaron modelos ni se enviaron datos de clientes. No se encontró ni se verificó el CAD exacto del cilindro de CAT D8T. |

El despiece se construiría moviendo cada pieza desde su posición de montaje; no depende de un servicio de IA. Los cortes de renderizado no equivalen a una operación CAD que modifique o certifique el sólido. Una medición entre puntos de la malla exige geometría a escala y conserva el error/tolerancia de su representación.

## R63 · Interacción del visor propuesta

Botón **Ver pieza en 3D** en Componentes y Control dimensional. Abrir una ventana ampliable; conservar las cuatro secciones y el preview actual del informe. Controles principales: Montado/Separado, Corte, Zonas y Cotas; giro/zoom y restablecer vista.

Mostrar camisa, vástago, tapa y pistón con identificadores estables ligados a `ComponenteEvaluado.id`. Seleccionar desde una lista o directamente sobre la pieza; resaltar selección con color y etiqueta. Permitir ocultar o hacer transparente una pieza para revelar el interior. El despiece usa separación visual, claramente distinta de una distancia real de montaje.

Cargar el visor sólo cuando se abra y usar render bajo demanda. Ante ausencia de WebGL/contexto perdido, mantener el esquema 2D y la edición de lecturas disponibles. La lista de piezas y zonas debe poder utilizarse con teclado y en móvil.

## R64 · Cortes, capas y cotas propuestos

Dos controles distintos resuelven las posibles lecturas de «capas»: separar/ocultar piezas del conjunto y mover una sección a lo largo de la pieza. En una geometría esquemática sin calibrar, el deslizador representa 0–100 % del recorrido ilustrado. Mostrar una distancia en mm requiere longitud, unidad y origen de coordenadas confirmados.

Seleccionar A1, A2, A3 o A4 resaltaría la sección de referencia y abriría su lectura existente. Conservar el valor literal y su unidad; no redibujar la geometría con `parseFloat` de una lectura ambigua. Un valor ausente permanece ausente. Las posiciones dibujadas de A1–A4 no se convierten en distancias medidas.

Estado de escala explícito: `esquematico_sin_escala`, `parametrico_con_medidas` o `cad_identificado`. El segundo exige dimensiones suficientes, mapeo de cotas y unidades revisadas; no convierte automáticamente todas las superficies restantes en medidas. Con escala verificada, mostrar longitudes/diámetros y medición entre puntos del modelo. No usar distancias del despiece para calcular holguras. Una capa de cromado sólo recibe espesor numérico si hay un dato trazable; en otro caso su representación es ilustrativa.

## R65 · Zonas y observaciones propuestas

Catálogo revisable por pieza: superficie exterior/interior, alojamiento de sello, ranura, rosca, ojo/alojamiento, según corresponda al modelo. Vincular cada zona a componente, fotos y observaciones existentes. Un clic selecciona el área y abre los datos para captura manual; no detecta ni confirma un daño automáticamente.

Conservar `modelId`, revisión/hash, `pieceId`, `zoneId`, origen de anotación y posición local opcional. Anclar respecto a la pieza, no a la cámara ni a su desplazamiento de despiece. Una zona en un esquema expresa ubicación aproximada. Cambiar modelo/revisión invalida o deja pendientes los anclajes que no puedan conservarse; no trasladarlos silenciosamente.

Los renders 3D se consideran referencias gráficas. No mezclarlos con fotografías reales de inspección ni con etiquetas de falla para entrenamiento. Exportar una vista al informe requerirá un espacio identificado como esquema referencial y revisión del contrato/Word; no reemplaza fotos ni modifica el formato por abrir el visor.

## R66 · Datos y aceptación propuestos

Mantener el snapshot/versionado del informe; no añadir dependencias de ERP o Gemini. Proponer metadatos aditivos de modelo/anotaciones antes de una migración; guardar sólo al confirmar el informe, con revisión esperada y bloqueo Finalizado vigente. Las anotaciones nuevas empiezan pendientes de revisión. Los modelos de terceros conservan autor, URL, licencia/permiso, versión, hash y unidad comprobados.

TDD antes de implementar: selección pieza↔campo correcta; valores/unidades ausentes sin conversiones inventadas; A1–A4 sin longitudes axiales falsas; corte/despiece sin mutar medidas; anclajes estables al girar o separar y pendientes al cambiar modelo; lectura/captura con teclado; cerrar/cancelar sin pérdida; guardado con CAS y Finalizado; fallo WebGL con fallback 2D. Probar después el render real en móvil/escritorio y confirmar que el preview y el Word mantienen su comportamiento.

La investigación recomendó un visor esquemático del cilindro simple con selección de piezas, despiece, corte y vínculos a cotas/fotos. Esa primera consulta está implementada después de la autorización de Bryan; no incluye captura ni persistencia de anotaciones. Las mediciones precisas requieren geometría y unidades verificadas por dimensión. TDD: tres contratos rojos iniciales, cinco pruebas del dominio verdes y 81 pruebas totales aprobadas. El hito 06 detalla el render observado y los límites de validación.
