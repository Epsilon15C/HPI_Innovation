# Referencias visuales para informes de daños interactivos

Investigación del 24-10-2026, America/Lima. Subagente solicitado por Bryan; resultados revisados por el agente principal. Son referencias de interacción, no servicios contratados ni integraciones realizadas. No se subieron datos HPI ni se crearon cuentas.

## Ejemplos para abrir primero

| Referencia | Enlace visual | Qué aporta y qué se verificó |
| --- | --- | --- |
| Nira — Concrete Factory | [Demo pública interactiva](https://demo.nira.app/a/e0UBPCOHQXSGlOtvXLDTpQ/2) | **Probada sin cuenta:** un punto amarillo abrió foto original con recuadro A2: Spalling, descripción, nivel 3 y carrusel, en modo de lectura. Es la referencia más cercana al portal. No se probó exportar ni crear hallazgos en esa demo. |
| Agisoft Cloud — Inspection | [Guía oficial con ejemplos/GIF](https://agisoft.freshdesk.com/support/solutions/articles/31000170564-how-to-conduct-inspection-and-report) | Documenta punto 3D, fotos, anotación de hallazgo y reporte PDF/CSV. No se probó sesión de producto. La selección automática de vistas utiliza cámaras alineadas; no equivale a vincular cualquier fotografía a un esquema. |
| PIX4Dcloud — Virtual Inspector | [Guía oficial con animación](https://support.pix4d.com/hc/en-us/articles/115005856226) | Documenta clic en el modelo para encontrar imágenes originales, ampliarlas y guardar una anotación. No se operó un proyecto; requiere originales y calibración. |
| Flyability Inspector | [Producto y capturas oficiales](https://www.flyability.com/inspector) | Referencia industrial de puntos de interés ligados a fotogramas, hallazgos y reportes, orientada a datos del dron Elios 3. Se revisó documentación, no el producto. |
| Bentley y Collins Engineers | [Caso Robert Street Bridge](https://www.bentley.com/en/blog/americas-bridges-are-being-inspected-with-ai/) | Caso publicado de inspección de daños sobre modelos fotogramétricos de puentes. Evidencia de uso comunicada por proveedor/cliente; no validación independiente de su IA. |
| Open3DInspection | [Repositorio experimental](https://github.com/zawawiAI/Open3DInspection) | README con marcas sobre modelos, comentarios y JSON; React/TypeScript/R3F/Drei y licencia Apache-2.0 indicada en GitHub. No se clonó/ejecutó. La demo Netlify enlazada devolvió 404; usar como referencia de código, no como demo operativa. |

Nira explica sus campos y el acceso de sólo lectura en [Defect callouts](https://help.nira.app/help/articles/17818203176603-defect-callouts); las propiedades pueden aparecer en su PDF de inspección. Esto no obliga a copiar su clasificación de severidad para HPI.

## Aplicación al desarrollo HPI

Tomar el patrón de Nira para el cliente y la separación Hallazgo/Foto de Agisoft: técnico coloca marca en una pieza, la enlaza con una o varias fotos y una observación; cliente consulta la versión entregada. Una foto puede documentar varios hallazgos y un hallazgo admite varias fotos. El recuadro sobre la fotografía puede ser otro incremento, conservando siempre el original.

La marca debe seguir las transformaciones de la pieza. El anclaje sobre un cilindro esquemático indica una zona aproximada; no es detección automática ni una posición metrológica. La forma de entrega, versiones y aislamiento de clientes los debe resolver HPI, aunque un ejemplo visual ya tenga pines.

Capturas privadas de la demo comprobada: `.local/validation/portal-research/nira-modelo-puntos.png` y `nira-hotspot-foto.png`. Se revisaron como evidencia visual y no se incorporan como assets al producto ni a Git. El detalle de verificación del subagente permanece en esa carpeta privada. No se investigaron precios de forma suficiente para recomendar compras.

Arquitectura, fases y criterios TDD: [SDD R98–R104](../specs/019-portal-clientes-informes-interactivos.md). Estado: investigación completa; portal/marcas todavía pendientes de implementación.
