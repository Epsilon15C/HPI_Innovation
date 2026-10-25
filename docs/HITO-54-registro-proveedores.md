# Hito 54 · Credencial compartida por proveedor

Implementado y validado localmente el 25-10-2026, America/Lima. Rama `codex/flujo-informes-local`; objetivo completo activo.

## Resultado

La API puede resolver **una credencial OpenAI** para Decisions y Responses desde el registro privado `provider-registry.json` esquema2. Los roles de clasificación y redacción conservan sus propios permisos de transferencia y activación: tener una clave o activar sólo un rol no activa el otro. TypeSafe/Jev es opcional para clasificación. La guarda remota existente sigue dentro de esa evaluación; este incremento no añade una guarda remota de generación ni una defensa independiente.

El servidor carga ambos roles una sola vez al arrancar. No hay lecturas separadas durante una solicitud, selección automática del proveedor ni fallback de OpenAI a Jev. Endpoints, políticas, presupuestos, tokenización, perfiles y datos guardados permanecen iguales. La opción local no requiere clave.

Se rechazan referencias inexistentes/cruzadas, proveedor duplicado, roles/campos desconocidos, URLs arbitrarias, modelos no fijados en esquema2 y claves vacías, con espacios, controles o caracteres invisibles. Archivos de más de 16.000 bytes se rechazan y la lectura se limita también durante la operación, sin depender sólo de stat. Error de cualquier rol deshabilita el conjunto externo completo; errores genéricos no incorporan valores recibidos.

## Compatibilidad y operación

Sin registro2, los archivos anteriores v1 válidos conservan sus permisos separados. Claves diferentes para el mismo proveedor se consideran ambiguas. Registro2 más cualquier archivo v1 también es ambiguo, incluso si está corrupto: falla cerrado sin recuperar en silencio una configuración que permita red. Las funciones públicas de carga por ruta explícita siguen aceptando v1 y esquema2; el arranque usa el loader conjunto que comprueba coexistencia.

No se crea ni migra ningún archivo real con claves automáticamente. [Ejemplo deshabilitado](../examples/provider-registry.example.json), [guía de migración reversible](CONFIGURACION-PROVEEDORES.md) y [verificador](../harness/check-provider-configuration.mjs) permiten preparar la configuración local privada. El verificador sólo lee y proyecta estados/modelos fijos, no revela claves ni llama proveedores/modelos/PostgreSQL. Clave presente no significa clave válida ni acceso de cuenta comprobado.

Los permisos v1 se conservan al cargar; la migración recomendada prepara esquema2 apagado y respalda v1 fuera del montaje antes de sustituirlo con la API detenida. No hay panel para escribir claves, recarga en caliente ni cambio de credenciales de trabajadores.

## SDD y TDD

[SDD R160](../specs/031-proveedores-clasificacion-generacion.md#r160--registro-compartido-y-carga-coherente) previo al código. Rojo: esquema2 rechazado por la carga anterior, false frente a true al resolver la credencial; las 330 pruebas previas verdes. Implementación y **336/336 pruebas** finales en PostgreSQL `hpi_test` tmpfs nuevo/retirado. Error inicial de compilación por estrechamiento TypeScript de referencia opcional corregido antes de ejecutar la regresión verde; no se activó esa imagen fallida.

Pruebas de comportamiento: ambos endpoints usan la misma autorización OpenAI con transporte simulado; Jev explícito usa su credencial separada; rol apagado/permiso omitido/entrada rechazada no llama red. Error 429 no ejecuta fallback. Ausencia, claves repetidas/contradictorias, referencias/modelos, campos extra, JSON inválido/límites y caracteres invisibles, compatibilidad1 y mezcla1/2. Snapshot cargado permanece coherente si el archivo cambia después. Disponibilidad HTTP administrativa protegida y status de propuestas no exponen claves ni ejecutan llamadas. Resultados del gateway/errores/resumen tampoco contienen las claves sintéticas.

API compilada y activada localmente con worker; web/vectorizador conservados. Verificador real: origen `absent`, local habilitado, OpenAI/Jev y generación externa apagados. Navegador: login/Administración/Clasificadores muestra Local disponible y ambos remotos Sin configurar; sin advertencias/errores de consola observados. Sesión/pestaña temporal cerradas. No se ejecutó evaluación ni propuesta nueva, no se usó Reserva ni se midió precisión.

## Conservación y límites

**52/52 tablas y nueve/nueve secuencias idénticas** antes/después, incluida la tabla de sesiones tras retirar la de QA. Ningún informe, foto, documento, consulta, vocabulario, clasificación, entrega ni perfil modificado. Auditorías de 20 búsquedas/cinco índices/1.369 miembros, tres conjuntos/86 casos/diez grupos y cinco contextos/dos perfiles/una abstención/doce referencias sin fallos. Sin etiquetas técnicas nuevas.

Evidencia privada `.local/validation/r160-*`. Sin llamadas reales ni claves externas creadas. El acceso real a Decisions/Responses/Jev, la calibración y la calidad de clasificación/guardas/redacción en HPI continúan pendientes de configuración explícita y ejemplos independientes. No atribuir a la probabilidad del proveedor precisión medida ni inmunidad a prompt injection. Próximo frente: contexto/generación útil y evaluación técnica de relevancia/contradicción, manteniendo políticas históricas; continúa también la comparación de proveedores cuando se configure.

Respaldo `.local/backups/delivery-20261025-120601` restaurado con 52 tablas/nueve secuencias idénticas, SHA-256 `4c31525d22b4c4ca593f0b166b1fd79c057d76f0d2cafb4a31da1191692078ca`; BD final igual al respaldo. API/worker `b3b0e4da7b7531db0b7a24d80b5a35fea5719e164a958a4d7a87bb18c5fc48e2`, web `8b6b0b83e9675306a275b953aee024375a0d1772cb52ad5694a5395f369ed709` y vectorizador conservados. Contenedores temporales/dump propio retirados; sin ERROR/FATAL/Unhandled/Traceback observados en 10 minutos de logs. Código sólo local y rama de trabajo, sin fusión/despliegue externo. Secretos/corpus/evidencia/respaldos privados fuera de Git/Docker.
