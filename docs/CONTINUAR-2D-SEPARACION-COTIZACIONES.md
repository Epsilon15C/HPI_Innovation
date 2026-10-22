# Resumen para continuar

Actualización posterior: Bryan retomó este resumen. R80/R81/R82 fueron implementados y comprobados localmente; ver [hito 12](HITO-12-cotas-2d-cuerpo-intermedio.md) y ESTADO.md para el cierre vigente. El contenido siguiente conserva el punto de pausa anterior y no indica trabajo pendiente actual.

22-10-2026 15:15, America/Lima (UTC-05:00). Último pedido de Bryan: dejar el trabajo en plan y resumen para continuar después. Se detiene la implementación en este punto.

## Repositorio y punto de partida

Carpeta: `E:\hpi manufacturing\proyectos\03-equipos-repuestos\HPI_Innovation_local`. Rama verificada: `codex/flujo-informes-local`; único worktree principal. HEAD local: `ba92c53381846874a019a43183bad3f4d17f8029`, hito anterior de paginación y separación de la BD de pruebas. Este avance parcial queda sin commit/push; no se crea otro hito ni se fusiona main.

App local de referencia: http://127.0.0.1:5183/. No se reconstruyó web con estos cambios 2D. No tomar la pantalla servida como evidencia de esta implementación parcial. PR conocido: #2, https://github.com/Epsilon15C/HPI_Innovation/pull/2; comprobar su estado remoto antes de publicar, no se verificó de nuevo al guardar este resumen.

## Pedido pendiente

**R80:** mejorar 2D conservando el esquema original, mostrar nombres como A1 — Ø interior, reunir A1/A2/A3/A4 en una fila y permitir selección/zoom/ampliación. Mismos nombres en editor y visor compacto; valores y unidades independientes. [SDD](../specs/012-control-dimensional-2d.md).

**R81:** retirar Cotizaciones de esta app y su correlativo automático en el formulario del informe. Irá en otra plataforma. Conservar los registros comerciales existentes, OT, clientes, equipos y el contenido técnico de los informes. No construir ni migrar la otra plataforma ahora. [SDD](../specs/013-separacion-cotizaciones.md).

## Trabajo local existente y evidencia

- `shared/dimension-reference.ts`: diccionario de nombres/símbolos, grupos y posiciones de rótulos del esquema. Asociación visual B1 → B para camisa; no fusiona las claves almacenadas B/B1.
- `backend/tests/dimension-reference.test.ts`: tres pruebas de dominio. Rojo comprobado: 0 aprobadas/3 fallos; verde del diccionario: 3 aprobadas/0 fallos. Evidencia privada en `.local/validation/dimension2d-{red-contract,green-domain}.txt`. Esto no acredita compilación ni interfaz.
- `frontend/src/components/DimensionDiagram.tsx` y `dimension-diagram.css`: primera versión de imagen proporcional, selección de rótulos, zoom y ampliación en ventana. Coordenadas de rótulos y comportamiento visual pendientes de cotejo en navegador.
- `frontend/src/components/DimensionalControl.tsx`: editor reescrito para usar grupos y nuevo diagrama. Faltan estilos para las clases nuevas en `dimensional-control.css`; no asumir que la distribución A1–A4 ya se ve bien.
- `frontend/src/components/CylinderViewer.tsx` conserva la implementación anterior; integración con el nuevo diccionario/diagrama pendiente.
- R81 sólo se documentó. No se retiraron aún navegación, pantallas ni asignación del correlativo.

Se cotejaron la página 5 de OT 2321 y sus cuatro recortes originales privados. Las imágenes fuente no se redibujaron. La tabla de camisa usa B1 y el dibujo B; el original rotula A1–A4 del vástago como Ø interior. Conservar estas diferencias documentales y no inferir correcciones mecánicas, unidades o tolerancias. La geometría 3D sigue ilustrativa.

## Secuencia al retomar

1. Leer ESTADO.md y PLAN.md, comprobar rama/diff y conservar otros cambios. Revisar el código parcial antes de ampliarlo.
2. Completar R80: estilos compactos con cuatro lecturas por fila, nombres comunes en visor, proporciones originales y selección de rótulos cotejada con cada recorte. Mantener ampliación dentro de la app y controles esenciales.
3. Implementar R81 según su contrato: revisar Sidebar/App/formulario y llamadas de correlativo. Conservar datos/snapshots; no eliminar el listado técnico de repuestos del informe.
4. Compilar API/web y ejecutar el harness de pruebas en `test-db` efímero con `hpi_test`, separado de la BD de trabajo. Revisar contratos negativos antes de cambiar lógica de negocio. No reutilizar el servicio `db` para la suite.
5. Probar en navegador escritorio/móvil las cuatro piezas, A1–A4 en fila, valores/unidades, zoom, foco/Escape y ausencia de accesos comerciales. Usar copia QA EV-2325, restaurar cambios temporales y no guardar/finalizar el informe original EV-2324. Comprobar conservación de datos y no atribuir escrituras de otros chats a las pruebas.
6. Actualizar evidencia/ESTADO y sólo entonces preparar un nuevo hito en la misma rama/PR. No informar como terminados los cambios actuales antes de esa validación.

Este cierre sólo añade planificación y resumen. No ejecuta migraciones, despliegue, suite integral ni cambios de datos. Corpus, recortes, capturas, respaldos y `.local/` permanecen privados y fuera de Git.
