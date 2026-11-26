---
name: hpi-ux-informes
description: Guías de interfaz y experiencia de usuario para el editor de informes HPI, vista previa, exportación Word, portal cliente y maestros de taller. Usar al ajustar pantallas, formularios o modales.
---

# UX de informes HPI

## Flujo de captura y vista previa
- El editor usa **6 pestañas** (`Datos generales`, `Datos del componente/máquina`, `Componentes evaluados`, `Control dimensional`, `Repuestos y cierre`, `Documentos y entrega`) con vista previa A4 a la derecha (formato oficial `HPI-OP-F004`, zoom `25–200 %`, paginación con `PageNavigator`).
- Priorizar edición manual rápida sin bloqueos innecesarios. Conservar borrador local en IndexedDB (`idb` vía `DraftStore`) y persistencia explícita en PostgreSQL con `/api/local/media/<uuid>` para fotografías.
- Fecha/hora siempre en zona Perú `America/Lima` (`UTC−05:00`), independiente del equipo del usuario.
- Exportación oficial en **Word (`.docx`)** generada con `reportWord.ts` sobre la plantilla oficial (`pdf-lib` retirado).

## Referencia interna de sellos y Maestros
- **Gestión de datos (`MasterDataView`)** tiene **3 pestañas**: `Clientes`, `Componentes` y `Equipos`.
- En `Componentes`, cada registro almacena los 5 datos del componente en `data` y su kit/despiece en `seals`. Soporta descarga de plantilla estándar (`plantilla_componentes_sellos.xlsx`), importación `.xlsx` por encabezados `NP` (`read-excel-file/browser` lazy) y edición en el modal unificado `ComponentCatalogEditorDialog`.
- En Tab 4 (`PartsAndClosingTab`), el panel interno `SealKitReferencePanel` funciona con **búsqueda 100 % manual** (no busca automáticamente al cambiar `N° de parte`), muestra el despiece completo solo al taller y permite agregar/actualizar la fila resumen `Kit de sellos` en el punto 7. El despiece individual nunca se exporta a Word ni al portal cliente.

## Convenciones visuales
- Reutilizar `.primary` y `.outline` (`frontend/src/styles/layout.css`) para botones y enlaces de acción.
- Todo `<DialogFrame>` envuelve su contenido en `<div className="modal-content">` (`integrated-modals.css`) con cierre `X` y soporte de `Escape`/foco.
- Escribir clases CSS nuevas en `frontend/src/styles/` en lugar de repetir bloques `style={{...}}`.
