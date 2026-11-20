# 050 · Extracción Asistida de Maquinados y Redacción de Conclusiones ASD-STE100 con IA

R190 · 19-11-2026 · America/Lima. Solicitud directa del usuario para incorporar asistencia pericial mediante IA (Gemini API) en dos tareas de cierre técnico del informe:
1. **Extracción y filtrado para 8. Maquinados y recuperaciones**: Analizar todas las recomendaciones de los componentes evaluados y seleccionar exclusivamente las operaciones físicas mecánicas de taller (cromado, rectificado, bruñido, mecanizado, mandrinado, barrenado, relleno con soldadura, fabricación de piezas). Excluye repuestos comerciales como sellos o tornillería.
2. **Redacción de 9. Conclusiones técnicas bajo estándar ASD-STE100**: A partir de los hallazgos periciales (observaciones) y recomendaciones, redactar conclusiones diagnósticas directas y estructuradas lógicamente (Estado/Daño → Causa raíz/Impacto funcional → Disposición técnica) cumpliendo las reglas de concisión del estándar ASD-STE100 (oraciones cortas $\le 15-20$ palabras, sin muletillas ni ambigüedades).

---

## 1. Contrato de la API Local

### `POST /api/local/generate-conclusions`

#### Request Body
```json
{
  "componentes": [
    {
      "tipo": "Vástago",
      "posicion": "Vástago principal",
      "comentario": "Superficie de barra cromada con picaduras de corrosión severa en carrera de trabajo.",
      "recomendacion": "Solicitar cromado con rectificado previo. Reemplazar buje de cáncamo."
    },
    {
      "tipo": "Cilindro / camisa",
      "comentario": "Rayas longitudinales en tercio medio interior.",
      "recomendacion": "Bruñir diámetro interior hasta eliminar imperfecciones."
    }
  ]
}
```

#### Response Body (200 OK)
```json
{
  "configured": true,
  "model": "gemini-3.8-flash",
  "maquinados": [
    "Cromado con rectificado previo de barra de vástago.",
    "Bruñido de diámetro interior de camisa hasta eliminar rayas."
  ],
  "conclusiones": [
    "El vástago presenta picaduras severas por corrosión en la zona activa de trabajo.",
    "La camisa evidencia rayas longitudinales que comprometen la estanqueidad hidráulica.",
    "El cilindro es técnicamente recuperable mediante rectificado, cromado y bruñido interior."
  ]
}
```

#### Fallback sin GEMINI_API_KEY (200 OK)
Si la clave `GEMINI_API_KEY` no está configurada, el endpoint responde con `configured: false` y realiza una extracción heurística de maquinados basada en verbos canónicos de taller (`Bruñir`, `Cromar`, `Rectificar`, `Rellenar`, `Barrenar`, `Maquinar`, `Repasar`, `Fabricar`, `Pulir`) de `shared/ste100-recommendations.ts`, sin fallar con error 500.

---

## 2. Reglas Estrictas para Maquinados y Conclusiones Técnicas

1. **MQ-01 (Clasificación de Maquinados tal cual · Sin reescritura):**
   - De todas las recomendaciones redactadas en los componentes evaluados, la IA clasifica y selecciona exclusivamente las operaciones mecánicas de taller (mecanizado, rectificado, cromado, bruñido, barrenado, soldadura, embocinado, fabricación).
   - Excluye repuestos comerciales y kits de sellos o pernos.
   - **Regla obligatoria**: Coloca las recomendaciones seleccionadas **tal cual** (texto literal exacto / verbatim) como fueron redactadas por el evaluador, sin reescribir, parafrasear ni alterar su formulación original.

2. **STE-C01 (Claridad y Brevedad Máxima):**
   - Cada conclusión debe ser muy corta y directa (máximo 10 a 15 palabras por punto).
3. **STE-C02 (Eliminación de muletillas y relleno):**
   - Quedan prohibidas frases como *"Proceder a"*, *"Se recomienda"*, *"Se sugiere"*, *"Es necesario"*, *"Efectuar el trabajo"*, *"Del mismo/de la misma"*, *"A fin de"*.
4. **STE-C03 (No Especulación · Hechos Factuales):**
   - Queda estrictamente prohibido asumir o inventar causas hipotéticas no comprobadas (ej. "por contaminación de fluido", "por falta de lubricación", "por sobrepresión", "fatiga de material").
   - Las conclusiones se apegan estrictamente a los hallazgos físicos observados y a la disposición técnica verificable del componente.
5. **STE-C04 (Separación estricta de secciones):**
   - **8. Maquinados y recuperaciones:** Recomendaciones literales de taller mecánico tal cual.
   - **9. Conclusiones técnicas:** Juicio diagnóstico directo, breve y libre de suposiciones.
6. **STE-C05 (Cierre Resolutivo Condicional de Maquinados y Sellos):**
   - Si existen maquinados en la Sección 8: se incorpora como resolución final: *«Ejecutar los maquinados y trabajos mecánicos indicados para restablecer las tolerancias operativas del cilindro.»*
   - Si existen sellos o elementos de desgaste evaluados o a reemplazar: se incorpora como resolución final: *«Reemplazar la totalidad de los elementos sellantes y piezas de desgaste para asegurar la estanqueidad hidráulica.»*

---

## 3. Experiencia de Usuario (UX)

- En la pestaña de captura **Repuestos y Cierre**, se incorpora el botón visible con icono de inteligencia artificial: **`✨ Redactar trabajos y conclusiones con IA (ASD-STE100)`**.
- Al hacer clic, se abre una ventana modal interactiva donde el evaluador puede:
  1. Ver los maquinados y recuperaciones extraídos.
  2. Ver las conclusiones técnicas redactadas según ASD-STE100.
  3. Modificar o afinar cualquier línea directamente antes de aplicar.
  4. Elegir si desea **Reemplazar** el contenido existente o **Añadir al final** de las secciones 8 y 9.
- El evaluador conserva control pericial total en todo momento.
