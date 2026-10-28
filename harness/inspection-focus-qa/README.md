# QA DOM de navegación de foco

Sólo aceptación R182/SDD045. Importa AssemblyViewerCore y estilos de producto, con datos sintéticos. No necesita backend, credenciales, informe guardado, modelos, GPU o WebGL.

Ejecutar desde la raíz, únicamente con slot autorizado:

```powershell
./harness/inspection-focus-qa/run.ps1
```

Exige RAM física libre>=3GiB y conserva reserva de1GiB; build1CPU/512MiB/heap384, sin red ni instalaciones. Dependencias contrastadas con el lock local. Si falla el límite, no lo aumenta. La configuración Vite sustituye sólo ./AssemblyScene por qa/AssemblyScene.focus-qa.tsx, que activa onError del Core para entrar en su fallback2D real. qa-graph.json registra el alias/grafo y rechaza módulos Three/Fiber. Esto es un estímulo deliberado de QA, no un fallo observado del renderer de producto.

Servidor hpi-inspection-focus-qa, usuario101:101,1CPU/96MiB, puertos sólo127.0.0.1:5187, montajes ro y /api405. Importa la configuración raíz Nginx del harness de sesión; no inicia ni modifica ese harness. El diagrama original se monta como un archivo ro; no hay fotos ni informes de negocio en el fixture.

Prueba móvil391×844: Enter en Evidencia→foco sección; Tab→Volver al modelo; Enter→foco escena; Tab→Reintentar del fallback. Contorno HPI visible y sin desbordamiento. Escritorio1280×900: saltos móviles ocultos, Tab desde Vista3D entra al primer control del fallback sin pararse en región, final de esquema no agrega parada en sección. No pulsar montaje para atribuir animación3D: está excluida.

Reduced-motion por unidad si el navegador no ofrece emulación. Guardar recibos en .local/exportaciones por fecha/tipo. Capturas sólo si el canal de archivos lo permite; no sortear denegaciones. Tras revisión, detener únicamente hpi-inspection-focus-qa y conservar artefactos. Sin push/deploy.
