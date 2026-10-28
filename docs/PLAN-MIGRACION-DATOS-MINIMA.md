# Migración mínima de datos HPI · plan y resultado

27-10-2026 · America/Lima. Este documento separa los datos del material de autenticación. No autoriza ejecutar ninguna transferencia ni cambio de permisos; el pase R178 es exclusivamente local. R177 conserva el bloqueo de la revisión automática.

## Datos necesarios

- Dump de PostgreSQL con versiones, informes, entregas, clasificaciones y maestros. Excluir datos de access_sessions y client_portal_sessions.
- Archivos de .local/data: originales, fotos, plantillas, pool y corpus referenciado. Validar inventario de rutas/tamaños/hashes antes y después.
- source-fingerprints.json y file-inventory.json. El manifiesto privado data-only-manifest.json enumera sólo hpi-real.dump, data.tar.gz y esas dos verificaciones.
- No trasladar .env, carpetas .local/auth, worker.json, credenciales AWS, sesiones, tokens de navegador ni acceso-local.txt. El import-manifest.json anterior también enumera worker.json y NO debe usarse como lista de transferencia. El archivo de autenticación preparado se conserva privado, sin leer ni enviar sus valores.

## Destinos y permisos, si Bryan los autoriza

Destino intermedio propuesto: bucket privado s3://hpi-informes-releases-237153683941-us-east-1/, prefijo exclusivo backups/migrations/ con identificador nuevo, cifrado y bloqueo público. La aprobación específica de ese paso continúa pendiente; no reutilizar releases/ para datos privados.

Operador local: acceso de escritura únicamente a los objetos enumerados. Instancia HPI i-0fa2da4f23fb64c84: lectura temporal s3:GetObject de esos objetos exactos mediante rol hpi-informes-pilot-InstanceRole-6slXD4hM1EEO, sin ListBucket global, escritura adicional ni cambios de GitHub. Retirar sólo la política temporal al finalizar. Mantener el respaldo conforme a la retención y registrar fecha; no efectuar borrados definitivos por este plan.

Destino final: base nueva de PostgreSQL y directorio temporal privado en la EC2. Verificar destino sin negocio nuevo, restaurar/cotejar antes del corte, conservar respaldo anterior. No sobrescribir snapshots ni emitir borradores. Separar las tres copias EV-QA del acceso cliente mediante revocación documentada de sus entregas de prueba sólo en destino.

## Autenticación, tarea separada

Conservar la autenticación ya instalada en la EC2. Una migración de informes no necesita copiar la clave ni el hash de acceso del trabajador local. Si después se requiere cambiar el usuario o contraseña de nube, tratarlo como una configuración explícita separada; no adjuntarlo a datos, manifiestos, logs o paquetes. Verificar PUBLIC_BASE_URL y acceso autorizado antes de retirar mantenimiento. Probar cliente mediante enlace autorizado, sin enviar mensajes a clientes por este plan.


## Resultado tras respuesta directa de Bryan

Autorización recibida27-10-2026: Sí, autorizar S3 privado para la migración. Se ejecutó únicamente el manifiesto de datos: cuatro artefactos y su manifiesto. Descarga/restauración/huellas/archivos exactos en EC2, corte reversible y publicación HTTPS verificados. Permiso temporal GetObject de cinco objetos exactos retirado. La autenticación de trabajador preexistente en EC2 se mantuvo; ninguna copia local de autenticación se transfirió.

El manifiesto antiguo y la copia de worker.json preparada antes de esta separación quedan apartados en .local/auth/r177-not-for-transfer; no se leyó su contenido. El preparador privado ya no copia autenticación. El archivo activo .local/auth/worker.json permanece intacto. La lista válida para datos es data-only-manifest.json.

La prueba normal de acceso se ejecutó dentro de la EC2 sin imprimir/exportar valores. El acceso cliente temporal creado para comprobar el panel se revocó y las sesiones se retiraron. No se dejó un enlace nuevo activo ni se enviaron mensajes a clientes.

Revisión automática rechazó un respaldo adicional posterior al corte a S3; no se repitió. Respaldo actualizado sólo dentro de EC2 y artefactos originales de migración ya en S3 privado. No se atribuye una copia externa posterior al corte ni recuperación de pérdida total. El cambio3D de R178 sigue local y no se publicó por la autorización de migración.
