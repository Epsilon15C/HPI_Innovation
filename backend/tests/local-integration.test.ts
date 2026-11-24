import { savedEvaluationDeleteChecks } from "./saved-evaluation-delete-checks.js";
import { jwtAuthChecks } from "./jwt-auth-checks.js";
import { overviewChecks } from "./overview-checks.js";
import { assessmentOverviewChecks } from "./assessment-overview-checks.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { writeFile, mkdir } from "node:fs/promises";
import { buildApp } from "../src/local/app.js";
import { pool, migrate } from "../src/local/store.js";
import { clientDeliveryChecks } from "./client-delivery-checks.js";
import { clientPortalChecks } from "./client-portal-checks.js";
import { clientWorkAssessmentChecks } from "./client-work-assessment-checks.js";
import { componentCatalogChecks } from "./component-catalog-checks.js";
import { machineCatalogChecks } from "./machine-catalog-checks.js";
test("PostgreSQL real · flujo de informes sin RAG", async (t) => {
  assert.ok(
    process.env.DATABASE_URL?.endsWith("/hpi_test"),
    "Usar únicamente la base aislada hpi_test",
  );
  const app = buildApp();
  try {
    await migrate();
    await overviewChecks(t, app);
    await assessmentOverviewChecks(t, app);
    await jwtAuthChecks(t);
    await clientDeliveryChecks(t, app);
    await clientPortalChecks(t);
    await clientWorkAssessmentChecks(t, app);
    await savedEvaluationDeleteChecks(t, app);
    const call = async (method: string, url: string, payload?: any) =>
      app.inject({ method: method as any, url: "/api/local" + url, payload });
    await t.test(
      "R40: ficha completa guardada en BD, idempotencia, conflicto y recuperación con fotos",
      async () => {
        const key = "saved-integration-" + randomUUID(),
          photo =
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l+0AAAAASUVORK5CYII=";
        const content = {
          id: key,
          ev: "EV de prueba aislada",
          ot: "OT compartida",
          cliente: "Cliente de prueba",
          fecha: "2026-10-19",
          componentesEvaluados: [],
          recepcionFoto: {
            id: "p",
            nombre: "p.png",
            dataUrl: photo,
            rotation: 90,
            naturalWidth: 1,
            naturalHeight: 1,
          },
          repuestos: [],
          trabajos: [],
          conclusiones: [],
          estado: "Borrador",
        };
        const first = await call("PUT", "/saved-evaluations/" + key, {
          expectedRevision: 0,
          content,
        });
        assert.equal(first.statusCode, 200);
        assert.equal(first.json().revision, 1);
        const again = await call("PUT", "/saved-evaluations/" + key, {
          expectedRevision: 0,
          content,
        });
        assert.equal(again.statusCode, 200);
        assert.equal(again.json().revision, 1);
        const edited = { ...content, cliente: "Cliente corregido" };
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + key, {
              expectedRevision: 1,
              content: edited,
            })
          ).json().revision,
          2,
        );
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + key, {
              expectedRevision: 1,
              content: { ...edited, cliente: "Obsoleto" },
            })
          ).statusCode,
          409,
        );
        const read = (await call("GET", "/saved-evaluations/" + key)).json();
        assert.equal(read.content.cliente, "Cliente corregido");
        assert.match(
          read.content.recepcionFoto.dataUrl,
          /^\/api\/local\/media\/[0-9a-f-]{36}$/,
        );
        const mediaFetch = await app.inject({
          method: "GET",
          url: read.content.recepcionFoto.dataUrl,
        });
        assert.equal(mediaFetch.statusCode, 200);
        assert.equal(
          "data:image/png;base64," + mediaFetch.rawPayload.toString("base64"),
          photo,
        );
        assert.equal(read.content.recepcionFoto.rotation, 90);
        assert.equal(read.content.recepcionFoto.naturalWidth, 1);
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + key, {
              expectedRevision: 2,
              content: {
                ...edited,
                recepcionFoto: { ...edited.recepcionFoto, rotation: 45 },
              },
            })
          ).statusCode,
          400,
        );
        const list = await call("GET", "/saved-evaluations");
        assert.equal(list.statusCode, 200);
        assert.ok(list.json().some((row: any) => row.id === key));
        assert.ok(!list.body.includes(photo));
        assert.equal(
          Number(
            (
              await pool.query(
                "SELECT count(*) n FROM local_hpi.saved_evaluation_versions WHERE id=$1",
                [key],
              )
            ).rows[0].n,
          ),
          2,
        );
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + key, {
              expectedRevision: 2,
              content: { ...edited, id: "otro" },
            })
          ).statusCode,
          400,
        );
      },
    );
    await t.test(
      "R107: puntos 3D se guardan con fotos propias, revisión y cierre; rechazar forma inválida/evidencia ajena",
      async () => {
        const id = "assembly-" + randomUUID(),
          photo =
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l+0AAAAASUVORK5CYII=";
        const assemblyView = {
          schemaVersion: 1,
          modelVersion: "basic-v1",
          parts: [
            {
              id: "piece1",
              componentId: "comp1",
              family: "camisa",
              label: "Camisa",
              offset: [0, 0, 0],
            },
          ],
          points: [
            {
              id: "point1",
              partId: "piece1",
              position: [0.5, 1, 0],
              photoIds: ["photo1"],
              observation: "No presenta corrosión.",
            },
          ],
        };
        const content = {
          id,
          ev: "EV QA 3D",
          ot: "OT QA 3D",
          cliente: "QA aislada",
          componentesEvaluados: [
            {
              id: "comp1",
              tipo: "Camisa",
              fotos: [{ id: "photo1", nombre: "1.png", dataUrl: photo }],
              comentario: "Texto original.",
              recomendacion: "",
            },
            {
              id: "comp2",
              tipo: "Camisa",
              fotos: [{ id: "photo2", nombre: "2.png", dataUrl: photo }],
              comentario: "Otra pieza.",
              recomendacion: "",
            },
          ],
          repuestos: [],
          trabajos: [],
          conclusiones: [],
          assemblyView,
        };
        const malformed = {
          ...content,
          assemblyView: {
            ...assemblyView,
            parts: [{ ...assemblyView.parts[0], offset: [0, 0, null] }],
          },
        };
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + id, {
              expectedRevision: 0,
              content: malformed,
            })
          ).statusCode,
          400,
        );
        const foreign = {
          ...content,
          assemblyView: {
            ...assemblyView,
            points: [{ ...assemblyView.points[0], photoIds: ["photo2"] }],
          },
        };
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + id, {
              expectedRevision: 0,
              content: foreign,
            })
          ).statusCode,
          400,
        );
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + id, {
              expectedRevision: 0,
              content,
            })
          ).statusCode,
          200,
        );
        assert.deepEqual(
          (await call("GET", "/saved-evaluations/" + id)).json().content
            .assemblyView,
          assemblyView,
        );
        const edited = {
          ...content,
          assemblyView: {
            ...assemblyView,
            parts: [{ ...assemblyView.parts[0], offset: [0, 1, 0] }],
          },
        };
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + id, {
              expectedRevision: 1,
              content: edited,
            })
          ).json().revision,
          2,
        );
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + id, {
              expectedRevision: 1,
              content,
            })
          ).statusCode,
          409,
        );
        assert.equal(
          (
            await call("POST", "/saved-evaluations/" + id + "/finalize", {
              expectedRevision: 2,
            })
          ).statusCode,
          200,
        );
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + id, {
              expectedRevision: 3,
              content,
            })
          ).statusCode,
          423,
        );
        assert.equal(
          (
            await pool.query(
              "SELECT content FROM local_hpi.saved_evaluation_versions WHERE id=$1 AND revision=1",
              [id],
            )
          ).rows[0].content.assemblyView.parts[0].offset[1],
          0,
        );
      },
    );
    await t.test(
      "R109/R110: recetas por punto/foto persisten completas, independientes y con revisión/cierre",
      async () => {
        const id = "point-views-" + randomUUID(),
          dataUrl =
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l+0AAAAASUVORK5CYII=",
          recipe = {
            version: 1,
            source: { id: "photo1", name: "camisa.png", rotation: 90 },
            roi: { x: 0.1, y: 0.2, width: 0.4, height: 0.5 },
            steps: [{ tool: "edges", amount: 0.8 }],
            edgeStyle: {
              mode: "isolated",
              color: "#00d9ff",
              background: "#101820",
              threshold: 0.25,
            },
          };
        const point = {
            id: "p1",
            partId: "piece1",
            position: [0.5, 1, 0],
            photoIds: ["photo1"],
            observation: "Nota",
            photoViews: [{ photoId: "photo1", recipe }],
          },
          other = {
            ...point,
            id: "p2",
            photoViews: [
              {
                photoId: "photo1",
                recipe: {
                  ...recipe,
                  roi: { x: 0, y: 0, width: 1, height: 1 },
                  steps: [
                    { tool: "local-contrast", amount: 0.4, radius: 12 },
                    { tool: "dark-marks", amount: 0.7, radius: 5, minArea: 12 },
                  ],
                  edgeStyle: { ...recipe.edgeStyle, mode: "outline" },
                },
              },
            ],
          };
        const content = {
          id,
          ev: "EV QA vistas",
          ot: "OT QA vistas",
          cliente: "QA aislada",
          componentesEvaluados: [
            {
              id: "comp1",
              tipo: "Camisa",
              fotos: [{ id: "photo1", nombre: "camisa.png", dataUrl }],
              comentario: "Original",
              recomendacion: "",
            },
          ],
          repuestos: [],
          trabajos: [],
          conclusiones: [],
          assemblyView: {
            schemaVersion: 1,
            modelVersion: "basic-v1",
            parts: [
              {
                id: "piece1",
                componentId: "comp1",
                family: "camisa",
                label: "Camisa",
                offset: [0, 0, 0],
              },
            ],
            points: [point, other],
          },
        };
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + id, {
              expectedRevision: 0,
              content,
            })
          ).statusCode,
          200,
        );
        assert.deepEqual(
          (await call("GET", "/saved-evaluations/" + id)).json().content
            .assemblyView,
          content.assemblyView,
        );
        for (const views of [
          [
            {
              photoId: "photo1",
              recipe: {
                ...recipe,
                edgeStyle: { ...recipe.edgeStyle, threshold: "0.25" },
              },
            },
          ],
          [
            {
              photoId: "photo1",
              recipe: {
                ...recipe,
                edgeStyle: { ...recipe.edgeStyle, color: "red" },
              },
            },
          ],
          [
            {
              photoId: "photo1",
              recipe: { ...recipe, source: { id: "another" } },
            },
          ],
          [{ photoId: "another", recipe }],
          point.photoViews.concat(point.photoViews),
        ]) {
          const bad = {
            ...content,
            assemblyView: {
              ...content.assemblyView,
              points: [{ ...point, photoViews: views }, other],
            },
          };
          assert.equal(
            (
              await call("PUT", "/saved-evaluations/" + id, {
                expectedRevision: 1,
                content: bad,
              })
            ).statusCode,
            400,
          );
        }
        const edited = {
          ...content,
          assemblyView: {
            ...content.assemblyView,
            points: [
              {
                ...point,
                photoViews: [
                  {
                    photoId: "photo1",
                    recipe: {
                      ...recipe,
                      edgeStyle: { ...recipe.edgeStyle, background: "#ffffff" },
                    },
                  },
                ],
              },
              other,
            ],
          },
        };
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + id, {
              expectedRevision: 1,
              content: edited,
            })
          ).json().revision,
          2,
        );
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + id, {
              expectedRevision: 1,
              content,
            })
          ).statusCode,
          409,
        );
        assert.deepEqual(
          (
            await pool.query(
              "SELECT content FROM local_hpi.saved_evaluation_versions WHERE id=$1 AND revision=1",
              [id],
            )
          ).rows[0].content.assemblyView.points[0].photoViews,
          point.photoViews,
        );
        assert.equal(
          (
            await call("POST", "/saved-evaluations/" + id + "/finalize", {
              expectedRevision: 2,
            })
          ).statusCode,
          200,
        );
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + id, {
              expectedRevision: 3,
              content,
            })
          ).statusCode,
          423,
        );
      },
    );
    await t.test(
      "R81/R82: guardar dos cuerpos intermedios conserva valores/unidades sin modificar la ficha de origen",
      async () => {
        const sourceId = "intermediate-source-" + randomUUID();
        const source = {
          id: sourceId,
          ot: "OT dimensional",
          cliente: "Cliente de prueba",
          componentesEvaluados: [],
          repuestos: [],
          trabajos: [],
          conclusiones: [],
        };
        const saved = await call("PUT", "/saved-evaluations/" + sourceId, {
          expectedRevision: 0,
          content: source,
        });
        assert.equal(saved.statusCode, 200, saved.body);
        const id = "intermediate-" + randomUUID(),
          content = {
            ...source,
            id,
            dimensiones: {
              "Cuerpo intermedio": { A: "0", B: "152,40", Dureza: "Por medir" },
              "Cuerpo intermedio 2": { A: "101.60", E: "Sin medir" },
            },
            dimensionUnits: {
              "Cuerpo intermedio": { A: "mm", "Espesor de Cr": "µm" },
              "Cuerpo intermedio 2": { A: "mm" },
            },
          };
        const receipt = await call("PUT", "/saved-evaluations/" + id, {
          expectedRevision: 0,
          content,
        });
        assert.equal(receipt.statusCode, 200);
        const read = (await call("GET", "/saved-evaluations/" + id)).json();
        assert.deepEqual(read.content, content);
        assert.deepEqual(
          (await call("GET", "/saved-evaluations/" + source.id)).json().content,
          source,
        );
        const changed = {
          ...content,
          dimensiones: {
            ...content.dimensiones,
            "Cuerpo intermedio": {
              ...content.dimensiones["Cuerpo intermedio"],
              A: "0,01",
            },
          },
        };
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + id, {
              expectedRevision: 1,
              content: changed,
            })
          ).statusCode,
          200,
        );
        const versions = (
          await call("GET", "/saved-evaluations/" + id + "/versions")
        ).json();
        assert.ok(versions.length >= 2);
        assert.equal(
          (await call("GET", "/saved-evaluations/" + id)).json().content
            .dimensiones["Cuerpo intermedio 2"].A,
          "101.60",
        );
      },
    );
    await t.test(
      "R47: finalizar bloquea escritura, reabrir permite editar y cada transición conserva versión",
      async () => {
        const key = "closed-" + randomUUID(),
          content = {
            id: key,
            ot: "OT cierre",
            cliente: "Cliente de prueba",
            componentesEvaluados: [],
            recepcionFoto: null,
            repuestos: [],
            trabajos: [],
            conclusiones: [],
            estado: "Borrador",
          };
        const saved = (
          await call("PUT", "/saved-evaluations/" + key, {
            expectedRevision: 0,
            content,
          })
        ).json();
        assert.equal(saved.editingStatus, "borrador");
        const closed = await call(
          "POST",
          "/saved-evaluations/" + key + "/finalize",
          { expectedRevision: 1 },
        );
        assert.equal(closed.statusCode, 200);
        assert.equal(closed.json().editingStatus, "finalizado");
        assert.equal(closed.json().revision, 2);
        assert.equal(
          (
            await call("POST", "/saved-evaluations/" + key + "/finalize", {
              expectedRevision: 1,
            })
          ).json().revision,
          2,
        );
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + key, {
              expectedRevision: 2,
              content: {
                ...content,
                cliente: "No escribir",
                savedEditingStatus: "borrador",
              },
            })
          ).statusCode,
          423,
        );
        const frozen = (await call("GET", "/saved-evaluations/" + key)).json();
        assert.deepEqual(frozen.content, content);
        assert.equal(frozen.editingStatus, "finalizado");
        assert.equal(
          (
            await call("POST", "/saved-evaluations/" + key + "/reopen", {
              expectedRevision: 1,
            })
          ).statusCode,
          409,
        );
        const reopened = (
          await call("POST", "/saved-evaluations/" + key + "/reopen", {
            expectedRevision: 2,
          })
        ).json();
        assert.equal(reopened.revision, 3);
        assert.equal(reopened.editingStatus, "borrador");
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + key, {
              expectedRevision: 3,
              content: { ...content, cliente: "Corrección permitida" },
            })
          ).json().revision,
          4,
        );
        assert.deepEqual(
          (
            await pool.query(
              "SELECT revision,editing_status FROM local_hpi.saved_evaluation_versions WHERE id=$1 ORDER BY revision",
              [key],
            )
          ).rows.map((r) => r.editing_status),
          ["borrador", "finalizado", "borrador", "borrador"],
        );
      },
    );
    await t.test(
      "R36: catálogo PostgreSQL, alta idempotente y conservación de valores al reiniciar el esquema",
      async () => {
        await pool.query(
          "INSERT INTO local_hpi.field_dictionary(kind,value,normalized,origin,source_ots) VALUES ('marca','Caterpillar','caterpillar','informes',ARRAY['2321'])",
        );
        const response = await call("GET", "/catalog");
        assert.equal(response.statusCode, 200);
        const entries = response.json();
        assert.ok(entries.length >= 1);
        assert.ok(
          entries.some(
            (row: any) =>
              row.kind === "marca" &&
              row.normalized === "caterpillar" &&
              row.sourceOts.includes("2321"),
          ),
        );
        const body = {
          kind: "modelo_componente",
          value: "MODELO DE PRUEBA CATÁLOGO",
          brand: "MARCA DE PRUEBA CATÁLOGO",
        };
        const added = await call("POST", "/catalog", body);
        assert.equal(added.statusCode, 200);
        const again = await call("POST", "/catalog", {
          ...body,
          value: " modelo de prueba catalogo ",
          brand: "marca de prueba catalogo",
        });
        assert.equal(again.json().id, added.json().id);
        await migrate();
        assert.ok(
          (await call("GET", "/catalog"))
            .json()
            .some((row: any) => row.id === added.json().id),
        );
        assert.equal(
          (await call("POST", "/catalog", { kind: "marca", value: "-" }))
            .statusCode,
          400,
        );
        assert.equal(
          (
            await call("POST", "/catalog", {
              kind: "inexistente",
              value: "No crear",
            })
          ).statusCode,
          400,
        );
      },
    );
    await t.test(
      "R50: cliente y contactos conservan su identidad y la ficha conserva el contacto usado",
      async () => {
        const id = randomUUID(),
          contact = {
            id: randomUUID(),
            name: "Contacto de prueba",
            email: "contacto@example.test",
            phone: "",
          };
        const data = {
          name: "Cliente de integración aislada",
          atencion: "Contacto Principal",
          ruc: "",
          address: "",
          contacts: [
            contact,
            {
              ...contact,
              id: randomUUID(),
              name: "Segundo contacto",
              email: "",
            },
          ],
        };
        const created = await call("PUT", "/customers/" + id, {
          expectedRevision: 0,
          data,
        });
        assert.equal(created.statusCode, 200);
        assert.equal(created.json().revision, 1);
        const simpleId = randomUUID();
        const simpleRes = await call("PUT", "/customers/" + simpleId, {
          expectedRevision: 0,
          data: {
            name: "CLIENTE SIN RUC",
            ruc: "",
            address: "",
            atencion: "  JHOJAN CASAS  ",
            contacts: [],
            extraField: "no-permitido",
          },
        });
        assert.equal(simpleRes.statusCode, 200);
        assert.equal(simpleRes.json().data.atencion, "JHOJAN CASAS");
        assert.equal("extraField" in simpleRes.json().data, false);
        assert.equal(
          (
            await call("PUT", "/customers/" + randomUUID(), {
              expectedRevision: 0,
              data: {
                name: "  cliente   sin ruc ",
                ruc: "",
                address: "",
                atencion: "jhoján casas",
                contacts: [],
              },
            })
          ).statusCode,
          409,
        );
        assert.equal(
          (
            await call("PUT", "/customers/" + randomUUID(), {
              expectedRevision: 0,
              data: {
                name: "-",
                ruc: "",
                address: "",
                atencion: "Juan Pérez",
                contacts: [],
              },
            })
          ).statusCode,
          400,
        );
        assert.equal(
          (
            await call("PUT", "/customers/" + randomUUID(), {
              expectedRevision: 0,
              data: {
                name: "CLIENTE SIN ATENCION",
                ruc: "",
                address: "",
                atencion: "",
                contacts: [],
              },
            })
          ).statusCode,
          400,
        );
        assert.equal(
          (
            await call("PUT", "/customers/" + id, {
              expectedRevision: 0,
              data: { ...data, address: "Obsoleto" },
            })
          ).statusCode,
          409,
        );
        assert.equal(
          (
            await call("PUT", "/customers/" + randomUUID(), {
              expectedRevision: 0,
              data: { ...data, ruc: "123" },
            })
          ).statusCode,
          400,
        );
        assert.equal(
          (
            await call("PUT", "/customers/" + randomUUID(), {
              expectedRevision: 0,
              data: {
                ...data,
                contacts: [{ ...contact, email: "incorrecto" }],
              },
            })
          ).statusCode,
          400,
        );
        const reportKey = "cliente-test-" + id,
          content = {
            id: reportKey,
            ev: "Snapshot aislado",
            ot: "002288-TEST",
            cliente: data.name,
            customerId: id,
            contactSnapshot: contact,
            componentesEvaluados: [],
            repuestos: [],
            trabajos: [],
            conclusiones: [],
          };
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + reportKey, {
              expectedRevision: 0,
              content,
            })
          ).statusCode,
          200,
        );
        const changed = {
          ...data,
          contacts: [{ ...contact, name: "Nombre cambiado en maestro" }],
        };
        assert.equal(
          (
            await call("PUT", "/customers/" + id, {
              expectedRevision: 1,
              data: changed,
            })
          ).statusCode,
          200,
        );
        assert.equal(
          (await call("GET", "/saved-evaluations/" + reportKey)).json().content
            .contactSnapshot.name,
          contact.name,
        );
        assert.equal(
          (
            await call(
              "POST",
              "/saved-evaluations/" + reportKey + "/finalize",
              { expectedRevision: 1 },
            )
          ).statusCode,
          200,
        );
        const versions = (
          await call("GET", "/saved-evaluations/" + reportKey + "/versions")
        ).json();
        assert.deepEqual(
          versions.map((v: any) => v.editingStatus),
          ["finalizado", "borrador"],
        );
      },
    );
    await t.test(
      "R55: gestión personalizable conserva campos, catálogo y revisiones sin módulo de equipos",
      async () => {
        const id = randomUUID(),
          data = {
            name: "Cliente de gestión aislada",
            atencion: "Ing. Prueba",
            ruc: "",
            address: "",
            contacts: [],
            notes: "Dato literal",
            customFields: [
              { label: "Referencia interna", value: "0007" },
              { label: "Ciclos", value: "0" },
            ],
          };
        const customer = await call("PUT", "/customers/" + id, {
          expectedRevision: 0,
          data,
        });
        assert.equal(customer.statusCode, 200, customer.body);
        assert.match(customer.json().code, /^CLI-\d{6,}$/);
        assert.equal((await call("GET", "/equipment")).statusCode, 404);
        assert.equal(
          (
            await call("PUT", "/equipment/" + randomUUID(), {
              expectedRevision: 0,
              data: { kind: "maquina", name: "Inactivo" },
            })
          ).statusCode,
          404,
        );
        const eqTable = await pool.query(
          "SELECT to_regclass('local_hpi.equipment') AS tbl",
        );
        assert.equal(eqTable.rows[0].tbl, null);
        const client = (await call("GET", "/customers"))
          .json()
          .find((r: any) => r.id === id);
        assert.deepEqual(client.data.customFields, data.customFields);
        assert.equal(client.data.notes, data.notes);
        const entry = (
          await call("POST", "/catalog", {
            kind: "marca",
            value: "Marca de gestión aislada",
          })
        ).json();
        assert.equal(entry.revision, 1);
        const corrected = await call("PUT", "/catalog/" + entry.id, {
          expectedRevision: entry.revision,
          value: "Marca corregida aislada",
          brand: "",
        });
        assert.equal(corrected.statusCode, 200, corrected.body);
        assert.equal(corrected.json().revision, 2);
        assert.equal(
          (
            await call("PUT", "/catalog/" + entry.id, {
              expectedRevision: 1,
              value: "Obsoleto",
              brand: "",
            })
          ).statusCode,
          409,
        );
      },
    );
    await t.test(
      "R56: códigos estables y archivos exactos, idempotentes e inmutables por versión",
      async () => {
        const key = "archivo-" + randomUUID(),
          content = {
            id: key,
            ot: "002288",
            cliente: "Cliente aislado",
            componentesEvaluados: [],
            repuestos: [],
            trabajos: [],
            conclusiones: [],
          };
        const saved = (
          await call("PUT", "/saved-evaluations/" + key, {
            expectedRevision: 0,
            content,
          })
        ).json();
        assert.match(saved.documentCode, /^INF-\d{6,}$/);
        const bytes = Buffer.from("%PDF-1.4\nArchivo de prueba aislada\n%%EOF"),
          body = {
            expectedRevision: 1,
            format: "pdf",
            base64: bytes.toString("base64"),
          };
        const archived = await call(
          "POST",
          "/saved-evaluations/" + key + "/files",
          body,
        );
        assert.equal(archived.statusCode, 200, archived.body);
        const file = archived.json();
        assert.match(file.code, /^ARC-\d{6,}$/);
        assert.equal(file.size, bytes.length);
        assert.equal(
          file.filename,
          `Informe_OT-002288_${saved.documentCode}_V1.pdf`,
        );
        assert.ok(!file.filename.includes(file.code));
        const again = (
          await call("POST", "/saved-evaluations/" + key + "/files", body)
        ).json();
        assert.equal(again.id, file.id);
        assert.equal(again.code, file.code);
        const downloaded = await call("GET", "/files/" + file.id);
        assert.equal(downloaded.statusCode, 200);
        assert.deepEqual(downloaded.rawPayload, bytes);
        assert.ok(
          downloaded.headers["content-disposition"]?.includes(file.filename),
        );
        const edited = (
          await call("PUT", "/saved-evaluations/" + key, {
            expectedRevision: 1,
            content: { ...content, cliente: "Cliente corregido" },
          })
        ).json();
        assert.equal(edited.documentCode, saved.documentCode);
        assert.equal(edited.revision, 2);
        assert.equal(
          (await call("POST", "/saved-evaluations/" + key + "/files", body))
            .statusCode,
          409,
        );
        assert.equal(
          (
            await call("POST", "/saved-evaluations/" + key + "/files", {
              ...body,
              expectedRevision: 2,
              base64: Buffer.from("No es PDF").toString("base64"),
            })
          ).statusCode,
          400,
        );
        const closed = (
          await call("POST", "/saved-evaluations/" + key + "/finalize", {
            expectedRevision: 2,
          })
        ).json();
        assert.equal(closed.documentCode, saved.documentCode);
        assert.equal(
          (
            await call("POST", "/saved-evaluations/" + key + "/files", {
              ...body,
              expectedRevision: 3,
            })
          ).statusCode,
          200,
        );
        const list = (
          await call("GET", "/saved-evaluations/" + key + "/files")
        ).json();
        assert.equal(list.length, 2);
        assert.ok(list.some((r: any) => r.id === file.id && r.revision === 1));
        assert.ok(!JSON.stringify(list).includes(body.base64));
        assert.deepEqual(
          (await call("GET", "/files/" + file.id)).rawPayload,
          bytes,
        );
        await assert.rejects(
          pool.query(
            "UPDATE local_hpi.report_files SET filename=$1 WHERE id=$2",
            ["otro.pdf", file.id],
          ),
          /inmutables/i,
        );
        const read = (await call("GET", "/saved-evaluations/" + key)).json();
        assert.deepEqual(read.content, {
          ...content,
          cliente: "Cliente corregido",
        });
        assert.equal(read.revision, 3);
        assert.equal(read.editingStatus, "finalizado");
        const another = (
          await call("PUT", "/saved-evaluations/otro-" + key, {
            expectedRevision: 0,
            content: { ...content, id: "otro-" + key },
          })
        ).json();
        assert.notEqual(another.documentCode, saved.documentCode);
      },
    );
    await t.test(
      "R56: nombres sencillos para archivos antiguos, duplicados y versiones conservadas",
      async () => {
        const key = "nombre-" + randomUUID(),
          content = {
            id: key,
            ot: "2321",
            cliente: "Cliente aislado",
            componentesEvaluados: [],
            repuestos: [],
            trabajos: [],
            conclusiones: [],
          };
        const saved = (
            await call("PUT", "/saved-evaluations/" + key, {
              expectedRevision: 0,
              content,
            })
          ).json(),
          bytes = Buffer.from("%PDF-1.4\nAntiguo\n%%EOF");
        const oldName = `HPI_${saved.documentCode}_OT-2321_EV-2324_V0001_ARC-000999.pdf`,
          hash = createHash("sha256").update(bytes).digest("hex");
        const old = (
          await pool.query(
            "INSERT INTO local_hpi.report_files(report_id,revision,format,filename,sha256,size,bytes) VALUES($1,1,$2,$3,$4,$5,$6) RETURNING id",
            [key, "pdf", oldName, hash, bytes.length, bytes],
          )
        ).rows[0];
        const list = (
          await call("GET", "/saved-evaluations/" + key + "/files")
        ).json();
        assert.equal(list[0].filename, `Informe_OT-2321_${saved.documentCode}_V1.pdf`);
        const same = (
          await call("POST", "/saved-evaluations/" + key + "/files", {
            expectedRevision: 1,
            format: "pdf",
            base64: bytes.toString("base64"),
          })
        ).json();
        assert.equal(same.id, old.id);
        assert.equal(same.filename, list[0].filename);
        const otherBytes = Buffer.from("%PDF-1.4\nOtra descarga\n%%EOF"),
          body = {
            expectedRevision: 1,
            format: "pdf",
            base64: otherBytes.toString("base64"),
          };
        const second = (
          await call("POST", "/saved-evaluations/" + key + "/files", body)
        ).json();
        assert.equal(second.filename, `Informe_OT-2321_${saved.documentCode}_V1 (2).pdf`);
        assert.equal(
          (
            await call("POST", "/saved-evaluations/" + key + "/files", body)
          ).json().filename,
          second.filename,
        );
        await call("PUT", "/saved-evaluations/" + key, {
          expectedRevision: 1,
          content: { ...content, ot: "002288" },
        });
        const later = (
          await call("POST", "/saved-evaluations/" + key + "/files", {
            ...body,
            expectedRevision: 2,
          })
        ).json();
        assert.equal(later.filename, `Informe_OT-002288_${saved.documentCode}_V2.pdf`);
        const download = await call("GET", "/files/" + old.id);
        assert.deepEqual(download.rawPayload, bytes);
        assert.ok(
          download.headers["content-disposition"]?.includes(list[0].filename),
        );
        assert.equal(
          (
            await pool.query(
              "SELECT filename FROM local_hpi.report_files WHERE id=$1",
              [old.id],
            )
          ).rows[0].filename,
          oldName,
        );
      },
    );
    await t.test(
      "R20: recursos del formato privados y acotados; lectura no altera la fuente",
      async () => {
        const directory = process.env.DATA_DIR + "/original-preview";
        await mkdir(directory, { recursive: true });
        const manifest = {
          schemaVersion: 1,
          template: "HPI-OP-F004-01",
          sourceSha256: "prueba",
          content: { cliente: "Cliente de prueba" },
        };
        await writeFile(directory + "/manifest.json", JSON.stringify(manifest));
        const png = Buffer.from("89504e470d0a1a0a", "hex");
        await writeFile(directory + "/header.png", png);
        assert.deepEqual(
          (await call("GET", "/report-template/ot2321")).json(),
          manifest,
        );
        const jpeg = Buffer.from("ffd8ffd9", "hex");
        await writeFile(directory + "/diagram-intermedio.jpeg", jpeg);
        const intermediate = await call(
          "GET",
          "/report-template/ot2321/assets/diagram-intermedio.jpeg",
        );
        assert.equal(intermediate.statusCode, 200);
        assert.match(intermediate.headers["content-type"] || "", /image\/jpeg/);
        assert.deepEqual(intermediate.rawPayload, jpeg);
        const response = await call(
          "GET",
          "/report-template/ot2321/assets/header.png",
        );
        assert.equal(response.statusCode, 200);
        assert.deepEqual(response.rawPayload, png);
        assert.equal(
          (await call("GET", "/report-template/ot2321/assets/manifest.json"))
            .statusCode,
          400,
        );
        assert.deepEqual(
          (await call("GET", "/report-template/ot2321")).json(),
          manifest,
        );
      },
    );
    await t.test("Salud de PostgreSQL y rutas retiradas", async () => {
      const health = await call("GET", "/health");
      assert.equal(health.statusCode, 200, health.body);
      assert.equal(health.json().database, "connected");
      assert.equal(health.json().ai, "disabled");
      for (const route of ["/reports", "/work-orders", "/rag/status"]) {
        assert.equal((await call("GET", route)).statusCode, 404, route);
      }
      assert.equal((await call("POST", "/work-classification/runs", {})).statusCode, 404);
      assert.deepEqual((await call("GET", "/text-library")).json(), []);
    });
    await componentCatalogChecks(t, call);
    await machineCatalogChecks(t, call);
  } finally {
    await app.close();
    await pool.end();
  }
});
