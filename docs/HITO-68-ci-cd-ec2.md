# Hito 68 · CI/CD de main a EC2

27-10-2026 · America/Lima. Solicitud de Bryan: desplegar los cambios de main en la EC2 HPI y conservar el trabajo en desarrollo. Fusión del PR #2 autorizada expresamente tras CI verde.

## Resultado comprobado

- [PR #2](https://github.com/Epsilon15C/HPI_Innovation/pull/2) fusionado. Main y codex/flujo-informes-local sincronizados en 3556031e5488c53fe755edc349ac71de72b9c438.
- [CI del PR](https://github.com/Epsilon15C/HPI_Innovation/actions/runs/40586197117) verde: 13 contratos Linux, 376 pruebas backend sobre PostgreSQL aislado, auditor y construcción web.
- [Primer pipeline de main](https://github.com/Epsilon15C/HPI_Innovation/actions/runs/40586863442) verde: CI, autenticación OIDC real, construcción/prueba de imágenes exactas, publicación ECR/S3 y despliegue SSM. Release 40586863442-1.
- Comprobación independiente en EC2: cinco servicios en marcha; web/API/PostgreSQL/vectorizador healthy, worker running; digests del contenedor y repositorio coinciden con el manifiesto. Login/logout de trabajador y PostgreSQL connected verificados sin mostrar credenciales.
- Paquete S3 descargado y cotejado por SHA-256: sólo compose.yaml y manifest.json. Sin fotos, informes, corpus o secretos. Semilla de CI sintética aislada; no cargada en la aplicación.
- Ciclo real running→stopped→running completado con la app: systemd inicia los servicios automáticamente; 53 tablas, 10 secuencias y el archivo ONNX idénticos antes/después. Arranque limpio de PostgreSQL y salud/digests/login comprobados otra vez después del ciclo.

## Configuración efectiva

Cuenta personal237153683941, regiónus-east-1, EC2 i-0fa2da4f23fb64c84, t3a.medium2vCPU/4GiB,80GiBgp3 cifrados e IP fija3.212.40.119. Se conserva el portafolio en su Lightsail original.

GitHub confía sólo en el sujeto inmutable de main. Sin claves AWS permanentes en GitHub. El rol publica imágenes/release y ejecuta HpiDeployMain únicamente en esa EC2; no dispone de shell SSM libre ni de arranque/parada de instancias. Bucket privado/versionado/AES256/TLS y repositorios ECR privados/etiquetas inmutables, comprobados mediante AWS.

Apagado diario22:00 y encendido06:00 America/Lima. No iniciar despliegue después21:40; si está apagada, conservar release pendiente y reintentar06:15 desde Actions. La ejecución programada puede retrasarse y el arranque tarda hasta que los servicios estén sanos. El primer ciclo futuro por reloj aún no se ha observado.

| Imagen | Digest del release |
|---|---|
| API y worker | d18a10c35c355fd26c850377ac01b414ad4064d0956df98420dde92f4e8e3f20 |
| PostgreSQL/pgvector | 4b3a19cc185c3b06b625ea05e884d9e6e5bcd4e46b05e0f5ae6606d9968a2635 |
| Vectorizador | d04dac0997c26b3527fcaf601979c0501cee81cb61f84033d00b879059908337 |
| Web | a8fc4698d40e3a560eb61b125620fe267aa479b161c3d742968c614aac06975a |

## Límites y continuidad

Web permanece en127.0.0.1:5183, con cero ingreso público. DNS/HTTPS, datos reales aprobados y prueba de informes/PDF/Word en la nube continúan pendientes. No hay enlace público de clientes publicado. La verificación de login no representa prueba visual de un informe real en esta instancia.

Antes de actualizar una versión existente, el controlador detiene escritores, guarda dump/archivos y los envía a S3 privado. Fallo de salud mantiene versión/respaldo para recuperación y detiene escritores; no restaura destructivamente una base. El primer despliegue vacío no tenía versión previa que respaldar. Backup remoto/restauración con datos reales y capacidad bajo carga aún no verificados.

La primera ejecución CI falló por dependencia de seed.json privado; se corrigió sólo en pruebas con fixture sintética, conservando la semilla privada fuera de Git. Otros fallos de preparación corregidos: saltos de línea en configuración privada y codificación de consola Windows. No se atribuyeron a la base de trabajo.

Fuente reproducible: [workflow](../.github/workflows/hpi-ec2.yml), [contrato](../specs/040-github-actions-ec2.md), [guía operativa](CI-CD-EC2.md), generadores/auditores en infra/aws. Evidencia privada r176 y hpi-cicd-20261027 fuera de Git. ECR/S3/Actions añaden consumo; no se garantiza coste cero ni capacidad certificada.
