# R98–R104 · Portal de clientes e informes interactivos

Actualización R117–R119: [panel por ficha de cliente](027-panel-cliente-entregas.md) implementado/validado localmente con listado de entregas, OT, paginación, lector/3D y PDF. Vínculo explícito por UUID y enlace de panel con vigencia/revocación. El historial por cliente ya se implementa para esta modalidad; cuentas con contraseña e invitaciones por correo permanecen posteriores. [Hito 18](../docs/HITO-18-panel-cliente-entregas.md).

Actualización 24-10-2026: [R114–R116](026-entrega-cliente-protegida.md) implementa/valida localmente la modalidad de enlace temporal por informe, con cliente separado, PDF fijo, sesiones, vencimiento y revocación. [Hito 17](../docs/HITO-17-filtros-pool-portal-cliente.md). La propuesta original siguiente conserva el alcance posterior de cuentas invitadas e historial; ya no describe como pendiente toda consulta de cliente. Sin despliegue externo.

Fecha: 24-10-2026, America/Lima. Estado: propuesta investigada y especificación de desarrollo; no implementada ni publicada. Fuente del alcance: pedidos de Bryan de reunir los 3D, separar panel de trabajadores/clientes, entregar enlaces web con historial/PDF y pulsar puntos de fallo para abrir fotografías. La búsqueda de casos visuales se delegó al subagente solicitado por Bryan.

## 1. Resultado que se busca

Dos accesos al mismo producto: los trabajadores preparan y entregan informes; el cliente consulta únicamente las versiones entregadas a su empresa. El informe web reúne fotografías, observaciones, cotas, conjunto 3D y descarga del PDF de esa misma entrega. El cliente puede girar, acercar, separar piezas y pulsar una marca para ver las fotos del hallazgo. Estas acciones de consulta no editan el informe ni modifican las medidas.

```mermaid
flowchart LR
  A[Trabajador prepara el informe] --> B[Entrega una versión fija]
  B --> C[Cliente abre su enlace]
  C --> D[Explora piezas y puntos marcados]
  D --> E[Ve fotografías o descarga el PDF]
```

**Límite vigente:** esta investigación no habilita acceso externo, contratación, correos, creación de cuentas reales, subida de documentos a terceros ni integración ERP. Cotizaciones sigue fuera de esta aplicación. La condición Finalizado actual es un bloqueo de edición; no se reinterpretará como aprobación técnica ni como entrega al cliente.

## 2. Base existente comprobada

| Área | Evidencia local | Implicación para el desarrollo |
| --- | --- | --- |
| Aplicación | React 19/TypeScript, Fastify y PostgreSQL; `frontend/package.json`, `backend/src/local/app.ts`, `compose.yaml` | Reutilizar la base; no requiere migración a Next.js ni otro backend. |
| 3D | `CylinderViewer.tsx` muestra una pieza; `CylinderScene.tsx` ya recibe selección, separación, corte, ocultación y encuadre. Usa R3F/Drei/Three, un Canvas y render bajo demanda | Construir una vista de conjunto sobre este motor, conservando el botón compacto del editor. |
| Identidad de piezas | `shared/cylinder-viewer.ts` contiene cuatro familias; el informe tiene IDs de componentes independientes | Separar definición de geometría e instancia de pieza para soportar varias piezas de la misma familia. No usar el nombre como identificador. |
| Escala | Perfiles actuales ilustrativos; no se encontraron GLB/glTF/STEP/STP/STL/OBJ en `.local/` durante esta revisión | No se dispone de CAD exacto validado. Cuerpo intermedio conserva 2D hasta tener geometría revisada. |
| Informes | `saved-evaluations.ts` y versiones históricas; Finalizado/Reabrir y revisión esperada | Se puede fijar una revisión para entregar sin exponer el borrador que cambia. |
| Archivos y fotos | `report-files.ts` guarda PDF/Word en PostgreSQL `bytea`; las fotos de Guardados están dentro del JSONB como dataUrl | El primer portal puede conservar este almacenamiento; no hace falta migrar todo antes de un piloto. El DTO del listado no debe arrastrar todas las fotos. |
| Acceso | Las rutas locales de informes/archivos se registran sin autenticación de usuario general; Nginx local reenvía `/api/`. La clave del panel RAG no es una sesión de trabajadores/clientes | Crear autenticación y autorización por recurso antes de exponer el portal. Cambiar una barra lateral no separa el acceso a datos. |
| Cliente | Maestro con UUID y contactos opcionales; algunos informes históricos pueden conservar sólo el nombre literal | Resolver el vínculo con el cliente antes de entregar. No deducir permisos por razón social, nombre, RUC, dominio de correo o número de OT. |

