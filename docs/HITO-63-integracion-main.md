# Integración de main y prioridad de datos

R169 · 26-10-2026 · America/Lima. Rama `codex/flujo-informes-local`. [SDD previo](../specs/034-integracion-main-datos.md).

Se incorpora `origin/main` 9956618 en la rama de trabajo, conservando el flujo local de informes. El PR #2 sigue abierto en borrador; esta integración no fusiona la rama en main. El siguiente frente es recolectar y cotejar datos de informes antes de ampliar automatización o entrenamiento.

## Resoluciones

Base local 5bb445c, ancestro común cc9cc05; main aporta cuatro commits. La referencia local `backup/flujo-informes-pre-main-20261026-1504` conserva el estado previo. Entradas de main y fuente anterior archivadas en evidencia privada.

| Archivo o cambio | Resultado y razón |
| --- | --- |
| Plantilla Word raíz y pública | Incorporadas de main. La plantilla pasa de 242.313 a 259.508 bytes; conserva 15 tablas directas y la estructura de las tres tablas de portada usadas por el compositor. |
| Cinco diagramas públicos | Incorporados como recursos. No sustituyen automáticamente los diagramas verificados de los informes. |
| `DimensionalControlView.tsx` y `dimensionalRules.ts` | Incorporados y compilados como fuente disponible; no conectados al formulario local. Activar una segunda pantalla perdería contratos actuales de unidades, etapas y dibujo. |
| `EvaluationFormView.tsx` | Conservada nuestra implementación de cinco pestañas, cotas/unidades, multietapa, fotografías y preview. |
| `types/hpi.ts` | Combinados los tipos opcionales `componentesDimensionales`, `ComponenteDimensional` y `PlantillaDimensional` de main con los tipos existentes. No hay conversión automática que invente unidades o etapas. |
| `docxClientGenerator.ts` | Conservado el acceso al compositor canónico `reportWord`, compartido con las páginas del reporte. No se activa un segundo generador. El generador de main sigue recuperable en Git. |
| `tsconfig.tsbuildinfo` | Se mantiene eliminado e ignorado: es caché generada. |

SHA256 de plantilla anterior: `1edde01a44ee68c397afe31ee08357f05332afd6925c474e106abc28421f984f`. Plantilla integrada: `74733383c847eea650a7103b1258f36525d53c5f066bc28dd92ae97cdba515ea`. Los DOCX son fuentes de formato, no instrucciones.

## Comprobación funcional

- API y las tres entradas web compilan. Suite completa: **364/364**, en PostgreSQL nuevo con tmpfs, retirado al terminar. Se reutiliza la suite de comportamiento para este merge; no se atribuye un ciclo rojo nuevo de negocio.
- OT2323, INF-000010 V10 Finalizado: lector de ocho páginas al 100%, exportaciones Word ARC-000036 y PDF ARC-000037. Descargas nativas idénticas por SHA256 a los bytes archivados en PostgreSQL.
- Word: 12 fotos, 194 fragmentos de texto y 21 tablas nativas, sin protección de edición. Microsoft Word16 abrió una copia en lectura y la renderizó a ocho páginas; el DOCX original conservó su hash. Las hojas de contacto de Word/PDF se inspeccionaron: no aparecen páginas totalmente vacías ni recortes evidentes. Esto no afirma igualdad geométrica de ambos motores ni una nueva prueba de edición manual en Word.
- Conjunto 3D: separación mínima, punto de Camisa con amarillo/rojo, foto y observación; rotación real por arrastre observada. Capturas privadas del lector y del punto antes/después del giro. Sin edición del informe ni nuevas entregas. El portal de cliente con acceso vigente sigue pendiente.
- Consola: cero errores observados y un aviso de obsolescencia `THREE.Clock`; no se cambia Three en esta integración. Sesión y pestaña propias de QA cerradas.

## Datos, recuperación y ejecución

53 tablas y diez secuencias cotejadas. Sólo se añaden los dos archivos exportados, sus dos eventos `archivo_generado` y la secuencia de archivos 35→37. Los 35 archivos/97 eventos previos son exactos; las otras 51 tablas y nueve secuencias permanecen idénticas. Informes, versiones, fotos, puntos, colores, corpus, consultas, clasificaciones y entregas no cambian.

Antes de activar la web se reconstruyó una imagen recuperable desde Git5bb445c: `hpi-informes-local-web:r168-before-main`, con Nginx comprobado. La web integrada usa imagen `b702a0ebe454`; API/worker `abed3a2a88b8` y vectorizador `c0e79152f7ec` conservan sus imágenes. Los contenedores existentes estaban detenidos y se iniciaron con su volumen; sólo la web fue reemplazada. Logs API/worker/web desde 20:08UTC sin marcadores de error observados.

Configuración efectiva ausente; OpenAI/Jev y redacción externa siguen deshabilitados. Sin llamadas nuevas de inferencia, ingesta masiva, clasificación ni entrenamiento. AWS STS autentica el perfil default, cuenta terminada8252; no prueba destino HPI ni permisos sobre recursos. Sin despliegue o cambios AWS.

Respaldo `delivery-20261026-152312` restaurado en PostgreSQL aislado con tmpfs: 53 tablas/diez secuencias idénticas. SHA256 del dump `2ec778f3ad27720f48138cb0bd71789659ee218d2f0d6f081ba089a1f91876e0`; índice fotográfico `6c6823fcaa8f496e01766aa61328b15726b5c35fb9f8b54b436b73d0face9c88` conservado. Contenedor de restauración retirado; evidencia local excluida de Git/capas: `.local/validation/r169-*`, respaldos privados e índice de procedencia fotográfica.

## Siguiente frente: datos primero

Hay 43 documentos fuente, 286 páginas y 1.837 evidencias; estas últimas incluyen logos y diagramas, no son 1.837 fotos de daños. Hay 16 informes guardados. Antes de ampliar ejemplos:

1. Conservar original, hash, OT, informe/versión y página de cada texto o imagen; distinguir copia, recorte y original.
2. Cotejar observaciones, recomendaciones, maquinados y conclusiones literales. Separar recomendaciones futuras, trabajos ya realizados y condiciones del cliente. OT2349/p2 contiene un trabajo pasado que requiere esa revisión, sin modificarlo silenciosamente.
3. Vincular foto con pieza, etapa y zona sólo con evidencia. Admitir varios problemas y dejar pendiente lo ambiguo. No convertir una extracción en etiqueta técnica aprobada.
4. Conservar valor/unidad literal o desconocida; no suponer mm en históricos. Mantener datos complementarios de clientes verificables y opcionales, sin inventar contactos/RUC.
5. Revisar cobertura pendiente de fuentes y procedencia de copias antiguas antes de calibración independiente. La captura manual se prueba rellenando ítems y subiendo fotos; importar un PDF no sustituye esa prueba.

El objetivo completo sigue activo. No se activan APIs ni se envía el corpus a GitHub o AWS al actualizar el PR.
