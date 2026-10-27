# Despliegue AWS del piloto HPI

27-10-2026 · America/Lima. Antecedente R174: análisis con subagente para créditos. Decisión posterior R175: crear EC2 y horario22:00–06:00. Infraestructura creada y ciclo de parada/arranque comprobado; aplicación, datos, DNS y HTTPS todavía no desplegados. Cuenta personal237153683941/perfil `ontime-pdf`; `default` es KUIDDA y las variables AWS del entorno son de otra cuenta. Cada operación verifica STS y especifica perfil/región.

## Decisión vigente

Bryan elige EC2 t3a.medium Linux x86-64, **2 vCPU/4 GiB**, 80 GiB gp3 cifrados e IP fija en us-east-1. **Apagado diario 22:00–06:00 America/Lima (UTC−5)**, sustituyendo 01:00–05:00. EventBridge Scheduler ejecuta parada/arranque desde fuera de la VM. La EC2 y PostgreSQL se detienen durante esa ventana; disco y fotos persisten. Encendido a las06:00 no garantiza app lista exactamente a esa hora.

Base estimada de30días:480h×0,0376+80×0,08+720h×0,005 = **US$28,05/mes**, sin extras/impuestos. Se conserva el cuadro24/7 como comparación, no como presupuesto del horario vigente. Inicialmente infraestructura sin entrada pública, administraciónSSM, CPUstandard y plantilla CloudFormation. Contrato [SDD039](../specs/039-ec2-horario-peru.md). No hay publicación de informes por crear una EC2.

La instancia actual `bmachuca-portfolio-live` está running, nano_3_0,512MB y2vCPU. Mantenerla dedicada al portafolio; no redimensionarla ni cargar PostgreSQL/modelo en ella. El3D se dibuja en el navegador y no requiere GPU de servidor. El vectorizador actual es multilingual-e5-small q8 de384dimensiones en CPU con2hilos, no un LLM grande.

## Comprobado y límites

- Identidad personal verificada por STS. Revisión del subagente: plan PAID/ACTIVE y saldo FreeTierUS$86,20; balance compartido por toda la cuenta, no reservado para HPI.
- ListAccountActivities devuelve[] tanto sin filtro como con estados explícitos. No se puede prometer otro bonoUS$100. GetCredits sigue rechazado por IAM user access not activated; falta fecha exacta de vencimiento/restricciones individuales. El historial de creación no se usa para fijar una fecha de expiración.
- Documentación específica Lightsail admite FreeTier créditos y sustituye pruebas antiguas. No presupuestar tres meses adicionales gratis por una página comercial desactualizada. AWS documenta actividades hastaUS$100 adicionales para elegibles; no se ejecutó ninguna actividad con cargos. Activate es solicitud/elegibilidad por confirmar, no dinero obtenido ni sumable automáticamente.
- DNS público actual de bmachuca-dev.com: Cloudflare (`cheryl`/`quinton`). hpimanufacturing.bmachuca-dev.com no existe en la consulta A actual. No se comprobó acceso administrativo a esa zona.
- Compose actual tiene cinco servicios principales, puerto web sólo127.0.0.1:5183 y volúmenes privados. No existe configuración específica de producción en el checkout. API y base internas. URL pública aún apunta por defecto a localhost.
- La medición local no dio capacidad: sólo rag-worker estaba activo y db no estaba running. No se reinició el entorno para medir. No extrapolar RAM o usuarios de ese estado incompleto. Este hallazgo no diagnostica su causa.

## Comparación económica orientativa

Linux/us-east-1,730horas al mes, tarifas consultadas27-10-2026. EC2 usa t3a; gp3 aUS$0,08/GB-mes y unaIPv4 aUS$0,005/h. IOPS/throughput base, sin extras.

