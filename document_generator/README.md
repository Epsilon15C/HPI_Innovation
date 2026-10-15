# HPI Manufacturing — Generador Documental Word Oficial (DOCX)

**Versión:** 1.0.0 (Windows Native)  
**Plantilla Base:** `HPI-OP-F004_plantilla_oficial.docx`  
**Motor:** Python 3.11 + `python-docx` + `Pillow`

---

## 1. Reglas Técnicas y Mejoras Integradas

1. **Independiente de plataforma:** Eliminadas todas las rutas absolutas de Linux (`/mnt/data/...`). Funciona nativamente en Windows y Linux con rutas relativas.
2. **Preservación estricta de plantilla oficial:** 
   - No altera las firmas fijas del formato (*Mestanza Rioja* y *Basilio García* en Tabla 0).
   - Datos variables insertados exclusivamente en tipografía **Arial 10 pt** (`set_arial_run`).
3. **Fotografía en Recepción (D-HPI-028):**
   - Inserción centrada y escalada proporcionalmente en la celda dedicada de Recepción (Tabla 4).
4. **Fotografías de Componentes (Tablas 6 a 10):**
   - De 2 a 6 fotos por componente organizadas en filas de dos columnas dentro de la tabla oficial.
   - Aplica `w:cantSplit` para evitar que una fila fotográfica se divida entre páginas.
5. **Listado de Repuestos en 4 Columnas (D-HPI-029):**
   - Utiliza la tabla anidada oficial: `ITEM`, `DESCRIPCIÓN`, `N/P`, `CANT.`
   - Activa `w:tblHeader` para que la cabecera se repita si la lista se extiende a más páginas.
6. **Firma Unificada Indivisible (POC-12):**
   - Unifica el nombre (*Ing. Henry Pala Reyes*) y cargo (*Jefe de Operaciones*) en un único párrafo con salto de línea (`add_break()`) y propiedad `keep_together=True`, evitando que el nombre y cargo queden partidos entre páginas.

---

## 2. Ejecución y Prueba en Windows

```powershell
# 1. Instalar dependencias
pip install -r document_generator/requirements.txt

# 2. Generar informe Word de prueba
python document_generator/generate_report.py --template HPI-OP-F004_plantilla_oficial.docx --output document_generator/informe_resultado.docx
```
