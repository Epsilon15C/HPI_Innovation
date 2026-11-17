# Vistas de inspección: foto, corte y contexto

Implementado localmente en R198. SDD: `specs/060-vistas-inmersivas-compartidas.md`.

- **Seguir foto** encuadra la zona aproximada de la foto elegida. **Guardar enfoque** conserva la cámara actual para esa foto. Se usa el enfoque guardado cuando existe.
- **Corte interior** inicia acostado, en horizontal. Permite corte longitudinal/transversal y profundidad entre 5 y 95 %. La orientación vertical sigue disponible. Es una sección gráfica; no es una simulación física ni un plano de fabricación.
- **Enfocar pieza** conserva las otras piezas visibles como contexto translúcido. La selección turquesa no cambia el semáforo técnico.
- En **Vistas**, poner un nombre, guardar y copiar el enlace. Se conservan cámara, foto, pieza, visibilidad, separación, corte, contexto, posiciones visuales y estado manual del recorrido. Una URL de vista no concede acceso: el cliente necesita su acceso vigente a la entrega o a su panel. Un trabajador sin entrega recibe un enlace interno.
- La vuelta de 2D a 3D conserva la selección actual. No se agregan puntos/carteles encima del modelo cliente.

## Persistencia y límites

Tabla PostgreSQL `local_hpi.inspection_views`, migración `backend/sql/300_inspection_views.sql`. Datos separados del snapshot del informe; máximo 100 vistas por informe/revisión. Validación de todos los IDs, perfil geométrico, números y cámara. Idempotencia por requestKey y revisión esperada. Vistas de otra revisión no se abren desde el borrador actual; una entrega mantiene su revisión autorizada. La revocación de entrega/panel también bloquea sus vistas.

El enfoque por zona es una referencia aproximada y editable; no reconstruye la cámara de la fotografía. El plano corta las superficies sin generar tapas sólidas nuevas. No representa volumen medido, interferencias o la causa de una avería.

## Verificación local

Copia real OT 2323 con 4 zonas manuales de QA, sin añadir evaluaciones.33 pruebas de regresión,23 comprobaciones API/PostgreSQL real aislado; 5 raíces de tipos nuevas/UI sin diagnósticos. Bundle real de 173 módulos. Una comprobación combinada de tipos de 6 raíces agotó el heap de 192 MiB; no se acredita el chequeo completo del proyecto. No se aumentó memoria para repetirlo.

Navegador: escritorio de 1280 px y celular emulado de 391 × 844. Guardado y reapertura de vástago horizontal y tapa vertical con sus fotos; copia de enlace; profundidad de 5, 50 y 95 %, selección de ambos ejes, contexto, 2D/vuelta a 3D, recorrido/pausa/manual. Sin desborde, botones de 44 px y un Canvas, sinERROR observado. AdvertenciaThree.Clock deprecado conocida. No se probó un teléfono físico ni login de cliente en nube en este lote.

Entrega: http://127.0.0.1:5188/scene-qa.html. Esta página es un harness local con una identidad de informe fija de QA; no sustituye la autenticación del portal real. Sólo escucha en loopback. El backend de producto integra las rutas autorizadas existentes de trabajador, entrega y panel.

La prueba utiliza Docker Compose propio `hpi-r198-views`, PostgreSQL de 128 MiB/0.5 CPU y API de 192 MiB/0.5 CPU; base hpi_test en tmpfs. Al retirar el contenedor de prueba se pierden únicamente estas vistas de QA. La migración de producto usa el almacenamiento PostgreSQL configurado por la aplicación. No se modificó la base de trabajo ni se desplegó a la nube.

Evidencia privada: `.local/exportaciones/2026-11-02/vistas-inmersivas/`. No publicar report-qa.json,report.json,private.env ni fotos originales.

## Repetir con otros informes

La [guía operativa y preparador R199](REPETIR-INSPECCION-EN-NUEVOS-INFORMES.md) detalla el proceso, familias disponibles, grupos de fotos y comprobaciones por informe.
