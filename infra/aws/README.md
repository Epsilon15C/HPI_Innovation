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
