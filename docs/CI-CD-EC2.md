# GitHub Actions → EC2 HPI

Contrato: [SDD040](../specs/040-github-actions-ec2.md). Cuenta personal 237153683941, us-east-1, EC2 i-0fa2da4f23fb64c84. No utiliza credenciales de KUIDDA ni modifica el portafolio.

## Recorrido

| Entrada | Resultado |
|---|---|
| PR a main | Tests Python de infraestructura, PostgreSQL de prueba en tmpfs, suite backend, auditor y compilación web. Sin permisos AWS. |
| Push o ejecución manual de main | CI; construcción en GitHub; prueba de las imágenes exactas API/DB; publicación ECR por digest; paquete/manifiesto S3; despliegue SSM con salud. |
| Main actualizado fuera de horario | Release guardado como pendiente. No enciende ni retrasa el apagado de la EC2. |
| Programación diaria 06:15 Perú | Reintenta el último release que pasó CI, sin reconstruir imágenes. GitHub puede retrasar la ejecución programada. |

La ventana de despliegue es 06:00–21:40 America/Lima. El margen final evita iniciar una actualización justo antes del apagado de las22:00. La EC2 conserva su horario22:00–06:00 todos los días. Un release pendiente no equivale a desplegado; se muestra en el resumen de Actions.

Workflow: [.github/workflows/hpi-ec2.yml](../.github/workflows/hpi-ec2.yml). workflow_dispatch permite repetir desde main. No usar otra rama para despliegue ni añadir excepciones al sujeto OIDC. Concurrencia serializada; no cancelar un despliegue activo al llegar otro commit.

## Acceso y artefactos

OIDC exacto: repo:Epsilon15C@164443389/HPI_Innovation@1421378208:ref:refs/heads/main. El repositorio tiene sujetos inmutables activados; no usar el ejemplo antiguo sin IDs. Rol hpi-github-main-deploy. Acciones oficiales fijadas por SHA, token GitHub sólo lectura y permiso OIDC únicamente en publicación/despliegue.

Cuatro repositorios ECR privados hpi/db, hpi/api, hpi/web y hpi/vectorizer. Tags inmutables commit-run-attempt, ejecución por digest SHA-256. No se construye en la EC2. El paquete sólo contiene compose.yaml y manifest.json; commit, run/attempt y SHA de paquete se validan tanto en runner como en host.

S3 privado hpi-informes-releases-237153683941-us-east-1, cifrado AES256, bloqueo público completo, versionado y TLS obligatorio. Releases bajo releases/, puntero latest.json y backups bajo backups/. El rol GitHub no puede leer backups. El rol de EC2 sólo descarga releases, lee las imágenes HPI y escribe backups. Retención de backups14días; ECR y archivos retenidos generan cargos adicionales. No se afirma coste cero de Actions, ECR o S3.

GitHub sólo puede ejecutar HpiDeployMain sobre esa EC2. No puede enviar AWS-RunShellScript ni arrancar/parar instancias. El documento acepta únicamente commit, run/attempt y hash con patrones cerrados. El controlador instalado por el administrador permanece en /opt/hpi/bin y se actualiza mediante un cambio revisado de infraestructura.

## Datos, salud y recuperación

Configuración privada en /etc/hpi, generada en la EC2, sin escribir valores en logs ni en GitHub. La credencial inicial del trabajador está sólo en /etc/hpi/worker-credentials.json con permiso0600. No copiarla a un workflow, issue o PR.

PostgreSQL y fotos viven en /var/lib/hpi. Antes de actualizar una versión existente se detienen escritores, se guarda pg_dump y copia de archivos, y se sube el respaldo a S3 privado. Si falla el respaldo, se aborta. Se inicia web sólo después de salud del backend/vectorizador; se marca current sólo tras salud web. El primer despliegue de una base vacía no tiene una versión previa que respaldar.

Si falla una actualización, quedan escritores detenidos, current anterior y respaldo conservado. Consultar el comando SSM indicado en Actions, /opt/hpi/releases/*/FAILED y el recibo del respaldo. No ejecutar down -v, dropdb ni pg_restore sobre trabajo activo como arreglo rápido. Una recuperación de esquema exige restauración aislada y cotejo antes de sustituir la base; no hay reversión destructiva automática.

systemd hpi.service inicia la versión actual al encender y detiene Compose ordenadamente antes de Docker al apagar. Logs Docker limitados en tamaño. Los límites iniciales de RAM/CPU se deben medir con uso real; no certifican capacidad.

Inicialmente web sólo en127.0.0.1:5183, URL de loopback y sin puertos públicos. DNS, HTTPS, migración de informes reales y validación del portal cliente son pasos independientes. Una ejecución CI verde o un stack CREATE_COMPLETE no prueban una app publicada.

## Estado de activación

El [PR #2](https://github.com/Epsilon15C/HPI_Innovation/pull/2) fue autorizado y fusionado tras CI verde. Main y codex/flujo-informes-local quedaron sincronizados en3556031. [Primera ejecución main](https://github.com/Epsilon15C/HPI_Innovation/actions/runs/40586863442) completada con OIDC/publicación/despliegue verdes; commit/digests y salud cotejados directamente en la EC2. Detalle y límites en [Hito68](HITO-68-ci-cd-ec2.md).

Evidencia privada en .local/validation/r176 y .local/deploy/aws/hpi-cicd-20261027, fuera de Git. Identidad STS, commit/digests y SUCCESS.json del host cotejados. Ciclo real de parada/arranque:53tablas/10secuencias/modelo idénticos, PostgreSQL con cierre limpio, servicios y login recuperados. Descargas y restauración con datos reales aprobados siguen pendientes.

Fuentes: [GitHub OIDC AWS](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws), [sujetos inmutables](https://docs.github.com/en/actions/reference/security/oidc), [SSM e IAM](https://docs.aws.amazon.com/systems-manager/latest/userguide/security_iam_service-with-iam.html).

CI utiliza una fixture sintética determinista en .local/ci-fixture, montada sólo en los contenedores de prueba. No monta la semilla/corpus/auth privados de trabajo y no incluye esa fixture en el release. Mantiene la forma43documentos/286páginas requerida por las comprobaciones heredadas; no demuestra extracción de informes reales. Logs de test-db conservados antes de retirarlo y disponibles como artifact7días sólo si falla el job. No subir logs de la base de trabajo.

Validación previa a integración:13contratos Linux, actionlint oficial y376pruebas backend con fixture sintética verdes. Auditor AWS efectivo y receptor SSM/Compose/secretos verificados. El primer CI remoto detectó la semilla privada ausente; corregido sin subirla. Nuevo CI y OIDC/publicación/despliegue desde main comprobados; el error inicial quedó resuelto. No se migraron informes reales.
