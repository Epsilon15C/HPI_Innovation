# Mapa de requisitos y pruebas

| Requisito                        | Implementación                                | Comprobación                                                             |
| -------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------ |
| R01 OT/ítems/proveedores         | shared/domain.ts, web/main.tsx                | domain.test.ts datos inválidos/duplicados; integration.ts flujo completo |
| R02 solicitudes                  | domain.ts; formulario y tarjetas de solicitud | integración de referencias y flujo; envío manual independiente           |
| R03 documentos                   | server/app.ts attachments, web Bandeja        | integración de bytes/hash/tipo/autenticación/espacio                     |
| R04 ofertas y fuente             | domain.ts, app.ts, snapshots                  | pruebas de cero/fuente ajena; versiones y referencia a entrada           |
| R05 semáforo/cobertura           | cell/coverage; matriz                         | parcial, pendiente, vencida, alternativas y moneda original              |
| R06 recordatorios                | db.ts tick, notifications, Seguimiento        | aviso único sin navegador, completar/reprogramar                         |
| R07 transacción/CAS/idempotencia | db.ts execute                                 | escrituras simultáneas, obsoleta, replay y clave alterada                |
| R08 extracción tipada            | adapters.ts, validateExtraction; extractions  | cita inexistente, ítem ajeno, propuesta sin aplicar                      |
| R09 panel HPI                    | web/main.tsx y style.css, logo original       | recorrido real de navegador y móvil; exportación/historial               |
| R10 Docker                       | Dockerfile, compose.yaml                      | build/health/reinicio; sin servicios de informes recreados               |
| R11 usuarios/permisos            | auth.ts; sesiones y panel                     | hash/sal, bloqueo, cambio inicial, lectura, admin, revocación            |
| R12 trazabilidad/BD compartida   | db.ts; BD/rol separados                       | integración desde vacío, snapshots, entradas/resultados, respaldo        |
| R13 GitHub                       | rama codex/cotizaciones-inteligentes          | commit y SHA remoto; sin fusión                                          |

Evidencias privadas de ejecución en `.local/validation`; informe durable y límites en docs/VALIDACION.md al cerrar. Este mapa no implica que una comprobación haya pasado: consultar ese informe y ESTADO.md.