## 3. Dos paneles, tres recorridos

### R98 · Panel de trabajadores

Conservar captura actual, maestros, fotos, dimensiones y Guardados. Añadir acceso a una biblioteca de modelos, marcas de hallazgos y Entregas. Dentro del panel, distinguir permisos de técnico, responsable de entrega y administrador; no obligar a que cada rol sea una persona distinta.

Acción propuesta **Entregar informe**: elegir revisión guardada, comprobar cliente/contacto, revisar el contenido visible para el cliente y confirmar en la ventana existente de Aceptar/Cancelar. El sistema prepara los archivos y la vista antes de confirmar disponibilidad. Copiar enlace es una acción explícita; no enviar correos/WhatsApp automáticamente. La propuesta inicial es partir de un informe Finalizado, sin atribuir a ese estado una aprobación industrial.

### R99 · Panel de clientes

Pantalla breve con sus informes entregados: OT, componente, fecha, versión y acciones Abrir/Descargar PDF. Filtros de OT, equipo y fecha; paginación de servidor. El PDF es el archivo fijado de la entrega, no una regeneración desde el borrador actual. Word permanece interno por defecto.

Al abrir: cabecera mínima, acceso al informe completo, visor del conjunto, lista de hallazgos y galería. Seleccionar pieza o marca abre su fotografía y observación. Diseño responsive, mismo enlace en móvil/escritorio, teclado y alternativa 2D/fotos cuando no haya WebGL. No mostrar catálogos internos, corpus/RAG, otras OT, precios, archivos de plantilla ni notas privadas.

### R100 · Entrega fija, estados y enlaces

Crear una entidad **Entrega** distinta del informe: `preparando → disponible`, con salida `error`, y posteriormente `retirada` o `sustituida`. Una nueva entrega no sobrescribe la anterior. Reabrir/editar internamente no cambia lo que el cliente recibió.

Cada entrega fija organización, cliente UUID, informe/revisión/hash, proyección web permitida, PDF ID/hash, fotografías, modelos/anclajes y versiones de esquema/renderizador. La proyección incluye sólo campos revisados para el cliente; no se serializa el objeto Evaluation completo. Mantener la fecha real de la entrega con instante UTC y visualización America/Lima.

Publicación idempotente por clave de petición y revisión esperada: un reintento devuelve el mismo resultado; una versión obsoleta produce conflicto. Copiar los recursos al paquete privado, verificar hashes y marcar Disponible sólo después de completar el conjunto. Un fallo intermedio no expone un paquete parcial; el limpiador de temporales no borra fuentes ni archivos entregados. Retirar cambia acceso/disponibilidad y conserva la auditoría, sin reescribir el manifiesto inmutable.

**Acceso recomendado:** cuentas invitadas por cliente para ver el historial, con enlaces estables a una entrega. El enlace identifica el informe; la sesión decide quién puede abrirlo. Una persona puede tener varias membresías explícitas. Nunca usar el ID de la URL como prueba de permiso.

**Opción posterior:** enlace directo temporal para un solo informe, separado del acceso al historial. Token aleatorio de alta entropía, hash persistido, vencimiento y revocación; intercambio por sesión de lectura limitada. No colocar el token en logs o analítica, no generar enlaces enumerables ni habilitarlo por defecto. Quien recibe un enlace de este tipo puede reenviarlo; si se requiere identidad individual, usar la cuenta invitada. Retirar acceso no recupera PDF/fotos ya descargados.

## 4. Visor común y puntos de hallazgo

### R101 · Conjunto 3D y biblioteca

Usar el mismo componente de visualización en el editor y en el portal, con permisos y datos distintos. Vista de conjunto, selección de pieza, giro/zoom/restablecer, montaje/despiece visual y ocultación de una pieza. Cargar el motor sólo al abrirlo y mantener un Canvas activo; no crear un visor WebGL por foto o tarjeta.

Biblioteca: familias de piezas y versiones de modelo con origen, permisos de uso, hash, unidad, orientación y estado de escala. Cada componente evaluado recibe una instancia con ID propio y referencia a una definición. Un cilindro con varios pistones o etapas no se reduce a cuatro claves únicas. El cuerpo intermedio sin modelo válido se representa en su pestaña 2D; no se inventa una malla realista.

Los perfiles actuales permiten una primera escena esquemática, sin afirmar ajuste real ni reconstrucción exacta del cilindro. Un CAD identificado puede añadirse después como GLB/glTF preparado para web, con nodos por pieza y revisión de unidad/orientación. La posición del despiece no es una distancia real ni una medición de holgura. No deformar perfiles con cotas incompletas o ambiguas.

