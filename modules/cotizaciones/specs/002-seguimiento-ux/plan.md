# Plan técnico · Seguimiento práctico

Se conserva la API y PostgreSQL. Helpers tipados de presentación derivan cobertura, respuesta, vencimiento y filtros desde los mismos datos existentes. Componentes separados QuotationBoard y ReminderAgenda reducen el tamaño del componente principal y comparten el contrato de comandos.

El ejemplo de `/?ejemplo=1` usa la misma UI con un escenario ficticio validado y comandos en memoria. No inicia sesión, no usa credenciales ni accede a la API privada. La API conserva sus controles. Al recargar se reconstruye el ejemplo. Los registros reales siguen bajo autenticación y transacción PostgreSQL. No se siembran ni se reinician datos reales para mostrar el caso.

Semáforo: verde para cobertura suficiente/vigente/revisada; amarillo para cantidad parcial/revisión; rojo para oferta ausente/vencida; gris para no solicitado; turquesa para navegación e información. Texto e iconos acompañan el color. No sumar monedas ni alternativas.

Validación: pruebas rojas de resumen/filtros/vencimiento; verde unitario y escenario coherente; integración PostgreSQL desechable con prueba de que el ejemplo público no abre API; navegador real con filtros, cambio de vista, parcial a completo, agenda e historial. Comparar revisiones/hashes de workspaces de trabajo antes/después de actualizar Docker. No modificar los servicios de informes.
