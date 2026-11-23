# Infraestructura del piloto HPI

Contrato: [SDD039](../../specs/039-ec2-horario-peru.md). Sólo cuenta personal237153683941, regiónus-east-1. La aplicación no se publica con esta plantilla: ninguna regla de entrada pública ni datos privados incluidos.

`pilot_stack.py` genera JSON sin acceder a credenciales. Ejemplo, tras consultar la AMI oficial y la red vigente:

```powershell
python infra/aws/pilot_stack.py --account 237153683941 --vpc VPC_CONFIRMADA --subnet SUBNET_CONFIRMADA --ami AMI_AL2023_X86_64_CONFIRMADA | Set-Content .local/deploy/aws/stack.json -Encoding utf8
python infra/aws/test_pilot_stack.py
& 'E:\AWS CLI\aws.exe' sts get-caller-identity --profile ontime-pdf --region us-east-1
& 'E:\AWS CLI\aws.exe' cloudformation validate-template --profile ontime-pdf --region us-east-1 --template-body file://.local/deploy/aws/stack.json
```

Verificar que STS responde237153683941 antes de cualquier mutación. No ejecutar el ejemplo con identificadores ficticios. Para cambios posteriores, generar/revisar un change set UPDATE del stack existente `hpi-informes-pilot`; no crear otro stack. Revisar reemplazos antes de ejecutar. No cambiar nombres/grupo de horarios a ciegas.

El horario está en `pilot_stack.py`: parada22:00, arranque06:00, America/Lima, todos los días. Dos roles distintos sólo pueden detener/arrancar la nueva instancia. La cola SQS cifrada recibe fallos tras dos reintentos, con máximo cinco minutos de antigüedad; revisar esa cola y métricas de Scheduler si falla una ejecución. Crear la cola no activa avisos por correo.

Administración mediante Systems Manager, sin claveSSH ni puerto22. Docker arranca mediante systemd; el despliegue posterior deberá configurar Compose, salud/reinicio y apagado ordenado de PostgreSQL. La protección de eliminación del stack está activada en AWS. El disco raíz tiene DeleteOnTermination=false: al retirar el piloto, inventariar, respaldar y retirar ese volumen de forma explícita; seguirá cobrando si se conserva.

Reversión del horario: actualizar primero ambos horarios a DISABLED en un change set revisado. No borrar volúmenes ni detener el portafolio. No eliminar infraestructura sólo para resolver un fallo de aplicación. Para retirar la EC2: conservar dump/fotos/hash fuera del servidor, revisar recursos del stack, quitar protección de eliminación únicamente en una retirada autorizada y revisar los discos retenidos después.

Evidencia privada y JSON generados en `.local/deploy/aws/hpi-pilot-20261027/`, fuera de Git. Nunca copiar `.env`, credenciales AWS o informes reales dentro de la plantilla ni de una imagen Docker.

Comprobación efectiva tras CREATE_COMPLETE (requiere red/lectura AWS):

```powershell
python infra/aws/audit_pilot.py --aws-binary 'E:\AWS CLI\aws.exe' | Set-Content .local/deploy/aws/hpi-pilot-20261027/audit.json -Encoding utf8
```

El auditor falla si la cuenta, el tamaño, el disco, IMDSv2, las reglas públicas, SSM, los horarios o los roles no coinciden. No modifica recursos. Un resultado correcto no prueba todavía las ejecuciones futuras de las22:00/06:00 ni la aplicación.


## Publicación HTTPS · 27-10-2026

El pedido posterior autoriza publicar únicamente hpimanufacturing.bmachuca-dev.com. Bryan creó el registro A hacia 3.212.40.119 en Cloudflare. SDD041 define el corte y los datos; el portafolio queda fuera del cambio.

public_https.enable_https aplica sólo el ingreso TCP80/443 a la plantilla existente. Revisar el change set y conservar la política del stack que impide reemplazar/eliminar Instance, PublicIp y SecurityGroup. No generar una infraestructura nueva para abrir el dominio. El cambio aplicado terminó UPDATE_COMPLETE sin reemplazar la EC2.

setup_public_edge.py genera un paquete de código sin datos ni claves. Caddy está fijado por digest, sirve HTTPS con almacenamiento persistente y comparte la red Docker de la app; hpi-edge.service lo recupera después de Docker/HPI. Sólo Caddy publica puertos. El certificado válido y la redirección HTTP se comprueban desde fuera; un 503 de mantenimiento no equivale a una migración terminada. Para pasar a servicio: validar datos/auth/PUBLIC_BASE_URL primero, copiar Caddyfile.active a Caddyfile en /etc/hpi/edge y recargar Caddy. El montaje es de directorio para permitir sustitución atómica. Conservar Caddyfile.maintenance para un cierre reversible.

El auditor mantiene su modo cerrado por defecto. Para el estado publicado usar:

```powershell
python infra/aws/audit_pilot.py --aws-binary 'E:\AWS CLI\aws.exe' --public-https
```

Falla ante puertos adicionales, reglas IPv6 no previstas, cambios de disco/instancia o del horario. La importación usa dump, huellas y archivos privados separados; no introducirlos en releases, imágenes ni Actions. La transferencia intermedia a S3 privado está pendiente de autorización explícita tras el bloqueo de la revisión automática. No ejecutar esa transferencia ni ampliar permisos hasta recibirla.

Actualización27-10-2026 21:18America/Lima: el bloqueo inicial descrito arriba quedó resuelto por autorización directa de Bryan. Migración de cuatro artefactos de datos y manifiesto a S3 privado; ninguna autenticación trasladada. Instancia descargó/verificó/restauró antes del corte, permiso temporal de cinco objetos retirado. HTTPS público ya activo con main3556031 y datos reales. Ver HITO-69-publicacion-montaje-repetible.md. La subida de un respaldo adicional posterior a S3 no fue autorizada por revisión automática y no se reintentó; respaldo actualizado queda sólo en EC2, artefactos de migración siguen en S3 privado. No publicar R178 por ese permiso: cambio3D continúa local.

## CI del flujo de informes sin RAG

Cada PR compila y ejecuta una vez los contratos de aplicación e infraestructura contra PostgreSQL desechable. Un push nuevo cancela la comprobación anterior de ese PR. El build web comprueba la carga diferida sobre los paquetes que se sirven en producción.

En main, el mismo runner conserva los identificadores de las tres imágenes verificadas y publica esas imágenes por digest. Se comprueba la punta de main antes de compilar y otra vez antes de publicar. Una revisión reemplazada queda registrada y no se publica. La operación automática despliega el manifiesto de esa ejecución. El horario diario de las 06:15 Perú sigue usando la última release publicada y aprobada.

Producción ejecuta una release a la vez. El job identifica qué fase falló. SSM tiene plazo para entregar el comando y un límite de espera total acorde con el documento que ejecuta la EC2. Las lecturas transitorias se reintentan sobre el mismo identificador. Si el estado es incierto al agotarse el plazo, el diagnóstico conserva el identificador SSM para comprobarlo antes de reintentar. Un despliegue diferido por horario se registra en el resumen.

El esquema conserva las revisiones, archivos inmutables y bajas lógicas de releases anteriores. Una edición de contenido incrementa la revisión y rechaza escrituras obsoletas con 409. Gestión documental puede usar un PDF archivado antes de finalizar si se registró como oficial y el contenido del informe coincide. Un cambio técnico requiere cargar el PDF correspondiente antes de compartir. Cada entrega conserva su PDF original.
