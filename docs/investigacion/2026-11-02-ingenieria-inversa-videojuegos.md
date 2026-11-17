# Ingeniería inversa de videojuegos: lecciones para el informe inmersivo HPI

Consulta: 2 de noviembre de 2026, America/Lima (UTC−5).
Pedido: revisar varios casos documentados y su detalle técnico para aprender cómo mejorar el visor de informes.
Estado: investigación y propuesta. No implementación, compilación de juegos, incorporación de sus recursos ni despliegue.

## Resultado

Los casos más útiles para HPI son noclip.website por su reconstrucción de escenas web, OpenGOAL por su método de referencia y optimización, y RT64 por su tratamiento de las transformaciones entre fotogramas. Los estudios de GTA V y DOOM aportan referencias de materiales e iluminación. La decompilación de Super Mario 64 aporta una forma rigurosa de comprobar equivalencia.

Son métodos diferentes. Un análisis de una captura GPU no demuestra que se haya recuperado el motor o su código. Una recompilación estática tampoco equivale a reconstruir manualmente todo el código fuente.

## Casos y detalle comprobado

### 1. noclip.website: reconstruir escenas de distintos juegos en la web

[Proyecto y atribuciones de ingeniería inversa](https://github.com/magcius/noclip.website).

En la ruta GX/J3D inspeccionada, el código representa estados de materiales de GameCube/Wii: iluminación, generación de coordenadas de textura, etapas TEV que combinan colores/texturas, prueba alfa y mezcla/profundidad. A partir de esas estructuras genera shaders. Por tanto, cargar una malla no basta: también hay que reproducir cómo se dibuja.

Archivo: [gx_material.ts](https://github.com/magcius/noclip.website/blob/main/src/gx/gx_material.ts). Estructuras comprobadas: TexGen, TevStage, AlphaTest y RopInfo.

Su [animador J3D](https://github.com/magcius/noclip.website/blob/main/src/Common/JSYSTEM/J3D/J3DGraphAnimator.ts) separa pistas y reloj. sampleAnimationData evalúa fotogramas clave mediante interpolación Hermite con tangentes de entrada/salida; J3DFrameCtrl controla velocidad, repetición y fin. El archivo conserva advertencias sobre comportamientos pendientes: es una implementación inspeccionable, no prueba de reproducción perfecta de cada juego.

El [gestor de renderizado](https://github.com/magcius/noclip.website/blob/main/src/gfx/render/GfxRenderInstManager.ts) separa llamadas de dibujo, listas por pasada y caché de pipelines. Reutiliza instancias con un pool para reducir asignaciones y recolección de basura.

**Aplicación propuesta a HPI:** mantener separadas la forma de la pieza, su material, los datos técnicos y la dirección del recorrido. Una forma sencilla puede ganar mucho con materiales coherentes y movimiento bien dirigido. No se propone reemplazar Three.js por el renderer de noclip.

### 2. Jak & Daxter / OpenGOAL: entender antes de optimizar

La [arquitectura del proyecto](https://github.com/open-goal/jak-project/blob/master/docs/project-overview.md) separa decompilador, compilador GOAL para x86-64, código OpenGOAL/GOOS y runtime C++. La salida del decompilador está destinada a revisión humana; no pasa directamente al compilador.

En [Porting Tfrag](https://opengoal.dev/docs/porting-info/drawable_and_tfrag/porting_tfrag/), el autor documenta dos renderizadores lentos de referencia antes de crear tfrag3. El original prepara cadenas DMA; VIF carga datos/programas, VU transforma vértices y produce paquetes GIF para dibujar. Hay buffers dobles que permiten solapar transferencia, transformación y dibujo.

La versión PC preprocesa niveles fuera de ejecución, reorganiza datos y delega transformaciones y recorte a la GPU. El autor destaca reducir llamadas de dibujo.

**Aplicación propuesta a HPI:** conservar una escena de referencia fija con encuadres comparables. Primero validar forma, posición de las anotaciones y evidencia; después medir y optimizar. Precalcular recursos reutilizables en vez de regenerarlos al cambiar de capítulo.

### 3. Super Mario 64: comprobar que la reconstrucción coincide

El [proyecto n64decomp/sm64](https://github.com/n64decomp/sm64) es una decompilación. Su [Makefile](https://github.com/n64decomp/sm64/blob/master/Makefile) distingue compilación coincidente y código alternativo portable. Usa IDO para la ROM coincidente; las variantes GCC o no coincidentes desactivan la comparación. COMPARE comprueba el SHA-1 de la versión seleccionada.

Esto verifica igualdad binaria en las configuraciones previstas. No prueba por sí solo rendimiento o aceptación de un port distinto.

**Aplicación propuesta a HPI:** separar pruebas de contratos exactos —ID de pieza, foto vinculada, unidades, persistencia— de comparación visual. En el navegador la imagen completa puede variar entre GPU; no se propone exigir un hash idéntico del render.

### 4. Majora’s Mask / Zelda64Recomp y RT64: continuidad espacial

[Zelda64Recomp](https://github.com/Zelda64Recomp/Zelda64Recomp) traduce estáticamente el programa a otra plataforma y usa RT64. El proyecto explica que no depende de la decompilación como fuente principal del port; sí usa conocimiento, cabeceras y algunas funciones de ella para modificaciones.

[RT64](https://github.com/rt64/rt64) registra las llamadas de un fotograma antes de ejecutarlas. Intenta relacionarlas entre fotogramas por parámetros, texturas, posición, orientación y velocidad. Para interpolar, descompone transformaciones cuando puede, interpola sus componentes y las recompone. El README reconoce que la correspondencia automática es experimental.

También documenta ubershaders para evitar pausas por compilación de pipelines y carga asíncrona de paquetes de texturas. El ray tracing sigue declarado en desarrollo y no disponible en ese repositorio público; no se presenta como capacidad ya lista.

**Aplicación propuesta a HPI:** nosotros conocemos la identidad de cada pieza. Debemos conservarla explícitamente, con pivotes y anclas locales, y animar posición/rotación/escala desde la pose actual. No necesitamos inferir correspondencias como un port de un juego.

### 5. GTA V: inspeccionar cómo se construye un fotograma

El [estudio de Adrian Courrèges](https://www.adriancourreges.com/blog/2015/11/02/gta-v-graphics-study/) analiza una captura de la versión PC DirectX 11 de 2015. Describe un renderer diferido con buffers de propiedades de superficie y selección de detalle según distancia.

En la configuración estudiada, los reflejos ambientales parten de seis caras HDR de 128 × 128, con geometría simplificada y sin dibujar coches/personajes en ellas. Esto muestra un compromiso visual concreto, no una simulación completa del entorno. Algunas explicaciones del autor son hipótesis y están señaladas como tales.

**Aplicación propuesta a HPI:** diseñar un entorno de estudio claro que produzca reflejos legibles sobre acero y cromo. El aspecto metálico necesita algo adecuado que reflejar; aumentar polígonos no resuelve por sí solo un material plano. Evaluar detalle por tamaño en pantalla.

### 6. DOOM 2016: profundidad mediante pasadas selectivas

El [estudio de Courrèges](https://www.adriancourreges.com/blog/2016/09/09/doom-2016-graphics-study/) combina una captura Vulkan con información técnica publicada por los desarrolladores. El SSAO descrito trabaja a media resolución y usa profundidad, normales y datos especulares para oscurecer encuentros y evitar fugas de brillo.

Los reflejos de pantalla se combinan con mapas ambientales como alternativa cuando falta información visible. El estudio muestra también límites y artefactos de estas técnicas. No recupera el código del motor.

**Aplicación propuesta a HPI:** probar oclusión de contacto discreta para leer huecos, sellos y encuentros. Medir su coste y conservar una alternativa móvil. No añadir un conjunto completo de efectos sólo por parecerse a un videojuego.

## Situación de HPI inspeccionada

Repositorio: HPI_Innovation_local; rama codex/cicd-ec2-cierre; HEAD observado 04c3f0d42392da9a15809878977e399285225c8f. Hay WIP compartido que no forma parte de este análisis.

- frontend/package.json fija Three 0.186.1, React Three Fiber 9.8.2 y Drei 10.7.9.
- AssemblyScene.tsx ya usa materiales estándar, entorno RoomEnvironment prefiltrado con PMREM, sombras y Canvas bajo demanda con DPR entre 1 y 1,5.
- Las piezas actuales son esquemas paramétricos con detalles mecánicos. No son un CAD reconstruido del equipo real.
- R193 ya conserva escena/grupos durante capítulos y montaje. El helper shared/immersive-report-motion.ts retoma la pose capturada al cambiar de destino.
- Estos hechos proceden de lectura del código. Este turno no mide FPS ni vuelve a validar móvil, PDF, autenticación o nube.

Por tanto, la propuesta consiste en mejorar la dirección visual y los recursos sobre esta base. El motor actual ya permite ensayar esas mejoras; la necesidad de sustituirlo no queda demostrada por esta investigación.

## Propuesta concreta para el próximo lote, sujeta a selección

| Prioridad | Mejora propuesta | Criterio observable |
|---|---|---|
| 1 | Referencia visual por familia de pieza: silueta, biseles, huecos, sellos y acabado | Misma cámara/luz permite comparar antes/después con una referencia identificada |
| 1 | Biblioteca coherente de acero, cromo y elastómero, con detalle superficial de fabricación ilustrativo | Se distinguen por reflejo y rugosidad, incluso sin color de estado; no simula daños no documentados |
| 1 | Cámara dirigida por hallazgo: conjunto → pieza → zona → evidencia → retorno | Mantiene orientación y el usuario puede interrumpir para explorar; nunca abre una foto de otra pieza |
| 1 | Identidad estable de pieza y ancla local del hallazgo, desacopladas de la malla | Rotar, separar y reunir no desplaza el marcador a otra pieza; referencia aproximada identificada como tal |
| 2 | Oclusión de contacto/entorno y prueba de calidad móvil | Mejora lectura de uniones sin oscurecer evidencia; comparar coste antes de activarlo |
| 2 | Preparación y reutilización de geometrías/materiales/texturas | Cambio de capítulo no recrea el renderer ni dispara carga/recompilación innecesaria |
| 2 | Captura comparable y medición por pasada | Registrar tiempos de CPU/GPU cuando sea posible, llamadas de dibujo, memoria y tamaño de recursos en escritorio y móvil físico |

Secuencia propuesta para un informe: vista general breve → enfoque continuo de la pieza → indicación de zona → foto original y observación al costado → siguiente pieza → ensamblaje final. La duración debe servir a la lectura y admitir omitir/pausar; no se deduce una duración ideal de los juegos revisados.

Las fotos y mediciones siguen siendo evidencia del informe. El esquema ubica y explica. Una textura ilustrativa no acredita una rayadura, su profundidad ni una tolerancia.

## Verificación y límites

Se consultaron documentación de los autores, repositorios y archivos concretos. No se compilaron ni ejecutaron estos juegos y no se verificó de forma independiente la exactitud de sus ports. Los análisis de GTA V/DOOM corresponden a capturas y configuraciones históricas indicadas, no a versiones actuales de sus motores.

La URL tentativa rt64/src/hle/rt64_transform_processor.cpp devolvió 404. La explicación de RT64 se apoya en su README accesible, no en ese archivo. No se incorporaron recursos de juegos ni se propuso ocultar los datos públicos del visor mediante ofuscación.

Sólo se añadieron este documento y notas del frente R194 en ESTADO.md/PLAN.md. Se conserva la vista local ya levantada y los otros frentes. No hay cambios de producto, modelos, clasificador, datos privados, dependencias, nube ni consumo de API.
