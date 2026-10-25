# UI/UX 005 · Visibilidad operativa

Fecha: 25-10-2026, America/Lima. [Requisitos](../specs/005-visibilidad-operativa/spec.md) y [mapa de pruebas](../specs/005-visibilidad-operativa/plan.md) registrados antes de implementar.

## Resultado implementado

- Resumen: búsqueda por OT/cliente/responsable, sin depender de acentos o mayúsculas; filtros Todas, Pendientes, Acciones vencidas y Completas con conteos globales. Tarjetas con responsable, fecha requerida, cobertura y número de acciones vencidas. Estado vacío con limpieza de filtros.
- Cotizaciones: accesos por proveedor con su estado, canal preferido e ítems cotizados. Acceso/selector sincronizados; elegir proveedor limpia búsqueda/estado anteriores. Estado del ítem según proveedor filtrado; cobertura superior de OT global y explícita.
- Seguimiento: respuestas registradas, última recepción por fecha y siguiente recordatorio abierto en hora de Lima. Vencidos separados de recordatorios futuros/completados. Etiqueta «Recordatorios vencidos» en la métrica de Resumen para distinguirla de todas las acciones del centro de atención.
- Colores: HPI turquesa/petróleo para acciones/navegación; verde, ámbar, rojo y gris con texto/iconos. Leyenda gris «No solicitado». Controles adaptables.

## Comprobaciones

Cinco pruebas nuevas: cuatro fallos de comportamiento y una prueba de ausencia que ya pasaba; luego cinco verdes. Árbol de desarrollo: 55 unitarias y build TypeScript/Vite correctos. Imagen de interfaz desplegada: 51 unitarias verdes, con las 46 de la versión publicada y cinco nuevas. La diferencia corresponde a cambios multimodales candidatos aún separados.

Navegador real: filtro Completas muestra 0 de 2 OT con mensaje/limpieza; búsqueda de responsable con espacios/mayúsculas y filtro de acciones vencidas devuelve ambas OT. Elegir Sellos limpia búsqueda/estado anteriores, sincroniza selector, muestra 4 filas CSV y una solicitud. La fila VAS-063 pasa a «Sin oferta vigente» para Sellos aunque otro proveedor la cubra; la cobertura global se mantiene en 50 %. La tarjeta distingue una unidad de buje frente a cuatro requeridas y tres faltantes.

Aplicativo principal localhost:5180 actualizado y saludable. Ancho observado 607 px: documento 607 px, sin desbordamiento global. En marco real 391×850 px se comprobaron controles, cambio de proveedor y etiqueta local de VAS-063 mediante accesibilidad. No es teléfono físico. La captura de píxeles del navegador falló por timeout de Page.captureScreenshot; no se certifica una revisión visual por captura de este incremento. Evidencias AX, mediciones, suites y build en `.local/validation/uiux-005/`.

Imagen local `sha256:4f70a3aea34abf54449227d5d528367c6b156dd389386cd56aa81073c095b310`: generada desde HEAD publicado 8d6872a más sólo los archivos de interfaz/visibilidad de 005, conserva backend/contrato1.1 y procesador12962. El candidato multimodal1.2 no se adoptó por esta actualización. Respaldo de trabajo `hpi_quotes-20261025-174318.dump`, SHA-256 `6D15D290B8853BB631AEB2927E256DE502AF42CF1C858348F1D104693BE9B95B`. Work/demo conservan revisión0 y MD5 comparativo a422168184217f190687925cd735e93d; cero fuentes de ingesta. Sin migraciones ni cambios de usuarios.

## Límites

El ejemplo es ficticio y efímero. Los accesos/filtros consultan datos y no envían mensajes. Este incremento no acredita la inferencia de las 500 líneas; el frente 003 conserva sus propios resultados y pendientes. No hubo fusión, despliegue externo ni conexión automática a canales.
