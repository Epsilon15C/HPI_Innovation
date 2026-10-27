# Hito 59 · Referencias compatibles antes de limitar

Implementado y validado localmente el 25-10-2026, America/Lima. Rama `codex/flujo-informes-local`. El objetivo completo continúa activo.

## Resultado

Las búsquedas de sección usan ahora los alias/familias, etapas y criterios de trabajo del vocabulario PostgreSQL **antes de ordenar y limitar los candidatos**. «Pistón / émbolo» ya no pierde textos identificados como PISTON, PISTÓN o PISTÓN N/P por exigir un encabezado idéntico. Los primeros 32 resultados tampoco se consumen con otras piezas o trabajos incompatibles que luego se descartan.

El fallo se comprobó con la consulta archivada de INF-000014: su filtro SQL omitía nueve candidatos que el vocabulario reconoce como la misma familia. El cambio no añade reglas por OT, cliente o texto de una prueba. Usa los mismos matchers versionados de piezas/etapas y, para Trabajos, de acciones de la recomendación actual. No cambia sus alias, umbrales ni etiquetas técnicas. La búsqueda libre conserva su contrato anterior; la corrección se aplica al flujo de contextos de sección.

La selección sigue respetando fuentes válidas/habilitadas, perfil de vectores y exclusión del documento propio. Después conserva comprobaciones de seguridad, variables, duplicados, textos existentes y tamaño. No añade referencias ni aumenta el máximo de 6.000 bytes/tres citas del paquete de generación. No se infiere una zona ni se declara aptitud mecánica por reconocer la familia.

## Índice y explicación

El índice nuevo es `frozen-search-index-v2`. Conserva un criterio `context-candidates-v1`: componente, exclusiones, snapshot de piezas y, cuando corresponde, snapshot de acciones/recomendación. No incorpora cabeceras de cliente, fotos, claves ni listas completas del informe. El servidor prepara este criterio; el cuerpo público no puede imponerlo.

La captura registra cuántos candidatos se leyeron, cuántos se rechazaron por pieza/etapa, por trabajo y cuántos quedaron compatibles. El índice y el contexto conservan el mismo resumen. El recibo vincula la huella del criterio; al repetir se verifica también su correspondencia con el contexto y que cada miembro lo cumpla. Un criterio válido pero de otro contexto, un miembro incompatible o un resumen alterado falla explícitamente.

La sección plegada **Datos de la consulta** muestra la selección previa separada de los descartes del lote ordenado. Por ejemplo: 313 de 474 compatibles y 161 descartes por pieza/etapa. Un cero en los descartes posteriores ya no oculta esa primera selección. Las consultas/índices v1 mantienen su política y sus bytes; no se recalculan con la configuración actual.

El recorrido amplio mantiene un límite de 2.000 candidatos y 16 MiB. Si lo supera, falla antes de filtrar; no captura una porción y la presenta como completa. Esta protección puede exigir delimitar más un corpus futuro grande. No se ha medido capacidad a esa escala ni se promete una mejora de latencia.

## SDD y TDD

