import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  filterMachineCatalog,
  machinePatch,
  machineSubtitle,
  type MachineCatalogItem,
} from "../../shared/machine-catalog.js";

export async function machineCatalogChecks(
  t: any,
  call: (method: string, url: string, payload?: any) => Promise<any>,
) {
  await t.test(
    "Catálogo de equipos: alta, edición, marca/modelo obligatorios, duplicados, bloqueo optimista y filtro",
    async () => {
      const id = randomUUID();
      const created = await call("PUT", "/machine-catalog/" + id, {
        expectedRevision: 0,
        data: {
          descripcion: "  CAMIÓN   TOLVA  ",
          marca: "CATERPILLAR",
          modelo: "777D",
        },
      });
      assert.equal(created.statusCode, 200, created.body);
      const item = created.json() as MachineCatalogItem;
      assert.equal(item.id, id);
      assert.equal(item.revision, 1);
      assert.match(item.code || "", /^EQP-\d+$/);
      assert.deepEqual(item.data, {
        descripcion: "CAMIÓN TOLVA",
        marca: "CATERPILLAR",
        modelo: "777D",
      });

      const dup = await call("PUT", "/machine-catalog/" + randomUUID(), {
        expectedRevision: 0,
        data: {
          descripcion: "camion tolva",
          marca: "caterpillar",
          modelo: "777d",
        },
      });
      assert.equal(dup.statusCode, 409);

      const missingMarca = await call("PUT", "/machine-catalog/" + randomUUID(), {
        expectedRevision: 0,
        data: {
          descripcion: "EXCAVADORA",
          marca: "",
          modelo: "320D",
        },
      });
      assert.equal(missingMarca.statusCode, 400);

      const invalidMarca = await call("PUT", "/machine-catalog/" + randomUUID(), {
        expectedRevision: 0,
        data: {
          descripcion: "EXCAVADORA",
          marca: "-",
          modelo: "320D",
        },
      });
      assert.equal(invalidMarca.statusCode, 400);

      const missingModelo = await call("PUT", "/machine-catalog/" + randomUUID(), {
        expectedRevision: 0,
        data: {
          descripcion: "EXCAVADORA",
          marca: "CATERPILLAR",
          modelo: "",
        },
      });
      assert.equal(missingModelo.statusCode, 400);

      const extraFields = await call("PUT", "/machine-catalog/" + randomUUID(), {
        expectedRevision: 0,
        data: {
          descripcion: "CARGADOR FRONTAL",
          marca: "KOMATSU",
          modelo: "WA380",
          maquinaSerie: "CH-123",
          horometro: "4500",
        },
      });
      assert.equal(extraFields.statusCode, 200);
      assert.equal("maquinaSerie" in extraFields.json().data, false);
      assert.equal("horometro" in extraFields.json().data, false);

      const stale = await call("PUT", "/machine-catalog/" + id, {
        expectedRevision: 99,
        data: {
          descripcion: "CAMIÓN TOLVA",
          marca: "CATERPILLAR",
          modelo: "777F",
        },
      });
      assert.equal(stale.statusCode, 409);

      const updated = await call("PUT", "/machine-catalog/" + id, {
        expectedRevision: 1,
        data: {
          descripcion: "CAMIÓN TOLVA",
          marca: "CATERPILLAR",
          modelo: "777F",
        },
      });
      assert.equal(updated.statusCode, 200);
      assert.equal(updated.json().revision, 2);
      assert.equal(updated.json().data.modelo, "777F");

      const listRes = await call("GET", "/machine-catalog");
      assert.equal(listRes.statusCode, 200);
      const list = listRes.json() as MachineCatalogItem[];
      assert.ok(list.some((entry) => entry.id === id));

      assert.equal(machineSubtitle(item.data), "CATERPILLAR · 777D");
      assert.deepEqual(machinePatch(item.data), {
        maquinaDescripcion: "CAMIÓN TOLVA",
        maquinaMarca: "CATERPILLAR",
        maquinaModelo: "777D",
      });
      assert.equal(filterMachineCatalog(list, "komatsu wa380").length, 1);
      assert.equal(filterMachineCatalog(list, "777f").length, 1);
    },
  );
}
