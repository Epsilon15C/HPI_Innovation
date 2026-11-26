---
name: hpi-branding
description: Aplica la marca empresarial HPI a paneles e informes de este repositorio con logo original, paleta compartida y exportaciones autónomas. Usar al crear o ajustar interfaces y documentos HPI.
---

# Marca HPI

Usar `brand/hpi-logo.png` y `brand/tokens.css` desde la raíz (sincronizables con `harness/sync-brand.ps1`). Docker los incorpora a `frontend/public/brand` y a la API. Conservar el logo original intacto, con proporción original, fondo blanco y espacio libre.

Paleta principal en `frontend/src/styles/tokens.css`: turquesa `#007E91` para acciones (`.primary`), petróleo `#145B68` para navegación y títulos, dorado `#F2AB26` para acentos (siempre con texto oscuro), texto `#173C44` y fondo `#F4F7F7`. Acompañar siempre estados de color con texto explícito.

No usar marcas externas ni datos personales en documentos HPI. Conservar la plantilla oficial Word `frontend/public/HPI-OP-F004_plantilla_oficial.docx` y los esquemas dimensionales en `frontend/public/control-dim/*.png` sin alterarlos silenciosamente.
