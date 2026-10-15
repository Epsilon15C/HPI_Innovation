# Definición técnica — MVP de Informes de Evaluación HPI
**Versión:** 3.0  
**Fecha:** 2026-10-13  
**Alcance:** Evaluación de cilindros hidráulicos, plantilla HPI-OP-F004, salida DOCX y PDF.

## 1. Decisiones confirmadas por HPI
- **Código visible de evaluación:** `EV-0001`, `EV-0002`, etc. El correlativo es **global, único y no se reinicia por año**. La asignación debe ser atómica; los códigos emitidos o asignados no se reutilizan.
- **Identificador CIL:** `CIL` representa un **código interno asignado por HPI**. Se debe almacenar como texto para preservar ceros iniciales y formato. No sustituirlo por número de serie salvo que HPI defina una regla expresa.
- **Clave funcional:** una OT + código interno CIL normalizado identifica una evaluación vigente. Si el mismo cilindro vuelve a inspección dentro de la misma OT, se actualiza esa evaluación y se conserva su historial; no se crea una evaluación nueva.
- **Hosting:** consultar primero por escrito a BanaHosting para validar el plan compartido actual “Share Hosting-Bana Profesional”. No desplegar producción hasta verificar todos los requisitos técnicos.
- Evaluador realiza la evaluación. Revisor revisa y aprueba. Cualquiera de los dos puede emitir DOCX/PDF después de la aprobación vigente. Cualquiera puede reabrir con motivo obligatorio. Solo el Revisor puede aprobar.
- La plantilla HPI-OP-F004 es la base aprobada. Mantener estructura, textos, campos y firmas autorizados; no introducir contenido técnico no aprobado.
- Unidades dimensionales: mm y pulgadas. Presión en psi únicamente si la plantilla contiene el campo correspondiente. No añadir campos nuevos.
- Las tolerancias no se registran en el informe MVP y no se implementa dictamen dimensional automático.

## 2. Modelo de datos
### WorkOrder
OT almacenada como texto. Los ejemplos 2020, 2021 se interpretan como números secuenciales de OT, no necesariamente años. La identidad de una OT puede requerir sistema/empresa/sede si HPI confirma que el mismo número puede repetirse. Hasta entonces, registrar el sistema de origen si está disponible y no imponer unicidad global solo por número.

### Evaluation
UUID técnico, código visible global `EV-####`, OT, código interno CIL original y normalizado, estado, número de revisión, datos generales, componente/máquina y responsables.
Restricción esencial propuesta: `UNIQUE(work_order_id, cylinder_code_normalized)`. Conservar el CIL original para mostrarlo y normalizarlo en una única función del backend. La unicidad global de `EV` se refuerza con restricción única en base de datos y asignación transaccional.

### Correlativo EV global
Implementar una tabla de contador única (por ejemplo, `SequenceCounter` con clave `evaluation`) o una secuencia nativa compatible con la base de datos aprobada. Obtener el siguiente número dentro de una transacción con bloqueo seguro; construir `EV-{número:04d}`. El ancho mínimo es de cuatro dígitos, pero no limitar el crecimiento a 9,999. No usar `MAX()+1`, ni reiniciar por año. Si se produce un fallo después de reservar un número, aceptar un hueco; nunca reutilizar el número.

### Revisiones, auditoría y concurrencia
`EvaluationRevision` guarda una instantánea inmutable del contenido utilizado para revisar/emitir. `ReviewEvent` registra transiciones, actor, fecha y motivo. `AuditEvent` registra cambios relevantes. Usar `lock_version`/`revision_no`; si la versión cambió desde la lectura, devolver conflicto en lugar de sobrescribir. Acciones críticas con transacción y bloqueo de fila.

### Mediciones
Guardar valor decimal, unidad (`mm`, `in`, y `psi` solo donde aplique), método/instrumento y notas. No guardar tolerancias en el alcance del informe MVP. No convertir ni redondear silenciosamente el valor capturado.

### Documentos
Cada DOCX/PDF es un artefacto inmutable con evaluación, revisión, clave de almacenamiento privado, SHA-256, versión de plantilla, usuario y fecha. Una nueva emisión crea un nuevo registro; no sobrescribe archivos anteriores. Los documentos no deben servirse desde una carpeta pública.

## 3. Matriz de permisos

| Acción | Evaluador | Revisor |
|---|---|---|
| Evaluar y editar borrador | Sí | No por defecto |
| Enviar a revisión | Sí | No |
| Observar/devolver con motivo | No | Sí |
| Aprobar | No | Sí |
| Emitir después de aprobación vigente | Sí | Sí |
| Reabrir con motivo obligatorio | Sí | Sí |

Los permisos se validan en backend. La administración técnica de usuarios y catálogos corresponde a un rol separado de mínimo privilegio.

Flujo: `Borrador → En revisión → (Observada → En revisión)* → Aprobada → Emitida`.
La reapertura invalida la aprobación vigente, conserva documentos previos y obliga a una nueva revisión y aprobación antes de emitir otra versión.