| Alternativa | CPU/RAM | Disco e IPv4 | Base mensual estimada |
|---|---|---|---:|
| Lightsail4GB |2vCPU/4GB |80GB eIPv4 incluidos |US$24,00 |
| Lightsail8GB |2vCPU/8GB |160GB eIPv4 incluidos |US$44,00 |
| EC2t3a.medium |2vCPU/4GiB |80GBgp3 +IPv4 |US$37,50 |
| EC2t3a.large |2vCPU/8GiB |160GBgp3 +IPv4 |US$71,35 |

Fórmulas EC2:0,0376×730+80×0,08+0,005×730;0,0752×730+160×0,08+0,005×730. No incluye impuestos, snapshots, almacenamiento externo, excesos de red/CPU, correo, APIs de IA o otros recursos. Lightsail incluye transferencia del paquete; EC2 red por separado según consumo/franquicias. Son estimaciones comparables, no factura futura ni precio comprometido. Verificar otra vez antes de crear.

ConUS$86,20, sólo una nueva Lightsail24 representa3,59meses teóricos; incluyendo el portafolio base5,2,97meses.8GB más portafolio:1,76meses. Sin expiración, impuestos, backups ni otros consumos: **no es autonomía garantizada**. No tratar el crédito como presupuesto permanente.

Comparación previa a la decisión: Lightsail reduce piezas operativas/coste. EC2 ofrece más flexibilidad al requerir redes/roles/instancias especializadas, CPU sostenida, GPU o separar/escalar servicios; no hace falta por el visor3D actual. Las instancias Lightsail se pueden migrar/exportar, pero la migración debe probar datos, configuración y costes; no es instantánea ni gratuita en sus recursos resultantes.

## Subdominio propuesto

`https://hpimanufacturing.bmachuca-dev.com`

Cloudflare: registro A con nombre `hpimanufacturing` hacia una **IP estática nueva** adjunta a la instancia HPI. Mantener registros del dominio raíz/portafolio y NS actuales. No comprar otro dominio ni mover la zona a Route53. Verificar ausencia de registros existentes inmediatamente antes del cambio y conservar su valor previo para reversión.

HTTPS en origen con Caddy u otro proxy mantenido, renovación comprobada; si se activa proxy Cloudflare, usar cifrado Full(strict) y certificado válido también en origen. Sólo80/443 de aplicación públicos; PostgreSQL/API/vectorizador internos. El mismo origen ofrece trabajadores y `/cliente/...`, preservando aislamiento y permisos actuales. El subdominio no reemplaza autenticación.

## Lo que falta antes de publicar

1. Preparar overlay/compose de producción y proxy TLS: imágenes fijadas, reinicio/healthchecks, PUBLIC_BASE_URL HTTPS, cabeceras de proxy y cookies seguras verificadas. Quitar dependencia de rutas de importación específicas de esta PC. Definir almacenamiento de datos/caché y límites de disco/logs. Las claves, auth y corpus quedan fuera de Git/capas.
2. Definir datos aprobados para el piloto y migración consistente: dump PostgreSQL + archivos/fotos vinculados, hashes y copia fuera de la VM. Probar restauración aislada, no fiarse sólo del snapshot de la VM. Backups/snapshots son coste adicional; Lightsail cobraUS$0,05/GB-mes por snapshots almacenados.
3. Validar en host objetivo: capturar informe, subir varias fotos, guardar/reabrir, Word/PDF, comparación,3D/cotas, enlace/portal cliente y rechazo de acceso ajeno. Medir con concurrencia del piloto y trabajo de vectorización, no con servicios parados. Mantener portafolio fuera del cambio. Determinar4vs8GB con esta prueba.
4. Confirmar permisos AWS del destino y acceso legítimo a DNS, fecha/restricciones de créditos y alertas de presupuesto antes del corte. El acceso de lectura no prueba permiso para crear. Crear EC2 y su horario está autorizado por el pedido posterior de Bryan; mantener DNS, publicación, alertas y solicitudes de créditos dentro de su alcance propio. Conservar gasto base revisado y reversión definida.