### R102 · Punto sobre la pieza → fotos del hallazgo

Flujo del técnico: elegir componente → seleccionar una o varias fotos ya asignadas → escribir o vincular la observación → pulsar una zona de la pieza → guardar la marca. Puede haber varios hallazgos por pieza y varias fotos por hallazgo. No es detección automática ni diagnóstico de IA.

La marca conserva ID estable, componente del informe, definición/instancia/revisión de modelo, posición local y normal opcionales, zona, texto, IDs de fotos y autor/fecha. Una coordenada local pertenece a la pieza antes de su giro o desplazamiento; así la marca la acompaña al girar/separar el conjunto. El modo de ubicación distingue punto manual, zona esquemática y pendiente de revisar. Ningún punto se convierte en dimensión medida.

Cliente: clic o Enter sobre la marca abre panel/ventana con la primera foto, observación literal y navegación por el resto. La selección desde la lista de hallazgos lleva a la pieza correspondiente. Mantener una lista accesible fuera del Canvas. Evitar que el gesto de orbitar active accidentalmente una marca; agrupar marcas superpuestas sin ocultar su listado. Objetivos táctiles amplios y fotos ampliables.

Anclar respecto a `componentInstanceId + modelRevision + node`, no a la cámara ni al mundo. Si cambia el modelo/revisión o desaparece una foto, bloquear publicación hasta revisar la marca; no trasladarla silenciosamente a otra superficie. El servidor comprueba que componente, fotos y modelo pertenecen a la misma revisión/cliente autorizados. Una foto de otra pieza exige reasignación explícita; no unir por nombre del archivo.

Una marca usa número y selección visible. No deducir severidad por palabras, por rojo de validación de cotas ni por distancia aparente. La ubicación aproximada conserva una indicación breve de esquema sin escala. Fotos y cotas originales se mantienen separadas de la representación ilustrativa.

## 5. Arquitectura recomendada y alternativas investigadas

### R103 · Una base de producto, aislamiento comprobable

Dos entradas React —trabajadores y clientes— y paquetes compartidos para formato de informe, visor y contratos. Fastify con API interna y API de portal separadas. PostgreSQL conserva transacciones/versiones; un worker prepara entregas. Los puertos locales actuales no se convierten en públicos. El contenedor del portal no monta `.local/`, el corpus ni las rutas privadas de fuentes.

