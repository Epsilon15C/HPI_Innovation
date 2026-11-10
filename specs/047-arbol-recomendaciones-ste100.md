# 047 · Árbol de Recomendaciones Técnicas por Partes bajo Estándar ASD-STE100

R184 · 10-11-2026 · America/Lima. Solicitud directa del usuario para:
1. Desacoplar la **Observación técnica** (ingreso pericial manual libre) de la **Recomendación técnica**.
2. Sustituir la lógica rígida de inferencia causa-efecto (`03_matriz_reglas_causa_efecto.json`) y la dependencia del RAG por un **Árbol de Decisión por Partes y Acciones** (**Reutilizar**, **Reparar**, **Reemplazar**).
3. Redactar y normalizar todas las opciones de recomendación bajo los principios del estándar internacional **ASD-STE100** (Español Técnico Simplificado: concisión, oraciones directas de máximo 15 palabras, verbos de taller estandarizados y eliminación de redundancias).

---

## 1. Principios de Diseño ASD-STE100

- **STE01 (Verbos de taller normalizados):** Cada recomendación debe comenzar con un verbo en infinitivo perteneciente a la taxonomía aprobada:
  - `Limpiar`, `Bruñir`, `Pulir`, `Cromar`, `Rectificar`, `Rellenar`, `Barrenar`, `Maquinar`, `Repasar`, `Fabricar`, `Reemplazar`, `Mantener en servicio`.
- **STE02 (Estructura sintáctica directa):** `[Verbo en infinitivo] + [Parte / Zona anatómica] + [Condición / Especificación (opcional)]`.
- **STE03 (Concisión y eliminación de relleno):** Máximo 15 palabras por recomendación. Prohibidas muletillas como *"Proceder a..."*, *"Se recomienda realizar..."*, *"Efectuar el trabajo de..."*, *"Del mismo/de la misma"*, *"Nuevo de reemplazo"*.
- **STE04 (Atomicidad):** Acciones complejas que combinan soldadura y maquinado se expresan como dos oraciones simples directas separadas por punto.

---

## 2. Catálogo Maestro de Partes y Acciones

El catálogo maestro en [shared/ste100-recommendations.ts](shared/ste100-recommendations.ts) cubre los componentes del cilindro:
1. **Cilindro / camisa:**
   - *Tubo interior:* Reutilizar (`Mantener tubo interior en servicio. Limpiar diámetro interior.`), Reparar (`Bruñir diámetro interior hasta eliminar imperfecciones.`, `Pulir superficie interior localizada.`), Reemplazar (`Reemplazar tubo por tubo microbruñido.`, `Fabricar cilindro completo nuevo.`).
   - *Cáncamo posterior:* Reutilizar (`Mantener cáncamo posterior en servicio.`), Reparar (`Rellenar y barrenar alojamiento de cáncamo posterior.`, `Rellenar y maquinar caras de cáncamo posterior.`), Reemplazar (`Fabricar cáncamo posterior nuevo.`).
   - *Tomas hidráulicas:* Reutilizar (`Mantener tomas hidráulicas en servicio.`), Reparar (`Rectificar cara de asiento de tomas hidráulicas.`, `Repasar roscas de tomas hidráulicas.`), Reemplazar (`Fabricar e instalar tomas hidráulicas nuevas.`).
2. **Vástago:**
   - *Barra cromada:* Reutilizar (`Mantener barra cromada en servicio.`, `Limpiar componente. Mantener en servicio bajo observación a solicitud del cliente.`), Reparar (`Solicitar cromado con rectificado previo.`, `Pulir superficie cromada.`), Reemplazar (`Fabricar vástago nuevo.`, `Reemplazar barra cromada.`).
   - *Cáncamo delantero:* Reutilizar (`Mantener cáncamo delantero en servicio.`), Reparar (`Rellenar y barrenar alojamiento de rótula/bocina.`, `Maquinar caras de cáncamo delantero.`), Reemplazar (`Fabricar cáncamo delantero nuevo.`).
   - *Rosca de espiga:* Reutilizar (`Mantener rosca de espiga en servicio.`), Reparar (`Repasar y calibrar rosca de espiga.`), Reemplazar (`Fabricar nueva espiga roscada.`).
3. **Pistón / émbolo:**
   - *Diámetro exterior y guías:* Reutilizar (`Mantener pistón en servicio.`), Reparar (`Pulir diámetros exteriores de pistón.`), Reemplazar (`Fabricar pistón nuevo.`).
   - *Alojamientos de sellos:* Reutilizar (`Mantener ranuras de sellos en servicio.`), Reparar (`Limpiar y acondicionar ranuras de sellos.`), Reemplazar (`Fabricar pistón nuevo por ranuras deformadas.`).
4. **Tapa principal:**
   - *Guía de vástago:* Reutilizar (`Mantener diámetro de guía en servicio.`), Reparar (`Maquinar y embocinar diámetro interior de guía.`), Reemplazar (`Fabricar tapa delantera nueva.`).
   - *Alojamientos de sellos:* Reutilizar (`Mantener alojamientos de sellos en servicio.`), Reparar (`Acondicionar alojamiento de limpiador y sellos.`), Reemplazar (`Fabricar tapa delantera nueva.`).
5. **Cuerpo intermedio (Telescópicos):**
   - *Tubo interior:* Reutilizar (`Mantener tubo interior en servicio.`), Reparar (`Bruñir diámetro interior de cuerpo intermedio.`), Reemplazar (`Reemplazar cuerpo intermedio.`).
   - *Superficie cromada exterior:* Reutilizar (`Mantener superficie cromada en servicio.`), Reparar (`Solicitar cromado exterior con rectificado previo.`), Reemplazar (`Reemplazar cuerpo intermedio.`).
6. **Sellos y componentes menores:**
   - *Kit de sellos:* Reemplazar (`Reemplazar kit de sellos completo.`).
   - *Bocinas / Rótulas:* Reutilizar (`Mantener bocina/rótula en servicio.`), Reemplazar (`Reemplazar bocina por desgaste.`, `Reemplazar rótula esférica por holgura.`).

---

## 3. Experiencia de Usuario en `2. Componentes evaluados`

- **Observación técnica libre:** El cuadro de texto de observación permanece 100% independiente para que el evaluador redacte la realidad pericial física (ej. *"Superficie cromada presenta picaduras y rayaduras graves"*), sin ser sobrescrito por ninguna acción.
- **Selector interactivo de partes:**
  - Dentro de cada componente se presenta el panel colapsable **"Asistente de recomendaciones (por partes)"**.
  - Cada parte muestra 3 botones toggle: `Reutilizar`, `Reparar`, `Reemplazar`.
  - Al seleccionar un estado se muestran las opciones STE100 canónicas correspondientes.
  - Al hacer clic en una recomendación, esta se concatena o actualiza limpiamente en el campo **Recomendación técnica**.
  - Se incluye botón **"Limpiar selección"** para reiniciar las opciones del asistente.
- **Edición manual preservada:** El campo de recomendación sigue siendo un textarea editable en todo momento.
