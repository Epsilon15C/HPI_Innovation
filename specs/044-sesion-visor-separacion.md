# 044 · Sesión del visor y separación visible

R181 · 28-10-2026 UTC / America/Lima. Incremento UX local autorizado; conserva fondo claro y diseño existente.

- UX01: al sustituir el documento o su versión en un visor cliente montado, iniciar otra sesión React por documento/versión/OT. Selección, visibilidad, foto ampliada, errores, modo, replay y separación vuelven a sus valores iniciales del informe nuevo. Una actualización del mismo documento/versión conserva exploración. La sesión del trabajador conserva su estado al editar/guardar; no reiniciarla por revisión.
- UX02: mostrar el porcentaje actual junto al deslizador Separación, de0a100, con el mismo estado que gobierna Ensamblado/Separado. Lectura accesible: Ensamblado en0, Separado en100 y Separación N% en valores intermedios. Es porcentaje del control ilustrativo, nunca distancia medida ni escala CAD. No añadir paneles, confirmaciones o persistencia.
- UX03: TDD con identidad de sesión y valores accesibles; verificar enlace real del límite React en render sin navegador si la reserva visual sigue vigente. Compilar las tres entradas y controles de carga diferida. Revisión posterior de diferencias y evidencia de código/pruebas separada de QA WebGL. Sin mutar informes, credenciales, nube o automatizaciones. No push/deploy. Preview5184 sólo se actualiza mediante rebuild local acotado si hay permiso operativo; navegador espera liberación explícita.


## UX04 · Aceptación visual posterior en raíz estable

28-10-2026, America/Lima. El producto ya cumple los contratos unitarios/SSR; no inventar un fallo o modificarlo para preparar esta aceptación.

Harness aislado que importa AssemblyViewerCore real. Una sola llamada createRoot, componente anfitrión con identificador aleatorio y contador de montajes visibles. Botones cambian current mediante estado; sin key del documento en el anfitrión, sin navegación/reload y sin remonte de esa raíz. Contador de cambios y URL estable permiten contrastar cada paso.

Usar proyecciones guardadas OT2323/INF000010V10 y OT2328/INF000011V2, conservadas sin escritura. Variante V11 de A sólo cambia identidad de revisión en memoria y se rotula sintética/datos base V10. Modo trabajador es copia editable en memoria con onUpdate local; no llama al backend ni guarda una revisión de negocio. Backend/API no existen en el harness y cualquier /api/ devuelve405.

Aceptar cliente: modificar selección, visibilidad, separación, cámara y cotas; pasar a otro documento y a otra revisión y observar estado inicial del nuevo informe. Misma identidad conserva exploración. Aceptar trabajador: modificar exploración/selección y cambiar revisión de A sin perderla. Replay/despiece y teclado siguen disponibles en cliente. Probar escritorio y móvil, sin inferir CAD o aptitud mecánica.

Guardar evidencias y cualquier JSON de QA en .local/exportaciones por fecha/tipo. Revisar SHA de fuentes y dependencia fijada, contraste con release63c606 y revisión independiente de coordinación. Distinguir harness, proyección guardada, variante sintética y producción. No nube, credenciales, modelos, nuevas dependencias, DB o escrituras de informes.
