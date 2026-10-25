# Configurar proveedores con una credencial por proveedor

Registro R160, 25-10-2026. La configuración vive en `.local/auth/provider-registry.json`, montada sólo para lectura en `/run/hpi-auth/`. No pegar claves en chat, Git ni comandos del historial. El [ejemplo público](../examples/provider-registry.example.json) contiene un placeholder y mantiene las dos funciones apagadas. El acceso de cuenta no está verificado y el placeholder no es una credencial funcional.

## Configuración base

Revalidación del 25-10-2026: la [guía oficial de Decisions](https://developers.openai.com/api/docs/guides/decisions) confirma disponibilidad general y `POST /v1/decisions` con `gpt-6-luna`. La configuración base puede compartir una clave OpenAI entre Decisions y Responses; el acceso efectivo depende de los permisos de esa clave y del proyecto. Jev permanece opcional, con su propia credencial; su [documentación oficial](https://docs.typesafe.ai/introduction) describe decisiones tipadas y probabilidades. La comparación de calidad no está realizada.

Comprobación de sólo lectura en la API Docker activa, 25-10-2026 15:55 America/Lima: el verificador terminó con código 0, origen `absent`, modo local disponible y clasificación OpenAI/TypeSafe y redacción externa sin configurar/deshabilitadas. No se enviaron entradas de inferencia, crearon claves ni modificaron datos. Esta comprobación verifica configuración y disponibilidad local; no es una prueba nueva de los adaptadores ni del acceso a las cuentas.

1. Crear el archivo privado desde el ejemplo y sustituir la clave sólo en el editor local. No cambiar `worker.json` ni las credenciales de acceso de trabajadores.
2. Los dos roles apuntan a `openai_primary`. Clasificación usa Decisions; generación usa Responses. Cada rol requiere sus dos permisos `externalTextAllowed: true` y `enabled: true` para poder usar la red. Con sólo una clave, o con cualquiera de esos permisos apagado, no se habilita la función. Roles omitidos quedan apagados.
3. Comprobar la configuración sin ejecutar modelos ni tocar PostgreSQL:

```powershell
Get-Content harness/check-provider-configuration.mjs -Raw | docker compose run --rm --no-deps -T api node --input-type=module -
```

La salida sólo muestra origen del formato, roles, permiso de transferencia, clave presente/ausente, modelo fijado y disponibilidad local de configuración. **No comprueba la clave contra el proveedor ni demuestra acceso/calidad.** Código 1 indica configuración inválida; las funciones externas permanecen apagadas y la opción local sigue disponible. El verificador no escribe archivos, genera propuestas ni guarda consultas.

4. Cargar una configuración revisada requiere recrear la API con la imagen validada. La carga ocurre una sola vez al arrancar; editar el archivo mientras la API corre no altera un rol de una solicitud en curso. No se implementó recarga en caliente ni panel para escribir claves. Configurar y arrancar no ejecuta por sí solo una llamada al proveedor; la solicitud explícita que seleccione ese proveedor es la que puede enviar texto.

## Jev opcional

Se puede añadir una credencial `jev_optional` con `provider: typesafe` y su propia `apiKey`, y una entrada `typesafe` en `roles.classification.providers` que use `credentialRef: jev_optional`, modelo de versión fija (por ejemplo `jev-1.14.0`) y `enabled: false` hasta decidir habilitarlo. No añadir TypeSafe a generación: no existe ese adaptador. Se permite una credencial por proveedor, sin claves contradictorias ni fallback silencioso de OpenAI a Jev.

Desde R168, la redacción OpenAI realiza una comprobación con Decisions antes de Responses y otra después de validar su respuesta. Usa la misma credencial y los permisos del rol generation; no exige activar classification ni configurar Jev. Esa clave necesita acceso a ambos endpoints: la comprobación local de configuración no lo prueba. Como máximo son tres llamadas secuenciales; una negativa o un error detiene el flujo, sin fallback ni reintento automático. El consumo se conserva por etapa y como total. La selección literal sigue sin red.

Las guardas remotas de clasificación y redacción no garantizan detectar todas las instrucciones maliciosas. La guarda del mismo proveedor no es una defensa independiente. Se conservan controles locales, citas/salida estrictas y revisión humana. Probabilidad máxima 0,1 es política provisional sin calibración real. Ver [SDD de guardas](../specs/033-guardas-de-redaccion.md). Las claves siguen sin configurarse y no se probaron APIs reales en este incremento.

## Compatibilidad y migración reversible desde v1

Sin registro2, los archivos `decision-providers.json` y `generation-providers.json` válidos siguen funcionando con sus permisos separados. Si contienen claves diferentes para un mismo proveedor, se rechaza el conjunto; no se elige una en silencio. Los archivos existentes no se reescriben automáticamente.

Para migrar, conservar una copia privada recuperable de ambos archivos v1 fuera del montaje `.local/auth` y comprobar sus hashes. Preparar el registro2 con una sola referencia por proveedor y permisos apagados. Con la API detenida durante el reemplazo, mover los v1 a ese respaldo privado y colocar el nuevo registro en `.local/auth`; ejecutar el verificador antes de arrancar con la configuración revisada. No dejar los dos formatos en el montaje: **registro presente más cualquier archivo v1 deshabilita todas las funciones externas**, incluso si el registro está corrupto. Los respaldos con claves siguen excluidos de Git y Docker.

Para volver, detener la API, conservar fuera del montaje el registro2 y restaurar los archivos v1 respaldados; comprobarlos antes de reiniciar. La reversión conserva los permisos anteriores de esos archivos; revisar si permitían transferencia. No borrar informes, bases, fotos o configuraciones de acceso para cambiar proveedores.

## Restricciones

Se rechazan campos extra, modelos no fijados en esquema2, URLs de proveedor arbitrarias, referencias inexistentes/cruzadas, dos claves del mismo proveedor, claves vacías/con espacios o controles y archivos mayores de 16.000 bytes. Se evita exponer claves y valores de error en estados, respuestas y logs. Un error de cualquier rol invalida el conjunto externo completo. La configuración local no valida credenciales ni reemplaza una evaluación técnica independiente en español.