[SDD R165](../specs/030-madurez-asistencia-segura.md#r165--elegibilidad-por-vocabulario-antes-del-límite) previo al código. Rojo real: cero referencias válidas frente a tres esperadas, con variantes de encabezado y más de 32 candidatos incompatibles mejor puntuados. Suite roja: 346 aprobadas/dos fallos, incluido el contenedor del subtest.

Resultado final: **351/351 pruebas** en PostgreSQL `hpi_test` tmpfs nuevo y retirado; API y tres entradas web compiladas. Cubren alias configurables sin nombres industriales fijados en el matcher, etapas, acciones, referencias desplazadas por el límite, datos/campos ajenos, criterios/resúmenes/miembros alterados y replay sin modelos. Conservan las pruebas de citas, aplicación/Deshacer, revisión/CAS, generación, fuentes obsoletas, consultas largas y repetición histórica.

Las pasadas intermedias detectaron contadores cuyo punto de medición cambió y una copia de candidato de un fixture que necesitaba actualizar el resumen del índice. Las pruebas se adaptaron a verificar ambas etapas y conservar las mismas referencias. Se corrigió también una expectativa del caso nuevo sobre búsqueda libre: su contrato admite componentes vacíos, por lo que no debía esperar cero resultados. Ninguna imagen intermedia fallida se activó.

## Casos reales y prueba en la app

Comparación SELECT-only de cinco casos con **el mismo texto, vectores archivados, corpus y vocabularios actuales para ambos recorridos**. Mantiene el ranking y cambia sólo elegibilidad. No es una evaluación ciega: estos casos ya se habían inspeccionado. Los perfiles históricos se reproducen aparte sin reescribirlos.

| OT / pieza / sección | Candidatos del filtro anterior | Compatibles antes del ranking | Cambio observado |
|---|---:|---:|---|
| 2321 · Pistón / émbolo · Recomendaciones | 414 | 313 | Recupera nueve candidatos omitidos; primera referencia con metadato PISTON |
| 2328 · Tapa principal · Trabajos | 249 | 33 | Mismas tres referencias finales |
| 2349 · Pistón · Trabajos | 245 | 15 | Mismas tres referencias finales |
| 2323 · Pistón · Trabajos | 249 | 16 | Mismas tres referencias finales |
| 2325 · Cilindro / camisa · Trabajos | 249 | 21 | Mismas tres referencias finales; sólo comparación, sin consulta nueva |

Se guardaron cuatro consultas reales nuevas en PostgreSQL: OT 2321/2328/2349/2323. Sus referencias coinciden con el contrafactual. Ningún informe se editó y no se aplicaron propuestas ni valoraciones técnicas. Cinco exportaciones históricas volvieron a descargarse idénticas por bytes, incluida la consulta R164 de 414 candidatos.

Navegador: nueva consulta de Pistón/Recomendaciones, primera referencia identificada como PISTON, documento propio excluido, verificación de 313 candidatos/tres referencias, descarga nativa y detalle de contadores. Tras recargar, reabrir desde Consultas recientes conserva referencias/criterio/resumen. Descarga idéntica al servidor, SHA-256 `985d675019c86253d5f32d56dcea5c84ca3aef533c3f470fa89c113079d5d8df`. Consola observada sin advertencias/errores; sesiones/pestaña QA cerradas y viewport restablecido.

En 391×844, ancho documental 376 px y resultado 316 px sin desbordamiento medido por DOM. No es teléfono real ni QA visual por captura: `Page.captureScreenshot` volvió a agotar tiempo mientras los controles respondían. Se conserva la limitación de R164, sin atribuirle una causa.

La referencia «Pulido de diámetro exterior» se cotejó visualmente con el PDF original OT 2200, página 5: aparece bajo **PISTON → RECOMENDACIONES**. PDF verificado por SHA-256 `910e212cc866ccec7aceee0613b4bc705259d6c7031f3e6cfb689e6ffc030c2d`. Poppler avisó falta de fuente de pantalla Symbol; el encabezado/texto pertinente se ve legible. Este cotejo verifica procedencia literal y pieza del antecedente, no su pertinencia mecánica para la nueva evaluación.

El paquete de este caso pasa de 3.067 a 3.064 bytes y conserva 30 tokens de consulta E5. Los otros cuatro pares conservan 3.297/3.059/3.011/3.278 bytes, respectivamente según el caso. No hay ahorro de tokens de LLM ni coste medido: no se llamó un proveedor externo. El criterio completo permanece fuera del paquete destinado a generar texto.

## Conservación y continuación

50 de 52 tablas y nueve de nueve secuencias exactas; sólo se añaden cuatro contextos y cuatro índices. Las 87 filas de contextos y nueve índices previos conservan conteos/huellas exactos. Informes/versiones, fotos, documentos, fuentes/vectores, vocabularios, clasificaciones, propuestas, conjuntos de evaluación y entregas permanecen exactos. No se generaron Word/PDF nuevos.

Auditorías sin fallos: 31 consultas/13 índices/3.514 miembros; intención diez contextos/dos perfiles/una abstención/26 referencias; propuestas 12/tres subconjuntos/32 párrafos; conjuntos tres/86 casos/diez grupos; cobertura documental cinco fuentes/161 fragmentos/118 con pieza/43 generales o sin identificar. Evidencia privada `.local/validation/r165-*`, excluida de Git y capas Docker.

Respaldo `.local/backups/delivery-20261025-153013` restaurado en `restore-db/hpi_restore_check` tmpfs: 52 tablas/nueve secuencias exactas, SHA-256 `10e88d2dc670020a5fd399aa24e2b674c9b13c6669da8bdbbc5469de2a66882f`. Índice fotográfico R164 incluido y exacto; base final idéntica al respaldo restaurado. Contenedor de restauración, 16 archivos temporales propios de API y dump temporal de DB retirados. API/worker `1b9b75f98664` y web `79c263e262b7` activos localmente; vectorizador conservado. Sin marcadores ERROR/FATAL/Unhandled/Traceback en los logs consultados desde la activación. PR #2 confirmado OPEN en borrador sobre la rama correcta antes del checkpoint; sin fusión ni despliegue remoto.

Siguen pendientes los casos de zona/objeto, referencias genéricas y contradicciones entre recomendación y antecedente. Por ejemplo, compartir la acción «pulido» no demuestra que el asiento de un oring en tomas corresponda al área evaluada de un pistón. No se certifican esas referencias ni se ajusta el vocabulario para hacer pasar la prueba. La revisión/calibración independiente, 38 fuentes por cotejar, ocho informes sin origen, acceso real Jev/OpenAI, guardas de generación, operación y análisis/3D mantienen el objetivo completo activo.
