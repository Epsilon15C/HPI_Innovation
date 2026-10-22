# Hito 06 · Visor 3D esquemático

**Corrección posterior:** Bryan pidió reducirlo a una opción pequeña para ver cotas y mover la pieza. La interfaz vigente usa Vista 3D, ventana compacta, una familia encuadrada, lecturas, giro/zoom/restablecer y esquema 2D. Retira los controles avanzados de la interfaz. El contenido siguiente conserva el alcance y la validación del primer hito, no el recorrido vigente. Ver la precisión superior del SDD 007.

21-10-2026, America/Lima. Rama `codex/flujo-informes-local`; continuación del PR #2, sin fusión a main. Pedido autorizado: piezas separadas, cortes, zonas seleccionables y cotas existentes. El [SDD 007](../specs/007-visor-3d-propuesta.md) distingue esta primera consulta de las propuestas de CAD y anotaciones futuras.

## Comportamiento entregado

- **Ver pieza en 3D** desde Componentes o Control dimensional, conservando el informe abierto. En Componentes empieza en su familia y su ID. Las familias sin correspondencia conocida no reciben un modelo diferente por defecto.
- Camisa, vástago, tapa principal y pistón mediante perfiles de revolución locales. Montado/Separado, separación ajustable, giro, zoom, restablecer, ocultación, aislamiento y transparencia de las otras piezas.
- Corte longitudinal con apertura angular; caras del corte cerradas por el perfil. Corte transversal sólo de la pieza seleccionada, con recorrido porcentual y cierre anular/lleno según el perfil; conserva el hueco interior cuando corresponde.
- Clic en la geometría o lista para seleccionar pieza; zona aproximada por superficie/posición, con selector accesible. Cota seleccionada con marcador y lectura literal. Diámetros y longitudes se representan con marcadores diferentes. No se usa la separación para calcular medidas.
- Cotas generales de la familia, no por componente individual: ese es el contrato vigente de `dimensiones`/`dimensionUnits`. Valores, cero, claves adicionales y unidades ausentes se conservan. Camisa B y vástago B2 se ofrecen sin renombrar la B1 antigua. Una referencia sin anclaje revisado conserva lectura y aviso de ubicación pendiente.
- Esquema original 2D disponible; observación, recomendación y primeras cuatro miniaturas del componente elegido. Las fotos se identifican como evidencia del componente, sin asignación por zona. Si se repite una familia, el selector usa IDs distintos para consultar su evidencia.
- Ventana adaptable con cierre visible, Escape y retorno de foco. Carga diferida de la dependencia 3D, render bajo demanda y encuadre según proporción del panel. No hay migración de datos ni llamadas de guardado del visor.

## Implementación

`shared/cylinder-viewer.ts` concentra perfiles, familias, zonas, lectura literal y recorte de perfiles sin mutación. `CylinderViewerButton.tsx` carga la ventana bajo demanda; `CylinderViewer.tsx` mantiene sólo estado visual, y `CylinderScene.tsx` renderiza geometrías, cortes y marcadores. Integración en `DimensionalControl.tsx` y `EvaluationFormView.tsx`.

Dependencias fijadas: Three.js 0.186.1, React Three Fiber 9.8.2, Drei 10.7.9 y tipos Three 0.186.0, compatibles con React 19. Instalación por registro npm, `npm ci --ignore-scripts` y lock actualizado. Auditoría al instalar: cero vulnerabilidades informadas. Sin activos remotos, CAD, HDR ni proveedor IA. El paquete del visor supera 500 kB minificados y Vite avisa por tamaño; se descarga sólo al abrirlo. No se hizo un benchmark de equipos de baja potencia.

## Evidencia

- TDD: tres contratos de negocio fallaron antes de implementar (lecturas, corte y familias). Después pasaron los cinco casos del dominio, incluidos cierre/finitud de cortes sobre las cuatro piezas y estaciones/zonas sin mutación. Suite completa: **81 aprobadas, cero fallos**, PostgreSQL `hpi_test` aislado.
- Compilación TypeScript y ambas entradas frontend mediante Docker. Servicio web local actualizado en `127.0.0.1:5183`; no es un despliegue externo.
- UI real sobre la copia identificada EV-2325 de OT 2321: render WebGL, selección directa del vástago, A2 literal `4.502` sin unidad inventada, B1 `4.720` con ubicación por revisar, recorrido transversal 35/80 %, aislamiento, giro/zoom, montaje, restauración y esquema 2D. Escape devuelve foco al botón; las 26 entradas de valor/unidad de camisa siguen idénticas después de cerrar. También se comprobó el acceso desde Vástago y sus cuatro fotos/observación/recomendación.
- Huellas de las quince tablas comprobadas, incluidos informes, versiones, archivos, maestros, R58 y RAG: idénticas al respaldo previo `.local/backups/hpi-20261021-203203.dump`. Sin guardar ni finalizar informes durante esta comprobación.
- Escritorio de 1280 × 900 y viewport móvil de 391 × 844: cuatro piezas encuadradas, cierre visible y cotas legibles. En móvil, ancho global 391 px y ventana 356 px sin desbordamiento interno horizontal. Se retiró el viewport temporal al terminar. Sin errores de consola observados en la versión final.
- Capturas y resultados privados en `.local/validation/visor3d-*`: red, verde, compilación, conservación UI/BD, escritorio, corte y esquema original. No se publican datos o fotografías de clientes en Git.

## Límites

Geometría **esquemática sin escala**, sin CAD exacto del equipo ni distancias axiales verificadas. A1–A4 son estaciones ilustrativas. No hay tolerancias/holguras calculadas, diagnóstico, espesor numérico de cromado, carga CAD, anotaciones guardadas ni renders exportados a Word/fotos/RAG. El informe y el Word conservan su motor existente; esta entrega no vuelve a certificar su formato.

Existe manejo de fallo/contexto gráfico perdido con esquema 2D y reintento. La alternativa 2D se comprobó por su botón; no se forzó una pérdida real de GPU. No se validó hardware móvil físico. Las mediciones precisas y anotaciones persistidas requieren otro contrato y datos geométricos trazables.
