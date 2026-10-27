# Marca de la empresa

Logo original y colores recibidos de Bryan. Referencia de cartera: `E:/hpi manufacturing/compartido/marca/`. Esta copia versionable permite construir el clon fuera de esa cartera. Sin redibujo ni alteración de logo. Verificar y sincronizar mediante `harness/sync-brand.ps1`.

Los colores fueron seleccionados visualmente del logo: no son códigos oficiales certificados. La skill `.agents/skills/hpi-branding/` documenta su uso. Docker copia esta carpeta a `/app/brand` en el API y a `public/brand` durante la construcción de la interfaz. El HTML exportado incrusta el logo; no necesita acceso al servidor.
