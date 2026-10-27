# 039 · EC2 del piloto y horario Perú

Decisión de Bryan, 27-10-2026: EC2 de 2 vCPU/4 GiB, apagada diariamente de 22:00 a 06:00 America/Lima. Sustituye la propuesta Lightsail y el horario anterior 01:00–05:00.

- AWS01: sólo cuenta personal 237153683941, perfil ontime-pdf, us-east-1. No modificar el portafolio Lightsail ni recursos de otros proyectos.
- AWS02: t3a.medium Linux x86-64, 80 GiB gp3 cifrados, IMDSv2 obligatorio, administración SSM sin SSH público. Inicialmente sin entrada pública: publicación HTTPS y migración de datos son pasos posteriores verificables.
- AWS03: EventBridge Scheduler externo, zona America/Lima, ventana flexible desactivada. StopInstances a las 22:00 y StartInstances a las 06:00, todos los días. Inicio inclusivo a las 06:00; cierre inclusivo a las 22:00. UTC equivalente: parada 03:00 del día siguiente, arranque 11:00. Precisión de invocación hasta 60 segundos; arranque y salud posteriores no instantáneos.
- AWS04: roles separados y permisos limitados al ARN de la nueva EC2, trust limitado a la cuenta/grupo de horarios. Cola de errores y reintentos acotados. No Force ni SkipOsShutdown. Disco persiste al parar; conservarlo también ante eliminación de la instancia. No persistir datos en capa efímera de contenedores.
- AWS05: infraestructura reproducible por CloudFormation, etiquetas y bloqueo de eliminación del stack. Verificar identidad antes de mutar; no reemplazar recursos ajenos ni duplicar stack.
- AWS06: coste orientativo 30 días: 480 h × 0,0376 + 80 × 0,08 + 720 × 0,005 = USD 28,05. No incluye snapshots, tráfico extra, impuestos o servicios adicionales. La IP y el disco se cobran también durante el apagado. CPU en modo standard para evitar cargos de créditos excedentes; rendimiento bajo carga por validar.

Aceptación: pruebas de límites en todos los días/UTC, plantilla validada por AWS, instancia/tamaño/disco/IMDS/seguridad efectivos, SSM operativo, horarios/roles/targets leídos desde AWS y ciclo manual de parada/arranque conservando un archivo de prueba. No confundir EC2 preparada con aplicación desplegada o datos migrados. Antes de publicar: Docker Compose de producción, backups/restauración, credenciales privadas, DNS/TLS y pruebas de la app/cliente.
