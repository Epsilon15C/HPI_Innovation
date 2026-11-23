import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  componentPatch,
  componentSubtitle,
  filterComponentCatalog,
  type HydraulicComponent,
} from "../../shared/component-catalog.js";

export async function componentCatalogChecks(
  t: any,
  call: (method: string, url: string, payload?: any) => Promise<any>,
) {
  await t.test(
    "Catálogo de componentes hidráulicos: alta, edición, duplicados, filtro y exclusión de serie/tipo",
    async () => {
      const id = randomUUID();
      const created = await call("PUT", "/component-catalog/" + id, {
        expectedRevision: 0,
        data: {
          descripcion: "  CILINDRO HIDRAULICO  ",
          marca: "CATERPILLAR",
          modelo: "J5",
          parte: "345234",
          aplicacion: "Volteo",
        },
      });
      assert.equal(created.statusCode, 200, created.body);
      const item = created.json() as HydraulicComponent;
      assert.equal(item.id, id);
      assert.equal(item.revision, 1);
      assert.match(item.code || "", /^CMP-\d+$/);
      assert.deepEqual(item.data, {
        descripcion: "CILINDRO HIDRAULICO",
        marca: "CATERPILLAR",
        modelo: "J5",
        parte: "345234",
        aplicacion: "Volteo",
      });

      const dup = await call("PUT", "/component-catalog/" + randomUUID(), {
        expectedRevision: 0,
        data: {
          descripcion: "cilindro   hidráulico",
          marca: "caterpillar",
          modelo: "j5",
          parte: "345234",
          aplicacion: "volteo",
        },
      });
      assert.equal(dup.statusCode, 409);

      const extraSerie = await call("PUT", "/component-catalog/" + randomUUID(), {
        expectedRevision: 0,
        data: {
          descripcion: "CILINDRO HIDRAULICO",
          marca: "KOMATSU",
          modelo: "K1",
          parte: "111",
          aplicacion: "Levante",
          serie: "SN-999",
        },
      });
      assert.equal(extraSerie.statusCode, 200);
      assert.equal("serie" in extraSerie.json().data, false);

      const extraTipo = await call("PUT", "/component-catalog/" + randomUUID(), {
        expectedRevision: 0,
        data: {
          descripcion: "CILINDRO HIDRAULICO",
          marca: "KOMATSU",
          modelo: "K2",
          parte: "111",
          aplicacion: "Levante",
          tipoCilindro: "Cilindro hidráulico simple",
        },
      });
      assert.equal(extraTipo.statusCode, 200);
      assert.equal("tipoCilindro" in extraTipo.json().data, false);

      const emptyDesc = await call("PUT", "/component-catalog/" + randomUUID(), {
        expectedRevision: 0,
        data: {
          descripcion: "-",
          marca: "KOMATSU",
          modelo: "K3",
          parte: "123",
          aplicacion: "Levante",
        },
      });
      assert.equal(emptyDesc.statusCode, 400);

      const emptyField = await call("PUT", "/component-catalog/" + randomUUID(), {
        expectedRevision: 0,
        data: {
          descripcion: "CILINDRO HIDRAULICO",
          marca: "KOMATSU",
          modelo: "K3",
          parte: "123",
          aplicacion: "",
        },
      });
      assert.equal(emptyField.statusCode, 400);

      const stale = await call("PUT", "/component-catalog/" + id, {
        expectedRevision: 99,
        data: {
          descripcion: "CILINDRO HIDRAULICO",
          marca: "CATERPILLAR",
          modelo: "J5",
          parte: "345234",
          aplicacion: "Volteo pesado",
        },
      });
      assert.equal(stale.statusCode, 409);

      const updated = await call("PUT", "/component-catalog/" + id, {
        expectedRevision: 1,
        data: {
          descripcion: "CILINDRO HIDRAULICO",
          marca: "CATERPILLAR",
          modelo: "J5",
          parte: "345234",
          aplicacion: "Volteo pesado",
        },
      });
      assert.equal(updated.statusCode, 200);
      const updatedItem = updated.json() as HydraulicComponent;
      assert.equal(updatedItem.revision, 2);
      assert.equal(updatedItem.data.aplicacion, "Volteo pesado");

      const listRes = await call("GET", "/component-catalog");
      assert.equal(listRes.statusCode, 200);
      const list = listRes.json() as HydraulicComponent[];
      const found = list.find((entry) => entry.id === id);
      assert.ok(found);
      assert.equal(
        componentSubtitle(found.data),
        "CATERPILLAR · J5 · N/P 345234 · Volteo pesado",
      );
      assert.equal(filterComponentCatalog(list, "cilindro j5").length, 1);
      assert.equal(filterComponentCatalog(list, "caterpillar volteo").length, 1);
      assert.equal(filterComponentCatalog(list, "noexiste").length, 0);

      const patch = componentPatch(found.data) as Record<string, unknown>;
      assert.deepEqual(Object.keys(patch).sort(), [
        "aplicacion",
        "descripcion",
        "marca",
        "modelo",
        "parte",
      ]);
      assert.equal("serie" in patch, false);
      assert.equal("tipoCilindro" in patch, false);
    },
  );
}
