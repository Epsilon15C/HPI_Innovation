# Hito 74 · Navegación estable del informe cliente

R188 / SDD049. Cierre local: 2026-10-29 19:12 America/Lima. Rama codex/cicd-ec2-cierre; base1510024190571c5265dc148b2389210050dace68.

| Before | After | Why |
| --- | --- | --- |
| Indicador compartido con medición DOM y transición de ancho/posición. | Subrayado del botón activo, sin medición ni transición de selección. | Mostrar la selección inmediata y alineada con su propio control. |
| Cada cambio de hoja atenúa y desplaza el informe durante300ms. | Hoja estable al avanzar o elegir otra página. | Leer y comparar páginas consecutivas, también con teclado. |

Sólo ClientPortal.tsx y client-portal.css cambian en producto. Se conservan foco/navegación R182, cámara, montaje, despiece y clasificación; el hook compartido de fotos no se altera. Los cambios previos de entrega privada/autenticación permanecen fuera de este commit.

## Evidencia individual y revisión independiente

- Rojo DOM: seis fallos esperados (cuatro subrayados y dos cambios de página). Se corrigió una aserción que exigía3px calculados: el navegador devuelve2,4px. Mismo criterio visible/no transparente en rojo/verde; no acomodar producto al test.
- Verde:9/9 en escritorio1280x900 (contenido1265),9/9 en móvil emulado391x844 (contenido376). Enter/Tab/Espacio/foco visible y Down en selector comprobados. Sin desborde ni avisos/errores de consola consultados.
- Fixture sintético, fetch en memoria y visor completo excluido. No acredita WebGL, PDF/descarga, informes privados, persistencia, autenticación o producción. Reduced-motion sólo por revisión estática. Capturas observadas inline, sin archivos persistidos ni ruta alternativa.
- Fallo inicialVite/esbuild por memoria, detenido por deadline180s, conservado y separado del rojo funcional. Compilador reducido a44módulos y cuatro iconos originales: builds focales verdes bajo la misma guardia1CPU/512MiB agregados, incluyendo launcher/supervisor.
- **Typecheck completo bloqueado por memoria, salida134. No está aprobado.** Sin ampliar presupuesto o repetir con igual configuración. No implica un diagnóstico de error de tipos; no hay una comprobación completa terminada.
- Revisión independiente aceptada de forma acotada, sin hallazgos materiales:60hashes y20copias de recibos cotejados;10Jobs cerrados/vacíos y afinidad restaurada. Revisor leyó fuentes/evidencia; no ejecutó otra ronda de navegador o pruebas.

Recibo independiente privado: .local/exportaciones/2026-10-29/lectura-estable-ui/r188-final-evidence-review.json. SHA256: 3930625f5413008fe469fcf91ed076f37e834b3a875d02e1204f677bb6736c79.

Paquete local: review-manifest.json, verification-receipt.json, r188-applied.patch, resultados rojos/verdes y recibos de guardia en esa misma carpeta. Dos fuentes congeladas cotejadas; CSS sólo difiere de candidate por CRLF/LF y conserva texto normalizado idéntico. No incluir corpus/credenciales/bundles privados en Git.

## Cierre

Lote UI local aceptado con la limitación de tipos explícita. Servidor propio cerrado, navegador liberado y viewport restaurado; sin procesos de QA pendientes. Sin nuevas pruebas, builds, servidor, publicación, push o deploy durante este cierre. El resto del WIP se conserva fuera del commit aislado. El límite del typecheck no se presenta como aprobación de release ni se convierte en una nueva ronda automática.