# Repetir una inspección en otro informe

## Flujo para el trabajador

1. **Abre el borrador correcto.** Comprueba la OT, el cliente y la versión en Informes guardados.
2. **Ve a Componentes evaluados y pulsa Preparar inspección.** Selecciona la pieza y, cuando haga falta, su familia. Si la geometría no corresponde a una familia disponible, deja el componente pendiente.
3. **Elige una zona y marca sus fotos.** Puedes cambiar de pieza o zona para preparar varios grupos en una sola sesión. El contador muestra lo que se aplicará. Para revisar un grupo ya vinculado, usa **Editar punto** en el visor.
4. **Pulsa Aplicar al borrador y luego Guardar avance.** El primer botón incorpora los grupos al borrador y el segundo guarda una versión en PostgreSQL. Si necesitas descartar la selección, usa **Cancelar** antes de aplicar.
5. **Abre la vista de cliente guardada.** Comprueba las fotos por zona y ajusta la cámara, el corte y el enfoque. Usa **Guardar enfoque** o **Guardar vista** para conservar la posición.
6. **Reabre la vista y revisa la pieza y la foto.** Comparte el enlace mediante el acceso privado de la entrega o del panel del cliente.

No se requieren cambios de código para repetir este flujo con las cinco familias ya soportadas.

| Familia | Zonas de referencia disponibles |
|---|---|
| Camisa | Interior/bruñido, boca/asiento, exterior, ojo, toma hidráulica |
| Vástago | Cromado, espiga/rosca, ojo, caras laterales del ojo |
| Tapa | Alojamientos de sellos, taladros, cara de toma/roscas, exterior |
| Pistón | Ranuras, caras, alojamiento del vástago, exterior |
| Cuerpo intermedio | Interior, exterior, alojamientos/extremos |

Los estados verde/amarillo/rojo pertenecen a las evaluaciones existentes. Preparar una zona o cámara no asigna un diagnóstico ni un color técnico.

## Preparador local para lotes o revisión técnica

Disponible en `harness/prepare-inspection.mjs`. Recibe un **snapshot JSON de Evaluation** ya extraído del sistema. La carga cotidiana de fotos se hace en el editor; esta herramienta no importa documentos Word/PDF ni sustituye la persistencia del producto.

Desde la raíz del repositorio, con las dependencias locales instaladas:

```powershell
node --max-old-space-size=192 harness/prepare-inspection.mjs --report ".local/entrada-inspecciones/informes/informe.json" --out ".local/exportaciones/2026-11-04/mi-informe/inventario"
```

La carpeta de salida debe ser nueva. El comando produce:

- `inventario.json`: componentes, fotos por ID/nombre, piezas y zonas disponibles; no contiene los bytes de las imágenes.
- `mapa.json`: plantilla por instancia; los grupos de fotos empiezan vacíos.
- `recibo.json`: hash SHA-256 de la fuente, perfil geométrico y alcance de la operación.

Copiar `mapa.json` a la carpeta privada de mapas, revisar las familias y completar sólo las asociaciones comprobadas. Mantener los IDs que trae el inventario. Ejemplo de estructura —los IDs son ilustrativos—:

```json
{
  "schemaVersion": 1,
  "parts": [
    {
      "partId": "part:ID_COMPONENTE_PROPIO",
      "componentId": "ID_COMPONENTE_PROPIO",
      "family": "vastago",
      "label": "Vástago",
      "groups": [
        {
          "zoneId": "v1:vastago:cromado",
          "photoIds": ["ID_FOTO_PROPIA_1", "ID_FOTO_PROPIA_2"]
        }
      ]
    }
  ]
}
```

Cada elemento de `parts` representa una instancia. Para dos cuerpos intermedios, conservar dos `partId` distintos con `family: "intermedio"`. Una familia desconocida queda con `family: null` y `groups: []` hasta revisarla. Una pieza fuera de las cinco familias requiere ampliar y validar el modelo; no escoger una familia incorrecta para ocultar el pendiente.

Después de revisar el mapa:

```powershell
node --max-old-space-size=192 harness/prepare-inspection.mjs --report ".local/entrada-inspecciones/informes/informe.json" --mapping ".local/entrada-inspecciones/mapas/mapa-revisado.json" --out ".local/exportaciones/2026-11-04/mi-informe/preparado"
```

