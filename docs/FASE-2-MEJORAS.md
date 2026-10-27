# Fase 2 · Diez mejoras para operar y evaluar

21-10-2026, America/Lima. Recomendaciones de diseño a partir del código y el PLAN del proyecto 03: informes primero; cotizaciones, conversaciones y siguientes acciones después. No son diez funciones ya terminadas ni nuevos compromisos de plazo/precio. El primer incremento autorizado es [R67/R68](../specs/008-fase2-requerimientos.md).

| # | Mejora adicional | Resultado que se podrá comprobar | Etapa |
|---|---|---|---|
| 1 | Requerimiento desde una versión del informe | Repuestos editables aparte, con SOL/OT/EV/V y origen conservado; códigos repetidos siguen separados | Implementado/validado local, hito 07 |
| 2 | Ficha de proveedor con capacidad técnica | Contactos, familias declaradas, procedencia y ofertas por ítem; la revisión de capacidad/documentos queda pendiente | Directorio/ofertas implementados, hito 08 |
| 3 | Comparación de costo completo | Cantidad, moneda, impuesto declarado, flete por pedido y plazo, sin mezclar precios unitarios con totales | Después de ofertas |
| 4 | Revisión de equivalencias original/alternativo | Motivo, evidencia y responsable antes de sustituir un repuesto; similitud de texto no basta | Con ofertas |
| 5 | Bandeja de siguiente acción por proveedor e ítem | Responsable, fecha, pendiente y cobertura parcial; evitar perseguir sólo la OT completa | Con seguimiento |
| 6 | Comparador de cambios entre versiones | Ver qué cantidades, observaciones o condiciones cambiaron y qué revisión recibió cada proveedor | Tras requerimientos |
| 7 | Medición de calidad del RAG | Casos de referencia y feedback aceptar/corregir/rechazar con citas; comparar modelos sin contaminar el conjunto de evaluación | En paralelo local |
| 8 | Detección de datos duplicados o incompletos | Proponer revisión de alias, códigos, unidades y contactos; no fusionar clientes/piezas automáticamente | Tras maestros |
| 9 | Permisos por función y auditoría de acciones | Técnico, compras y aprobador con responsabilidades verificables; registrar quién, cuándo y versión afectada | Antes de multiusuario |
| 10 | Recuperación operativa comprobable | Restauración de base + archivos, comprobación de hashes y procedimiento para recuperar una OT completa | Antes de operación compartida |

Secuencia propuesta: requerimientos/versiones → proveedores/ofertas → comparación/revisión técnica → próximas acciones y borradores de comunicación. RAG/calidad y recuperación pueden probarse en paralelo. Las comunicaciones siguen como borradores locales hasta que Bryan autorice destino y envío. No iniciar compras, ERP automático ni despliegue cloud con esta planificación.

Avance del 22-10-2026: [hito 08](HITO-08-proveedores-ofertas.md) y [R69–R71](../specs/009-proveedores-ofertas.md) construyen directorio, contactos y ofertas versionadas por ítem, con decimales exactos y procedencia. Una referencia pública no acredita stock/capacidad ni constituye oferta. Entrada de textos/fotos preparada en carpeta local; adjuntos gestionados, cálculo/comparación y revisión técnica siguen pendientes.

Las cantidades recibidas se conservan como texto fuente hasta su revisión; los importes calculables deberán usar decimales exactos con moneda explícita, como permite [PostgreSQL numeric](https://www.postgresql.org/docs/17/datatype-numeric.html). Para la fase de adjuntos, separar validación de extensión, firma, tamaño y almacenamiento según [OWASP File Upload](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html). La auditoría deberá recoger eventos útiles sin secretos, siguiendo [OWASP Logging](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html). Estas fuentes apoyan criterios técnicos; la lista y su orden son una propuesta para HPI.