## 4. Infraestructura: validación del plan compartido BanaHosting
Plan disponible informado por HPI: **Share Hosting-Bana Profesional**. Estrategia acordada: **consultar primero a BanaHosting**; aún no se considera apto para producción.

Solicitar respuesta escrita y específica para este plan y cuenta sobre:
1. Si permite desplegar una aplicación Django/Python persistente y qué versiones de Python, ASGI/WSGI y configuración soporta.
2. Qué base de datos está incluida y recomendada para Django; límites de MySQL, conexiones, almacenamiento y acceso remoto/local.
3. Si permite ejecutar LibreOffice u otra conversión DOCX→PDF en servidor, incluyendo dependencias del sistema.
4. Si permite procesos en segundo plano, tareas programadas y colas de trabajo; límites de CPU, RAM, ejecución y tiempo.
5. Si se puede guardar archivos fuera del webroot y servirlos solo tras autenticación; límites de almacenamiento y permisos.
6. Frecuencia, retención y alcance de backups; procedimiento, costo y plazo de restauración.
7. HTTPS/TLS, logs de aplicación, límites de subida, correo transaccional y política de seguridad.
8. Restricciones contractuales aplicables al uso descrito y posibilidad de un entorno de pruebas.

**Criterio de decisión:** si algún requisito esencial (Django persistente, generación DOCX/PDF fiable, almacenamiento privado, permisos o restauración) no se confirma, solicitar alternativa administrada o evaluar un VPS antes de desarrollar el despliegue productivo. No adaptar el diseño sacrificando privacidad, auditoría o integridad para encajar en el plan.

## 5. Seguridad y operación
- HTTPS/TLS; secretos fuera del repositorio; `DEBUG=False` en producción.
- Permisos validados en cada endpoint/servicio, no solo en la interfaz.
- Archivos privados y descargas autenticadas o enlaces temporales.
- Copias de seguridad y prueba documentada de restauración.
- Entornos separados de desarrollo, pruebas/UAT y producción.
- Auditoría de aprobación, reapertura, emisión y cambios críticos.
- Transacciones atómicas para aprobación, emisión y asignación EV.
- Política de retención y eliminación física por aprobar con HPI.

## 6. Pendientes restantes
1. Confirmar si el número de OT puede repetirse entre sistemas/sedes y, en ese caso, definir el ámbito único de OT.
2. Cerrar lista exacta de campos obligatorios por estado (borrador, revisión, aprobación y emisión).
3. Validar visualmente los rótulos dimensionales y su ubicación contra la plantilla Word oficial.
4. Confirmar si HPI-OP-F004 incluye un campo de presión; no agregarlo si no existe.
5. Designar administradores de usuarios/roles y catálogos.
6. Definir política de backups, retención y recuperación.
7. Obtener respuesta escrita de BanaHosting y resolver hosting con criterios de aceptación.
8. Confirmar quién custodia/versiona la plantilla oficial y cómo se aprueban sus cambios.

## 7. Siguientes pasos de ejecución
1. **Infraestructura (bloqueante):** enviar a BanaHosting la consulta de compatibilidad incluida en `Consulta_BanaHosting_HPI_v1.docx` (si está disponible) o usar el checklist de la sección 4; guardar respuesta y límites confirmados.
2. **Cierre funcional:** reunión breve de Operaciones/Calidad para confirmar identidad de OT, campos obligatorios, administradores y reglas de retención.
3. **Validación de plantilla:** cotejar campo por campo la HPI-OP-F004, incluidos rótulos dimensionales, campos de presión y firmas; registrar versión y huella del archivo maestro.
4. **Implementación técnica:** cerrar esquema de datos, implementar correlativo EV global transaccional, permisos backend, auditoría, snapshots y control de concurrencia.
5. **Generación documental:** implementar llenado DOCX sobre una copia de la plantilla aprobada, conversión PDF y validación visual automática/manual; almacenar archivos en privado con hash y versión.
6. **Pruebas UAT:** probar casos normales, retornos en la misma OT/CIL, concurrencia al crear evaluaciones, reapertura, aprobación exclusiva del Revisor, nueva emisión y recuperación de backups.
7. **Piloto y despliegue:** ejecutar piloto con usuarios designados; autorizar producción solo tras aceptación funcional, seguridad y hosting.

## 8. Criterios de aceptación
- CIL es el código interno HPI y se conserva como texto.
- La combinación OT + CIL normalizado no duplica una evaluación.
- EV es global, único, creciente y no se reinicia por año; puede tener saltos pero nunca reutiliza números.
- Solo el Revisor aprueba.
- Evaluador y Revisor emiten solo con aprobación vigente y pueden reabrir con motivo.
- Reabrir no altera documentos anteriores.
- El informe no registra tolerancias ni calcula conformidad dimensional.
- Cada DOCX/PDF tiene hash, fecha, autor, revisión y versión de plantilla.
- No desplegar en hosting compartido hasta validar por escrito Django, generación PDF, archivos privados y restauración.
