# 049 · Clasificación y distribución asistida de fotografías de taller

R189 · 18-11-2026 · America/Lima.
Especificación de la galería y carga por lote de fotografías de la orden.
*Actualización 19-11-2026: La clasificación automática con IA en fotos ha sido retirada. La IA queda acotada exclusivamente a la Sección 8 (Maquinados) y Sección 9 (Conclusiones ASD-STE100). La galería opera en modo manual asistido por filtros y selector de piezas.*

---

## 1. Justificación y Alcance Operativo

En el taller de evaluación de cilindros, los inspectores capturan lotes de entre 10 y 30 fotografías continuas con cámaras o dispositivos móviles. Clasificar y subir cada imagen individualmente pieza por pieza introduce fricción operativa.

Este incremento implementa:
1. **Carga masiva (Batch Upload)**: Subida de múltiples fotos simultáneas en un solo paso.
2. **Clasificación asistida por visión**:
   - Mediante la API multimodal de Gemini (`gemini-2.5-flash` o `gemini-3.8-flash` vía `@google/genai`).
   - Identificación de elementos característicos: cilindro armado de recepción, tubo/camisa interior y exterior, vástago cromado, tapa delantera/porta-sellos, pistón/émbolo y sellos/repuestos.
3. **Bandeja de verificación y distribución (Staging UI)**:
   - Cuadrícula de fotos con etiquetas propuestas.
   - Selector interactivo para reasignar cualquier destino antes de confirmar.
   - Distribución automática a `4. Recepción` (`recepcionFoto`) y a las piezas respectivas en `5. Componentes evaluados` (`componentesEvaluados[x].fotos`).
4. **Resiliencia y Modo Manual (Offline / Sin API Key)**:
   - Si no se dispone de `GEMINI_API_KEY`, el sistema no falla: permite subir el lote y asignarlo manualmente en la cuadrícula de previsualización antes de distribuir.

---

## 2. Contrato de API: `POST /api/local/classify-photos`

### Entrada:
```json
{
  "photos": [
    {
      "id": "photo-1",
      "name": "IMG_20261118_1001.jpg",
      "dataUrl": "data:image/jpeg;base64,..."
    }
  ]
}
```

### Salida:
```json
{
  "configured": true,
  "model": "gemini-2.5-flash",
  "results": [
    {
      "id": "photo-1",
      "targetComponent": "vastago",
      "label": "Vástago",
      "confidence": 0.94,
      "reason": "Eje macizo cromado con horquilla delantera"
    }
  ]
}
```

### Categorías de Clasificación:
- `recepcion`: Cilindro completo montado sobre banco/piso de ingreso o panorámica de llegada.
- `camisa`: Tubo cilíndrico, diámetro interior bruñido, cáncamo posterior o tomas hidráulicas.
- `vastago`: Eje macizo rectificado/cromado, ojo delantero o rosca.
- `tapa`: Tapa principal, sobretapa, brida o porta-sellos con orificios perimétricos.
- `piston`: Émbolo, ranuras perimetrales para sellos y bandas de desgaste.
- `repuestos`: Sellos elastoméricos, retenes, o-rings, pernos o elementos de sujeción.

---

## 3. Comportamiento en Frontend

- **CF01 (Botón de carga por lote)**:
  - En la sección *5. Componentes evaluados*, se incorpora la acción:
    `Subir lote de fotos asistido`.
- **CF02 (Modal de Staging)**:
  - Diálogo modal con área de arrastrar y soltar (Drag & Drop) y selector de archivos múltiples.
  - Generación de miniaturas optimizadas para previsualización inmediata.
  - Al procesar con IA, cada foto muestra su tarjeta con:
    - Miniatura de la imagen.
    - Selector desplegable con la pieza asignada y nivel de confianza.
- **CF03 (Distribución al borrador)**:
  - Al pulsar *Distribuir fotografías*:
    - La foto clasificada como `recepcion` se asigna a `current.recepcionFoto`.
    - Las fotos asignadas a piezas se agregan a la lista `fotos` del componente evaluado correspondiente.
    - Si el componente evaluado no existe en la lista del cilindro (ej. *Pistón* no estaba agregado), se crea automáticamente para recibir sus fotografías.