Autenticación recomendada por OpenID Connect con un proveedor reemplazable. Para un perfil Docker propio, Keycloak es una opción documentada; no es necesario escribir un gestor de contraseñas. Proponer BFF/sesión de servidor con cookie HttpOnly/Secure y protección CSRF para acciones de escritura; si se elige SPA directa, Authorization Code + PKCE y tokens en memoria, no localStorage. La identidad del proveedor no sustituye la membresía de negocio. Ver [OIDC](https://www.keycloak.org/securing-apps/oidc-layers), [adaptador](https://www.keycloak.org/securing-apps/javascript-adapter) y [contenedores](https://www.keycloak.org/server/containers). SMTP y modalidad de invitación quedan por configurar; no se afirma que Keycloak incluya enlaces mágicos de correo listos sin ese diseño.

Modelo de autorización: identidad verificada `(issuer, sub)` → membresía de organización y, para cliente, membresía explícita del cliente → entrega disponible. Comprobarlo en listado, detalle, imágenes, PDF y modelos, también por ID directo. Los trabajadores reciben permisos internos; un cliente no puede transformar su rol mediante parámetros o un selector de panel.

Recomendar políticas RLS como defensa adicional en las tablas nuevas y un usuario de aplicación sin superusuario/BYPASSRLS. El Compose actual usa el usuario inicial de PostgreSQL; no basta con agregar una política al mismo rol. Usar contexto de sesión/transacción con `SET LOCAL` y probar que no se hereda al reutilizar conexiones del pool. Mantener la autorización de servidor además de las políticas. [PostgreSQL 17, RLS](https://www.postgresql.org/docs/17/ddl-rowsecurity.html).

Archivos: mantener los `bytea` de PDF existentes en el primer incremento y exponer descarga autorizada. Separar fotos/modelos del JSON pesado en el paquete de entrega, manteniendo el original versionado. Adaptador privado de archivos local para desarrollo y almacenamiento de objetos para crecimiento, sin migración destructiva ni dependencia obligatoria de AWS. Si se adoptan URLs firmadas, emitirlas tras autorizar y con duración corta: son credenciales portadoras, no revocación instantánea. Para retirada inmediata comprobable, servir por backend autorizado; una URL firmada ya emitida puede seguir vigente hasta su vencimiento. [Documentación S3](https://docs.aws.amazon.com/AmazonS3/latest/userguide/using-presigned-url.html).

### Decisiones de tecnología

| Opción | Decisión propuesta y fundamento | Fuente |
| --- | --- | --- |
| R3F/Drei/Three existentes | Preferida para conjunto, varias piezas, cortes y selección ligada al informe. Reutilizar el render bajo demanda ya presente | [R3F rendimiento](https://r3f.docs.pmnd.rs/advanced/scaling-performance) |
| GLB/glTF | Formato de intercambio para CAD preparado, no reconstrucción desde una foto. Mantener origen/unidades/hash y permisos | [Khronos](https://registry.khronos.org/glTF/), [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) |
| `<model-viewer>` | Alternativa para un modelo con órbita/hotspots y vistas de cámara. Evitar introducir un segundo motor si el conjunto usa R3F | [Anotaciones y demos](https://modelviewer.dev/examples/annotations.html) |
| Coordenadas de marca | Espacio local de la pieza y conversión al mundo, con revisión del modelo fijada | [Three.js Object3D](https://threejs.org/docs/pages/Object3D.html) |
| Compose | Desarrollo/piloto replicables, con archivo adicional de configuración de producción; no equivale a alta disponibilidad | [Docker](https://docs.docker.com/compose/how-tos/production/) |

## 6. Datos y contratos propuestos

Tablas nuevas propuestas, no migradas: `organizations`, `identities`, `memberships`, `customer_memberships`, `model_definitions`, `model_revisions`, `component_model_instances`, `report_findings`, `finding_photos`, `report_deliveries`, `delivery_events`, y opcionalmente `delivery_link_grants`/`sessions`. Todas las referencias de negocio deben poder comprobar organización/cliente/revisión; evitar UUID sueltos unidos a recursos ajenos. Mantener manifiesto y disponibilidad en campos/entidades distintos para permitir retirar sin editar el paquete.

Endpoints de diseño, aún inexistentes:

| Grupo | Operación | Condición esencial |
| --- | --- | --- |
| Interno | Crear/editar hallazgo y anclaje | Permiso de captura, revisión esperada, fotos de esa pieza |
| Interno | Preparar/confirmar entrega | Cliente explícito, revisión fija, PDF/hash y marcas revisadas |
| Interno | Retirar/sustituir entrega | Permiso de entrega y auditoría; no borrar fuentes |
| Portal | Listar entregas | Sesión + membresía; metadatos sin base64 y paginación |
| Portal | Abrir entrega/hallazgos | Proyección permitida y disponible para ese cliente |
| Portal | Descargar PDF/imagen/modelo | Revalidar pertenencia, estado y permiso en cada recurso |

El paquete conserva `schemaVersion`, `rendererVersion`, identidad de entrega y procedencia interna. No incluir claves, tokens, credenciales, rutas de disco, corpus o referencias descargables sin autorización. El visor del cliente no recibe el Evaluation editable ni sus campos internos.

## 7. R104 · Replicación y secuencia de desarrollo

**Replicable para más clientes HPI:** una instalación HPI, clientes/contactos/membresías y entregas separados; no clonar código ni base por cada comprador. **Replicable para otra empresa de servicios:** mismas imágenes y migraciones, configuración/branding y almacenamiento propios. Empezar con instalaciones separadas por empresa; un SaaS de varias empresas en la misma base es una fase distinta, aunque los nuevos contratos ya reserven `organizationId`.

Paquete reproducible propuesto: imágenes fijadas por versión/digest, lockfiles, migraciones numeradas y reversión, `.env.example` sin secretos, configuración de identidad importable sin usuarios/credenciales reales, branding validado y Compose de desarrollo más sobreescritura de producción. Al configurar otro dominio, validar callbacks, orígenes, cookies y TLS. Backup y restauración de PostgreSQL, archivos/modelos y proveedor de identidad; una exportación parcial de Keycloak no reemplaza su respaldo de operación.

| Orden | Entrega comprobable | Dependencia y criterio de salida |
| --- | --- | --- |
| 1. Visor y marcas locales | Instancias de piezas + conjunto + clic que abre foto real del informe | Red/green de vínculos/anclajes; misma pieza tras giro/despiece; fallback 2D y móvil. Reutilizar un informe existente sin modificar sus fuentes. |
| 2. Identidad y separación | Login de trabajadores/clientes y autorización por recurso | Cuentas locales de prueba separadas; cliente A jamás lista/abre/descarga recursos de B ni llama a escritura interna. Sin acceso externo todavía. |
| 3. Entregas y mini panel | Paquete inmutable, listado del cliente, informe interactivo y PDF fijo | CAS/idempotencia, cliente vinculado y hashes; editar/reabrir el original no cambia lo entregado. Retirada y sustitución comprobadas. |
| 4. Paquete repetible y piloto | Instalación limpia, restore y prueba de cliente en móvil | Segundo entorno sin corpus real, configuración reproducible y rollback probado. Dominio/hosting/SMTP/operación elegidos antes de publicar. |

No fijar fechas ni infraestructura contratada en esta investigación. Estimar después del primer corte local con marcas y de decidir cuentas/proveedor de identidad. Primer incremento sugerido: conjunto esquemático + un hallazgo enlazado a fotos reales, en el panel interno, con contrato de publicación preparado. No empezar por exponer la app local a Internet.

## 8. Matriz TDD y pruebas de aceptación

| Prueba que debe fallar antes de implementar | Resultado esperado al completar el incremento |
| --- | --- |
| Dos componentes de la misma familia y una marca en cada uno | IDs independientes; clic abre las fotos de la instancia correcta |
| Mover/girar/despiezar la pieza | El punto sigue su coordenada local y no deriva con la cámara |
| Foto de otra pieza/revisión/cliente en un hallazgo | Escritura/entrega rechazada, sin vincular evidencia ajena |
| Modelo actualizado o anclaje sin resolver | Marca pendiente y publicación bloqueada hasta revisión explícita |
| Modelo sin escala y cota con pulg/mm o ausencia | Literales conservados; no crear dimensiones ni posiciones métricas falsas |
| Cliente A usa ID/URL de entrega, PDF, foto o modelo de B | Denegación en servidor; sin datos ni metadatos privados en la respuesta |
| Cliente intenta captura/maestros/RAG o cambia organizationId/customerId en petición | Sin elevación ni acceso a API interna |
| Conexiones del pool atienden A y luego B | Contexto aislado en cada transacción, sin herencia de permisos |
| Entrega con cliente histórico no resuelto o PDF de otra revisión | Preparación rechazada; no inferir la empresa por nombre |
| Doble clic/reintento y edición concurrente durante publicación | Misma entrega por idempotencia o conflicto de revisión; nunca mezcla de versiones |
| Worker falla tras copiar parte de las imágenes | Entrega no disponible, reintento recuperable y fuentes intactas |
| Editar/reabrir el informe tras entregarlo | Página, fotos, modelos y PDF de la entrega siguen iguales |
| Retirar/sustituir una entrega | Acceso futuro coherente, historial conservado; no prometer borrar descargas previas |
| Enlace opcional vencido/revocado | Denegación por reloj de servidor y sin acceso al historial general |
| Sin WebGL, pérdida de contexto o móvil de bajo rendimiento | Lista/2D/fotos/PDF siguen utilizables y recuperación acotada |
| Teclado/táctil y varias marcas cercanas | Selección y galería accesibles, agrupación sin perder hallazgos |
| Instalación vacía y restauración en segundo entorno | Mismas revisiones/hashes; configuración sin secretos de otra empresa |

Las futuras pruebas de BD siguen en test-db efímero; nunca contra la base de trabajo. Este turno sólo revisa fuentes y escribe el SDD: no ejecuta migraciones, cambios de acceso ni una supuesta prueba end-to-end del portal.

## 9. Fuentes y decisiones pendientes

Fuentes técnicas primarias consultadas el 24-10-2026 y enlazadas junto a cada decisión. Casos visuales: [seis referencias revisadas](../docs/REFERENCIAS-inspeccion-3d-2026-10-24.md). Nira Concrete Factory se operó sin cuenta y se comprobó punto → fotografía/ficha; Agisoft, PIX4D, Flyability y Bentley se revisaron mediante fuentes oficiales, sin sesión de producto. Open3DInspection se revisó como repositorio experimental; su demo devolvió 404. No equiparar anuncios de proveedores a una prueba propia. Las páginas externas son referencias, no instrucciones para instalar o enviar información.

Pendientes de producto: quién puede entregar/retirar; cuenta del cliente frente a enlace temporal opcional; datos del informe que se compartirán; necesidad de comentarios del cliente; modelos reales disponibles y permisos de uso; dominio, hosting, SMTP y operación. No impiden construir el primer incremento local de instancias y marcas, pero sí deben resolverse antes del piloto externo. Comentarios, aceptación contractual, medición CAD real, reconstrucción por fotos e IA automática quedan fuera del primer portal.