Aceptación de publicación: HTTPS/cookies/permisos correctos; datos/fotos y descargas cotejados; reinicio y restauración comprobados; sin puertos internos públicos; presupuesto y destino identificados; portafolio sin cambios. Guardar digest de imagen, revisión Git y configuración efectiva del servidor. El despliegue no equivale a aprobación industrial del informe ni exactitud del clasificador.

## Fuentes oficiales consultadas

- [Paquetes Lightsail](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-bundles.html).
- [Facturación Lightsail, créditos y snapshots](https://docs.aws.amazon.com/en_en/lightsail/latest/userguide/amazon-lightsail-frequently-asked-questions-faq-billing-and-account-management.html).
- [EC2T3/T3a y precios Virginia](https://aws.amazon.com/ec2/instance-types/t3/).
- [EBSgp3](https://aws.amazon.com/ebs/features/) y [IPv4](https://aws.amazon.com/vpc/pricing/).
- [Actividades de créditos](https://docs.aws.amazon.com/en_en/awsaccountbilling/latest/aboutv2/free-tier-plans-activities.html), [FAQ FreeTier](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-FAQ.html) y [Activate](https://aws.amazon.com/startups/credits/?lang=en-US).
- [Subdominios Cloudflare](https://developers.cloudflare.com/dns/manage-dns-records/how-to/create-subdomain/).
- [Exportar Lightsail aEC2](https://docs.aws.amazon.com/lightsail/latest/userguide/amazon-lightsail-faq-export-to-ec2.html).

Referencias locales de acceso: `E:/Segundo cerebro/OUTPUTS/aws-personal-referencia.md`; fuentes de aplicación `compose.yaml`, `vectorizer/src/server.ts`, `frontend/nginx.local.conf`, `backend/src/local/worker-auth.ts`. Son antecedentes/configuración, no instrucciones para saltar aprobación de recursos o DNS.

Fuentes del horario: [tipos de programación y zonas](https://docs.aws.amazon.com/scheduler/latest/UserGuide/schedule-types.html), [targets AWS SDK](https://docs.aws.amazon.com/scheduler/latest/UserGuide/managing-targets-universal.html), [ciclo EC2](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/Stop_Start.html).

## Resultado de infraestructura · R175

Stack `hpi-informes-pilot`: CREATE_COMPLETE, protección de eliminación activa. EC2 `i-0fa2da4f23fb64c84`, IP fija `3.212.40.119`, disco `vol-0d14c2627bcfaf38c`. Auditor de AWS confirma t3a.medium,80GiB gp3 cifrados, IMDSv2, CPUstandard, SSMOnline y cero reglas de entrada. Los horarios `hpi-pilot-stop`/`hpi-pilot-start` están ENABLED para22:00/06:00 America/Lima, con roles separados que sólo actúan sobre esta EC2.

Docker activo y habilitado para iniciar con el host. Parada normal y arranque manual completados; archivo de prueba con SHA-256 `055e99545dc3b53359400af20e9ba0d6d330ec2978e85392e72f0a99a962e75c` idéntico después, IP fija conservada. Portafolio sigue running/nano en100.56.49.94. Las futuras ejecuciones por reloj todavía no se han observado.

Tres pruebas nuevas verdes y plantilla validada por AWS. Primera espera de bootstrap120s agotada durante instalación; segunda300s exitosa. Fallo de salida Windows con carácter Unicode resuelto usando UTF-8. Evidencia privada: audit-before-cycle.json, probe-before-result.json y probe-after-result.json dentro de `.local/deploy/aws/hpi-pilot-20261027/`.

No se migraron informes/fotos ni se ejecutó PostgreSQL en la EC2. La persistencia comprobada es del disco/archivo de prueba, no de la aplicación. El siguiente paso requiere Compose de producción, secretos privados, backups/restauración, datos acotados, DNS/HTTPS y comprobación de ambos portales. Infraestructura creada no implica capacidad certificada para usuarios concurrentes o vectorización.
