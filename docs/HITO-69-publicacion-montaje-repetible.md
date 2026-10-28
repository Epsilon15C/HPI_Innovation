# Hito69 · HTTPS, datos reales y montaje repetible

27-10-2026 · America/Lima. Dos frentes distintos: publicación R177 sobre main3556031 y mejora3D R178 todavía local en codex/cicd-ec2-cierre. No se hizo push, merge ni despliegue del código3D en este pase. [SDD041](../specs/041-publicacion-https-datos.md), [SDD042](../specs/042-montaje-repetible-ejemplos.md).

## Publicación comprobada

https://hpimanufacturing.bmachuca-dev.com/ingreso/ responde200 con certificado válido, HSTS, CSP, no-store y protección de marcos. HTTP308 a HTTPS. Caddy Docker fijado por digest y systemd; API/DB/vectorizador sin puertos públicos. EC2/IP/disco/horario22:00–06:00Perú conservados. CI main40586863442 y documental40589841658 SUCCESS; PR10/11 abiertos, sin relanzar pipelines.

Bryan autorizó expresamente S3 privado después del bloqueo inicial. Sólo se subieron cuatro artefactos de datos y un manifiesto; no worker.json, .env, claves ni sesiones. Permiso temporal GetObject limitado a esos cinco objetos, retirado tras la descarga; queda únicamente HpiReleasePullAndBackup. Autenticación de trabajador ya existente en la EC2 conservada. La validación normal de acceso la utilizó dentro del servidor sin imprimir ni exportar valores.

Restauración primero en base nueva/carpeta nueva de EC2:53tablas,10secuencias y2538archivos cotejados con fuente. Corte reversible conserva hpi_pre_r177, data-before-r177 y respaldo del destino anterior.43históricos y16guardados, de los cuales tres EV-QA se conservan para auditoría del trabajador. Sólo se revocaron sus seis entregas de prueba en destino, sin alterar snapshots/versiones o fuente local. API y worker arrancaron sin cambios adicionales de datos/huellas.

Prueba HTTPS: trabajador login/logout y cookies Secure, datos ajenos sin sesión401, panel cliente/búsqueda2323y2328 y proyecciones idénticas, fotografías/encabezado correctos, ambos PDF con SHA original. Word existente de8.100.028bytes/SHA b8d1948e01ade3cde62c13eb65f5d1c6fb6efc32be9ea4d23e07163c5d7c13fb conserva texto/tablas nativos; no se editó con MicrosoftWord ni generó nueva versión. Acceso temporal de prueba revocado y sus sesiones retiradas:0sesiones finales. Una fila nueva revocada queda como auditoría del acceso, único cambio adicional de tabla frente al corte.

Respaldo actualizado sólo en EC2: /var/backups/hpi/20261028T021427Z-r177-local, dump y archivos con SHA registrados, sin autenticación. La revisión automática rechazó subir ese respaldo adicional a S3 porque la autorización explícita cubría el paso de migración; no se reintentó ni se usó CI como vía alternativa. Los artefactos originales de migración permanecen en S3 privado con su retención vigente. Un respaldo en el mismo servidor no cubre su pérdida total; no atribuir una copia remota posterior al corte que no se hizo.

## Montaje cliente local

La clave antigua de entrada usaba id=entrega/revisión compartidos y no había Repetir. El acabado sólo se aplicaba a presentation=client. Además, los servicios locales estaban congelados y el dominio servía mantenimiento: no eran evidencia de una avería de WebGL.

Reproducir montaje está visible;1800ms con separación inicial moderada, vuelta a isométrica/ensamblado0 y cotas apagadas. Documento/versión/OT distinguen entradas. Omitir, arrastre, ocultación y reduced-motion conservan estado final; no hay bucle. Mantiene piezas/puntos/fotos/medidas/semáforo y formato. No convierte el esquema en CAD ni inventa daños.

Preview Docker sólo de lectura en127.0.0.1:5184, con dos proyecciones/PDF reales y etiqueta Vista previa. No inicia API/worker originales ni usa su autenticación. Código de servidor en harness/client-motion-preview.py; fixtures y Compose privados en .local/validation/r178. Para recuperar ese preview local existente:

```powershell
docker compose -f .local/validation/r178/compose.json up -d
```

Accesos locales:

- OT2323: http://127.0.0.1:5184/cliente/057d2192-6ed1-4676-a744-444fc84a546f/
- OT2328: http://127.0.0.1:5184/cliente/6add4033-40ac-410f-8e38-a0340b04f6a7/

SDD previo, rojo por módulo ausente y9/9contratos verdes. Tres entradas compiladas y auditor7trabajador/5cliente verdes. QA con muestras temporales entry/moving true→false y capturas: repetir, despiece, vistas, ampliación, recorrido/fotos, detalle/Escape/foco, giro real, cotas y Omitir. Desktop1280×720/móvil emulado391×844y320×812 sin desbordamiento. Reduced-motion=false observado y política reducida probada en contrato; no se cambió el SO ni se usó teléfono físico.

Fuente53tablas/10secuencias exacta, incluidas sesiones. PDF2323 descargado a E:/Descargas/informe-local.pdf con SHA cddf1afcd6ef3a1a2724033f52c2dbf97b553a1b89d907414fd19ef7aa2decb3; PDF2328 también exacto por HTTP local. El navegador esperó la descarga y finalmente devolvió el archivo; no quedó una aprobación pendiente de esa llamada. Consola de app sin errores en muestra; avisos heredados Clock y precisión del shader X4122 conservados, sin ocultarlos. La entrega2328 no tiene puntos/semáforo guardados: se conserva su referencia aproximada/Sin clasificar.

## Estado de entrega

La nube sirve main3556031 con datos reales; no contiene todavía Reproducir montaje de R178. El preview local sí incluye ese ajuste y queda disponible para revisión. Evidencia privada .local/validation/r178 y .local/deploy/aws/hpi-publication-20261027, fuera de Git/contexto Docker. No se modificaron portafolio, KUIDDA o entrenamiento de bolsas. Capacidad multiusuario, restauración de pérdida total, teléfono físico y nueva política de backup remoto no se dan por validados.