Se agregan `informe-preparado.json` y `pendientes.json`. El primero conserva los datos originales y añade las asociaciones; el segundo enumera componentes sin familia, fotos sin zona y componentes sin fotos. Los textos, cotas, unidades, semáforos, recetas y puntos anteriores se conservan. Repetir el mapa sobre el contenido preparado no duplica grupos. Si un punto preparado ya tiene otras fotos, se requiere resolverlo en el editor.

El JSON sirve para revisión técnica por lotes. Para preparar y guardar un informe desde la app, usa el flujo de Componentes evaluados descrito arriba.

## Ejecución en Docker

Archivo: `harness/Dockerfile.inspection-setup`. Conserva las fuentes privadas fuera del contexto de construcción. Una vez iniciado Docker Desktop:

```powershell
docker build -f harness/Dockerfile.inspection-setup -t hpi-inspection-setup:r199 .
```

Ejemplo de inventario desde PowerShell, con rutas locales existentes:

```powershell
$informe = (Resolve-Path -LiteralPath '.local/entrada-inspecciones/informes/informe.json').Path
$salidas = (Resolve-Path -LiteralPath '.local/exportaciones/2026-11-04').Path
docker run --rm --network none --read-only --cpus 1 --memory 192m --mount "type=bind,source=$informe,target=/input/informe.json,readonly" --mount "type=bind,source=$salidas,target=/work/.local/exportaciones" hpi-inspection-setup:r199 --report /input/informe.json --out /work/.local/exportaciones/mi-informe/inventario
```

Para preparar con un mapa, añadir otro montaje de sólo lectura a `/input/mapa.json` y el argumento `--mapping /input/mapa.json`. Elegir una salida nueva. El contenedor no necesita red, secretos, base de datos ni puertos. **Construcción/ejecución Docker pendientes de verificar: el daemon estaba detenido el 04-11-2026.** La ejecución local sí fue comprobada.

## Ampliar la biblioteca de formas

La geometría específica actual sólo está disponible para el conjunto CAT 155-3653. Los demás conjuntos usan un esquema genérico identificado como aproximado. El selector depende de fabricante/número de conjunto, nunca de una OT de prueba.

Para una variante nueva de una familia existente: reunir fotos y manual/dibujo autorizado, registrar su procedencia y revisar `shared/cylinder-reference.ts`, los perfiles de `shared/inspection-studio.ts` y los detalles de `frontend/src/components/referenceMechanical.ts`. Comprobar montaje, corte, zonas y fallback genérico con pruebas antes de habilitarla. Un informe nuevo del mismo conjunto reutiliza esa variante sin escribir otra condición por OT.

Una familia totalmente nueva requiere además ampliar los tipos/validación, geometría, etiquetas, zonas y dibujo 2D. Hasta entonces, sus fotos y observaciones siguen disponibles y la pieza queda pendiente de geometría. No hay reconstrucción CAD automática a partir de fotos en este flujo.

## Comprobaciones de la herramienta local R199

- 37 pruebas de regresión pasan; dos raíces nuevas de tipos sin diagnósticos.
- OT 2323: 4 piezas, 12 fotos; reutiliza las 4 asociaciones manuales de QA anteriores, agrupadas en 3 zonas. Quedan 8 fotos sin asignación de zona.
- OT 2328: 4 piezas, 14 fotos; perfil genérico y todas sus zonas pendientes de asignación.
- OT 2333: 4 piezas representables, 14 fotos; accesorios pendientes de geometría y zonas pendientes.
- Doce cámaras de referencia validadas contra sus propios informes; se rechazan al intentar usarlas en otro informe. Fuentes originales iguales por SHA-256.

Son pruebas de CLI y dominio, sin nuevas comprobaciones de navegador, PostgreSQL o nube. Las vistas existentes de R198 conservan su validación anterior; este lote no la renueva.

## Validación en el editor R200

Las OT 2328 y 2333 se probaron en copias separadas de PostgreSQL. Ambas reabrieron en versión 2. La OT 2328 conservó dos grupos con tres fotos y la OT 2333 un grupo con dos fotos. Se comprobó el corte horizontal, la consulta de las fotos y la vuelta de 2D a 3D en el recorrido de prueba. El grupo de accesorios de 2333 quedó pendiente de familia.

Vista de QA en http://127.0.0.1:5192/. Este enlace usa copias desechables en Docker.
