import { savedEvaluationDeleteChecks } from "./saved-evaluation-delete-checks.js";
import { jwtAuthChecks } from "./jwt-auth-checks.js";
import { generationGuardChecks } from "./generation-guard-checks.js";
import { corpusScopeChecks } from "./corpus-scope-checks.js";
import { corpusCoverageChecks } from "./corpus-coverage-checks.js";
import { originLinkChecks } from "./origin-link-checks.js";
import { candidateEligibilityChecks } from "./candidate-eligibility-checks.js";
import { regionScopeChecks } from "./region-scope-checks.js";
import { vocabularyAdminChecks } from "./vocabulary-admin-checks.js";
import { workIntentChecks } from "./work-intent-checks.js";
import { pieceScopeChecks } from "./piece-scope-checks.js";
import { retrievalDatasetChecks } from "./retrieval-dataset-checks.js";
import { ragReplayChecks } from "./rag-replay-checks.js";
import { ragLongQueryChecks } from "./rag-long-query-checks.js";
import { ragRelevanceChecks } from "./rag-relevance-checks.js";
import { workClassificationChecks } from "./work-classification-checks.js";
import { decisionSafetyChecks } from "./decision-safety-checks.js";
import { ragContextChecks } from "./rag-context-checks.js";
import { classificationEditChecks } from "./classification-edit-checks.js";
import { decisionEvaluationChecks } from "./decision-evaluation-checks.js";
import { decisionDatasetChecks } from "./decision-dataset-checks.js";
import { ragProposalChecks } from "./rag-proposal-checks.js";
import { textGuardApiChecks } from "./text-guard-api-checks.js";
import { overviewChecks } from "./overview-checks.js";
import { assessmentOverviewChecks } from "./assessment-overview-checks.js";
import { ragOriginChecks } from "./rag-origin-checks.js";
import { workAssistanceChecks } from "./work-assistance-checks.js";
import { conclusionAssistanceChecks } from "./conclusion-assistance-checks.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { writeFile, mkdir } from "node:fs/promises";
import { buildApp } from "../src/local/app.js";
import { pool, migrate, seed } from "../src/local/store.js";
import { snapshotHash } from "../src/local/domain.js";
import { transaction } from "../src/local/store.js";
import { storeSource, textHash } from "../src/local/rag-data.js";
import { processNextRagJob } from "../src/local/rag-jobs.js";
import { applyRagResult } from "../../frontend/src/utils/ragSuggestions.js";
import { supplierOfferChecks } from "./supplier-offer-checks.js";
import { purchaseOrderLinkChecks } from "./purchase-order-link-checks.js";
import { clientDeliveryChecks } from "./client-delivery-checks.js";
import { clientPortalChecks } from "./client-portal-checks.js";
import { clientWorkAssessmentChecks } from "./client-work-assessment-checks.js";
test("PostgreSQL real · flujo azul y corpus verde", async (t) => {
  assert.ok(
    process.env.DATABASE_URL?.endsWith("/hpi_test"),
    "Usar únicamente la base aislada hpi_test",
  );
  const app = buildApp();
  try {
    await migrate();
    await seed("/data/seed.json");
    await overviewChecks(t, app);
    await assessmentOverviewChecks(t, app);
    await jwtAuthChecks(t);
    await clientDeliveryChecks(t, app);
    await clientPortalChecks(t);
    await clientWorkAssessmentChecks(t, app);
    await savedEvaluationDeleteChecks(t, app);
    await workClassificationChecks(t);
    await t.test(
      "R125: clasificación semántica disponible para informes nuevos",
      async () => {
        const r = await app.inject({
          method: "POST",
          url: "/api/local/work-classification/runs",
          payload: {
            reportId: "new-semantic-report",
            components: [],
            points: [],
          },
        });
        assert.equal(r.statusCode, 200);
      },
    );
    const call = async (method: string, url: string, payload?: any) =>
      app.inject({ method: method as any, url: "/api/local" + url, payload });
    const purchaseFixture = async () => {
      const id = "purchase-source-" + randomUUID(),
        content = {
          id,
          ev: "EV QA aislada",
          ot: "OT QA",
          cliente: "Cliente QA",
          componentesEvaluados: [],
          repuestos: [
            { item: 1, np: "MISMO", descripcion: "Sello A", cantidad: "0" },
            { item: 2, np: "MISMO", descripcion: "Sello B", cantidad: "" },
            {
              item: 3,
              np: "X",
              descripcion: "Retén",
              cantidad: "2,50 por confirmar",
            },
          ],
          trabajos: [],
          conclusiones: [],
        };
      const receipt = await call("PUT", "/saved-evaluations/" + id, {
        expectedRevision: 0,
        content,
      });
      assert.equal(receipt.statusCode, 200);
      return {
        id,
        content,
        body: { draftKey: randomUUID(), reportId: id, reportRevision: 1 },
      };
    };
    await supplierOfferChecks(t, call, purchaseFixture);
    await t.test(
      "R67: solicitud idempotente, filas repetidas y cantidades literales sin modificar informe",
      async () => {
        const source = await purchaseFixture();
        const responses = await Promise.all([
          call("POST", "/purchase-requests", source.body),
          call("POST", "/purchase-requests", source.body),
        ]);
        assert.deepEqual(responses.map((r) => r.statusCode).sort(), [200, 201]);
        const a = responses[0].json(),
          b = responses[1].json();
        assert.equal(a.id, b.id);
        assert.match(a.code, /^SOL-\d+$/);
        assert.equal(a.source.reportId, source.id);
        assert.equal(a.source.revision, 1);
        assert.equal(a.source.sha256, snapshotHash(source.content));
        assert.deepEqual(
          a.data.items.map((r: any) => r.quantity),
          ["0", "", "2,50 por confirmar"],
        );
        assert.equal(new Set(a.data.items.map((r: any) => r.id)).size, 3);
        assert.equal(a.data.items[0].np, a.data.items[1].np);
        assert.equal(a.data.items[0].unit, "");
        assert.equal(a.data.items[0].origin.rowIndex, 0);
        assert.deepEqual(
          (await call("GET", "/saved-evaluations/" + source.id)).json().content,
          source.content,
        );
        const modified = { ...source.content, repuestos: [] };
        await call("PUT", "/saved-evaluations/" + source.id, {
          expectedRevision: 1,
          content: modified,
        });
        assert.equal(
          (await call("GET", "/purchase-requests/" + a.id)).json().data.items
            .length,
          3,
        );
        assert.equal(
          (await call("POST", "/purchase-requests", source.body)).json().id,
          a.id,
        );
      },
    );
    await t.test(
      "R68: edición CAS, guardado idéntico e historial inmutable; alta manual sin fuente inventada",
      async () => {
        const first = await call("POST", "/purchase-requests", {
          draftKey: randomUUID(),
          reportId: null,
          reportRevision: null,
          manual: { ot: "", cliente: "", title: "QA manual" },
        });
        assert.equal(first.statusCode, 201);
        const a = first.json(),
          data = {
            ...a.data,
            notes: "Nota de revisión",
            items: [
              {
                id: randomUUID(),
                np: "",
                description: "Pieza manual",
                quantity: "",
                unit: "",
                preference: "sin_definir",
              },
            ],
          };
        assert.equal(a.source.kind, "manual");
        assert.equal(a.source.reportId, null);
        const edit = await call("PUT", "/purchase-requests/" + a.id, {
          expectedRevision: 1,
          data,
        });
        assert.equal(edit.statusCode, 200);
        assert.equal(edit.json().revision, 2);
        const same = await call("PUT", "/purchase-requests/" + a.id, {
          expectedRevision: 1,
          data,
        });
        assert.equal(same.statusCode, 409);
        assert.equal(
          (
            await call("PUT", "/purchase-requests/" + a.id, {
              expectedRevision: 2,
              data,
            })
          ).json().revision,
          2,
        );
        assert.equal(
          (
            await call("PUT", "/purchase-requests/" + a.id, {
              expectedRevision: 2,
              data: { ...data, items: [...data.items, ...data.items] },
            })
          ).statusCode,
          400,
        );
        const versions = (
          await call("GET", "/purchase-requests/" + a.id + "/versions")
        ).json();
        assert.equal(versions.length, 2);
        assert.equal(
          versions.find((v: any) => v.revision === 1).data.notes,
          "",
        );
        assert.equal(
          versions.find((v: any) => v.revision === 2).data.notes,
          "Nota de revisión",
        );
        await assert.rejects(
          pool.query(
            "UPDATE local_hpi.purchase_request_versions SET data=$1 WHERE id=$2 AND revision=1",
            ["{}", a.id],
          ),
          /inmutables/i,
        );
      },
    );
    await t.test(
      "R67/R68: origen obsoleto/inexistente, reutilización de clave y procedencia alterada rechazados",
      async () => {
        const source = await purchaseFixture();
        assert.equal(
          (
            await call("POST", "/purchase-requests", {
              ...source.body,
              reportRevision: 99,
            })
          ).statusCode,
          409,
        );
        assert.equal(
          (
            await call("POST", "/purchase-requests", {
              ...source.body,
              reportId: "inexistente",
            })
          ).statusCode,
          404,
        );
        const first = await call("POST", "/purchase-requests", source.body);
        assert.equal(first.statusCode, 201);
        assert.equal(
          (
            await call("POST", "/purchase-requests", {
              ...source.body,
              reportRevision: 2,
            })
          ).statusCode,
          409,
        );
        const a = first.json(),
          bad = {
            ...a.data,
            items: a.data.items.map((line: any) => ({
              ...line,
              origin: { rowIndex: 999 },
            })),
          };
        assert.equal(
          (
            await call("PUT", "/purchase-requests/" + a.id, {
              expectedRevision: 1,
              data: bad,
            })
          ).statusCode,
          400,
        );
        assert.equal(
          (await call("GET", "/purchase-requests/" + a.id)).json().revision,
          1,
        );
        assert.equal(
          (await call("GET", "/purchase-requests/" + randomUUID())).statusCode,
          404,
        );
      },
    );
    await t.test(
      "R68: fallo al archivar revierte creación y edición del requerimiento",
      async () => {
        const idKey = randomUUID();
        await pool.query(
          "CREATE OR REPLACE FUNCTION local_hpi.purchase_qa_reject() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.data->>'title'='QA rechazo transaccional' THEN RAISE EXCEPTION 'QA archivo rechazado'; END IF; RETURN NEW; END $$; CREATE TRIGGER purchase_qa_reject BEFORE INSERT ON local_hpi.purchase_request_versions FOR EACH ROW EXECUTE FUNCTION local_hpi.purchase_qa_reject()",
        );
        try {
          assert.equal(
            (
              await call("POST", "/purchase-requests", {
                draftKey: idKey,
                reportId: null,
                reportRevision: null,
                manual: {
                  ot: "",
                  cliente: "",
                  title: "QA rechazo transaccional",
                },
              })
            ).statusCode,
            500,
          );
          assert.equal(
            (
              await pool.query(
                "SELECT id FROM local_hpi.purchase_requests WHERE draft_key=$1",
                [idKey],
              )
            ).rowCount,
            0,
          );
          const created = (
            await call("POST", "/purchase-requests", {
              draftKey: idKey,
              reportId: null,
              reportRevision: null,
              manual: { ot: "", cliente: "", title: "QA inicial" },
            })
          ).json();
          assert.equal(
            (
              await call("PUT", "/purchase-requests/" + created.id, {
                expectedRevision: 1,
                data: {
                  title: "QA rechazo transaccional",
                  notes: "",
                  items: [],
                },
              })
            ).statusCode,
            500,
          );
          const unchanged = (
            await call("GET", "/purchase-requests/" + created.id)
          ).json();
          assert.equal(unchanged.revision, 1);
          assert.equal(unchanged.data.title, "QA inicial");
        } finally {
          await pool.query(
            "DROP TRIGGER purchase_qa_reject ON local_hpi.purchase_request_versions; DROP FUNCTION local_hpi.purchase_qa_reject()",
          );
        }
      },
    );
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
        assert.equal(read.content.recepcionFoto.dataUrl, photo);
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
      "R81/R82: guardar dos cuerpos intermedios conserva valores/unidades sin asignar cotización ni modificar origen",
      async () => {
        const source = await purchaseFixture(),
          id = "intermediate-" + randomUUID(),
          content = {
            ...source.content,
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
        const before = (
          await pool.query(
            "SELECT count(*)::int n FROM local_hpi.quotation_numbers",
          )
        ).rows[0].n;
        const receipt = await call("PUT", "/saved-evaluations/" + id, {
          expectedRevision: 0,
          content,
        });
        assert.equal(receipt.statusCode, 200);
        const read = (await call("GET", "/saved-evaluations/" + id)).json();
        assert.deepEqual(read.content, content);
        assert.deepEqual(
          (await call("GET", "/saved-evaluations/" + source.id)).json().content,
          source.content,
        );
        assert.equal(
          (
            await pool.query(
              "SELECT count(*)::int n FROM local_hpi.quotation_numbers",
            )
          ).rows[0].n,
          before,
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
      "R45: textos frecuentes desde PostgreSQL conservan contenido y referencias al corpus",
      async () => {
        const response = await call("GET", "/text-library");
        assert.equal(response.statusCode, 200);
        const entries = response.json();
        assert.ok(entries.length > 10);
        assert.ok(
          entries.some(
            (e: any) =>
              e.kind === "recomendacion" &&
              e.text.toLowerCase().includes("limpieza general"),
          ),
        );
        for (const entry of entries) {
          assert.ok(entry.sources.length);
          assert.equal(entry.occurrences, entry.sources.length);
          assert.ok(entry.text.length <= 500);
          const source = entry.sources[0];
          assert.ok(
            (
              await pool.query(
                "SELECT id FROM local_hpi.corpus_chunks WHERE id=$1 AND source_id=$2 AND page=$3",
                [source.chunkId, source.sourceId, source.page],
              )
            ).rowCount,
          );
        }
      },
    );
    await t.test(
      "R47: finalizar bloquea escritura, reabrir permite editar y cada transición conserva versión",
      async () => {
        const key = "closed-" + randomUUID(),
          content = {
            id: key,
            ev: "Caso de cierre aislado",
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
      "R36: catálogo real, alta idempotente y conservación de valores manuales al recargar semilla",
      async () => {
        const response = await call("GET", "/catalog");
        assert.equal(response.statusCode, 200);
        const entries = response.json();
        assert.ok(entries.length > 10);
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
        await seed("/data/seed.json");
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
      "R29: cotización atómica, correlativa e idempotente incluso con llamadas concurrentes",
      async () => {
        const reportKey = randomUUID(),
          requests = await Promise.all(
            Array.from({ length: 4 }, () =>
              call("POST", "/quotation-numbers", { reportKey }),
            ),
          );
        assert.ok(requests.every((r) => r.statusCode === 200));
        const first = requests[0].json();
        assert.match(first.label, /^COT-\d{6,}$/);
        assert.equal(new Set(requests.map((r) => r.json().label)).size, 1);
        const next = await call("POST", "/quotation-numbers", {
          reportKey: randomUUID(),
        });
        assert.equal(next.statusCode, 200);
        assert.ok(Number(next.json().number) > Number(first.number));
        assert.equal(
          (await call("POST", "/quotation-numbers", { reportKey })).json()
            .label,
          first.label,
        );
      },
    );
    await t.test(
      "R27: maestro OT real, cabecera y recarga idempotente sin sobrescribir nombre",
      async () => {
        const result = await call("GET", "/work-orders");
        assert.equal(result.statusCode, 200);
        const rows = result.json();
        assert.equal(rows.length, 43);
        assert.equal(new Set(rows.map((r: any) => r.code)).size, 43);
        const row = rows.find((r: any) => r.code === "2321");
        assert.ok(row.id);
        assert.equal(row.origin, "informes_historicos");
        assert.equal(row.reviewStatus, "pendiente_revision");
        assert.ok(row.header.cliente);
        assert.ok(row.header.descripcion);
        assert.match(row.header.fecha, /^2026-/);
        await pool.query(
          "UPDATE local_hpi.work_orders SET name=$1,name_generated=false WHERE id=$2",
          ["Nombre corregido de prueba", row.id],
        );
        await seed("/data/seed.json");
        const reloaded = (await call("GET", "/work-orders"))
          .json()
          .find((r: any) => r.id === row.id);
        assert.equal(reloaded.name, "Nombre corregido de prueba");
        assert.equal(reloaded.nameGenerated, false);
      },
    );
    await t.test(
      "R50/R51/R52: cliente mínimo, contactos, OT boletines y cotización conservan identidad y revisión",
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
        const ot = await call("POST", "/work-orders", {
          code: "002288-TEST",
          name: "Boletín de integración",
          customerId: id,
          header: { cliente: data.name, descripcion: "Componente de prueba" },
        });
        assert.equal(ot.statusCode, 201);
        const key = ot.json().id,
          bulletins = [
            {
              number: "009276",
              date: "2026-09-08",
              component: "Componente de prueba",
              planner: "Planner de prueba",
              plannerDni: "",
              workGroup: "Grupo",
              mainWork: "Trabajo principal",
              description: "Descripción literal",
              rework: "",
            },
          ];
        const updated = await call("PUT", "/work-orders/" + key, {
          expectedRevision: 1,
          name: "OT identificada",
          customerId: id,
          bulletins,
        });
        assert.equal(updated.statusCode, 200);
        assert.equal(updated.json().revision, 2);
        assert.equal(
          (
            await call("PUT", "/work-orders/" + key, {
              expectedRevision: 2,
              name: "OT identificada",
              customerId: id,
              bulletins: [{ ...bulletins[0], date: "2026-99-99" }],
            })
          ).statusCode,
          400,
        );
        assert.equal(
          (
            await call("PUT", "/work-orders/" + key, {
              expectedRevision: 1,
              name: "Otro",
              customerId: id,
              bulletins: [],
            })
          ).statusCode,
          409,
        );
        await seed("/data/seed.json");
        const rows = (await call("GET", "/work-orders")).json(),
          row = rows.find((r: any) => r.id === key);
        assert.equal(row.code, "002288-TEST");
        assert.equal(row.bulletins[0].number, "009276");
        assert.equal(row.customerId, id);
        const quote = await call("POST", "/quotation-numbers", {
          reportKey: "cliente-test-" + id,
          workOrderId: key,
          customerId: id,
          contactId: contact.id,
        });
        assert.equal(quote.statusCode, 200);
        assert.equal(quote.json().customerId, id);
        const same = await call("POST", "/quotation-numbers", {
          reportKey: "cliente-test-" + id,
          workOrderId: key,
          customerId: id,
          contactId: contact.id,
        });
        assert.equal(same.json().number, quote.json().number);
        assert.equal(
          (
            await call("POST", "/quotation-numbers", {
              reportKey: "cliente-invalido-" + id,
              workOrderId: key,
              customerId: id,
              contactId: randomUUID(),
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
            await call("POST", "/quotation-numbers", {
              reportKey,
              workOrderId: key,
              customerId: id,
              contactId: contact.id,
            })
          ).json().contactSnapshot.name,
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
        assert.equal(
          (
            await call("POST", "/quotation-numbers", {
              reportKey,
              customerId: id,
              workOrderId: key,
              contactId: null,
            })
          ).statusCode,
          423,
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
      "R55: gestión personalizable conserva campos, equipos independientes y revisiones",
      async () => {
        const id = randomUUID(),
          data = {
            name: "Cliente de gestión aislada",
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
        const equipmentId = randomUUID(),
          equipment = {
            kind: "maquina",
            name: "Equipo de integración aislada",
            customerId: id,
            brand: "Marca literal",
            model: "Modelo literal",
            serial: "",
            partNumber: "",
            application: "",
            customerTag: "0001",
            notes: "Pendiente de identificar",
            customFields: [{ label: "Ubicación", value: "Texto literal" }],
            sourceOt: "",
          };
        const created = await call("PUT", "/equipment/" + equipmentId, {
          expectedRevision: 0,
          data: equipment,
        });
        assert.equal(created.statusCode, 200, created.body);
        assert.match(created.json().code, /^EQ-\d{6,}$/);
        const changed = await call("PUT", "/equipment/" + equipmentId, {
          expectedRevision: 1,
          data: { ...equipment, name: "Nombre corregido" },
        });
        assert.equal(changed.statusCode, 200);
        assert.equal(changed.json().code, created.json().code);
        assert.equal(changed.json().revision, 2);
        assert.equal(
          (
            await call("PUT", "/equipment/" + equipmentId, {
              expectedRevision: 1,
              data: equipment,
            })
          ).statusCode,
          409,
        );
        const read = (await call("GET", "/equipment"))
          .json()
          .find((r: any) => r.id === equipmentId);
        assert.equal(read.data.name, "Nombre corregido");
        assert.equal(read.data.customFields[0].value, "Texto literal");
        assert.equal(
          (
            await call("PUT", "/equipment/" + randomUUID(), {
              expectedRevision: 0,
              data: { ...equipment, customerId: randomUUID() },
            })
          ).statusCode,
          400,
        );
        assert.equal(
          (
            await call("PUT", "/equipment/" + randomUUID(), {
              expectedRevision: 0,
              data: {
                ...equipment,
                customFields: [
                  { label: "Uso", value: "1" },
                  { label: " uso ", value: "2" },
                ],
              },
            })
          ).statusCode,
          400,
        );
        const independent = await call("PUT", "/equipment/" + randomUUID(), {
          expectedRevision: 0,
          data: equipment,
        });
        assert.equal(independent.statusCode, 200);
        assert.notEqual(independent.json().code, created.json().code);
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
        const code = "GESTION-" + id,
          order = await call("POST", "/work-orders", {
            code,
            name: "OT de gestión aislada",
            header: { marca: "Original", modelo: "Modelo" },
            bulletins: [],
          });
        assert.equal(order.statusCode, 201);
        assert.equal(
          (
            await call("PUT", "/work-orders/" + order.json().id, {
              expectedRevision: 1,
              name: "OT corregida",
              customerId: null,
              bulletins: [],
              header: { marca: "", modelo: "0" },
            })
          ).statusCode,
          200,
        );
        await seed("/data/seed.json");
        const manual = (await call("GET", "/work-orders"))
          .json()
          .find((row: any) => row.code === code);
        assert.equal(manual.header.marca, "");
        assert.equal(manual.header.modelo, "0");
        assert.equal(manual.headerSources.modelo.origin, "manual_local");
      },
    );
    await t.test(
      "R56: códigos estables y archivos exactos, idempotentes e inmutables por versión",
      async () => {
        const key = "archivo-" + randomUUID(),
          content = {
            id: key,
            ev: "EV de archivo aislado",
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
          "Informe_OT-002288_EV_de_archivo_aislado_V1.pdf",
        );
        assert.ok(!file.filename.includes(saved.documentCode));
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
            ev: "EV-2324",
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
        assert.equal(list[0].filename, "Informe_OT-2321_EV-2324_V1.pdf");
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
        assert.equal(second.filename, "Informe_OT-2321_EV-2324_V1 (2).pdf");
        assert.equal(
          (
            await call("POST", "/saved-evaluations/" + key + "/files", body)
          ).json().filename,
          second.filename,
        );
        await call("PUT", "/saved-evaluations/" + key, {
          expectedRevision: 1,
          content: { ...content, ot: "002288", ev: "EV-2325" },
        });
        const later = (
          await call("POST", "/saved-evaluations/" + key + "/files", {
            ...body,
            expectedRevision: 2,
          })
        ).json();
        assert.equal(later.filename, "Informe_OT-002288_EV-2325_V2.pdf");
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
      "R58: valores por versión, fotos referenciadas y eventos sin duplicar por formato",
      async () => {
        const key = "aprendizaje-" + randomUUID(),
          photo = {
            id: "foto",
            nombre: "real.png",
            rotation: 90,
            dataUrl:
              "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l+0AAAAASUVORK5CYII=",
          };
        const content = {
          id: key,
          ot: "002288-APRENDER",
          ev: "EV de aprendizaje aislado",
          cliente: "Cliente literal",
          estado: "Borrador",
          camposAdicionales: { cero: 0, nulo: null, vacio: "" },
          recepcionFoto: photo,
          componentesEvaluados: [
            {
              id: "pieza",
              tipo: "Camisa",
              fotos: [photo],
              comentario: "No presenta corrosión.",
              recomendacion: "Revisar si supera el límite.",
              mediciones: { A: "0.000" },
              hallazgos: [{ observacion: "Pendiente de revisión" }],
            },
          ],
          repuestos: [{ np: "001", cantidad: "0" }],
          trabajos: ["Trabajo propuesto, no realizado."],
          conclusiones: [],
        };
        const saved = (
          await call("PUT", "/saved-evaluations/" + key, {
            expectedRevision: 0,
            content,
          })
        ).json();
        const first = await call("GET", "/learning-samples/" + key + "/1");
        assert.equal(first.statusCode, 200, first.body);
        const sample = first.json();
        assert.equal(sample.sourceSha256, saved.sha256);
        assert.equal(sample.documentCode, saved.documentCode);
        assert.equal(sample.reviewStatus, "pendiente_revision");
        assert.equal(sample.trainingEligible, false);
        assert.equal(sample.reportedStatus, "Borrador");
        assert.equal(sample.editingStatus, "borrador");
        assert.deepEqual(
          sample.values.camposAdicionales,
          content.camposAdicionales,
        );
        assert.equal(
          sample.values.componentesEvaluados[0].comentario,
          content.componentesEvaluados[0].comentario,
        );
        assert.equal(
          sample.values.componentesEvaluados[0].recomendacion,
          content.componentesEvaluados[0].recomendacion,
        );
        assert.equal(
          sample.values.componentesEvaluados[0].mediciones.A,
          "0.000",
        );
        assert.ok(!first.body.includes("data:image/"));
        const ref = sample.values.componentesEvaluados[0].fotos[0].dataUrl;
        assert.deepEqual(ref.sourcePath, [
          "componentesEvaluados",
          "0",
          "fotos",
          "0",
          "dataUrl",
        ]);
        assert.equal(
          ref.dataUrlSha256,
          createHash("sha256").update(photo.dataUrl).digest("hex"),
        );
        assert.equal(ref.storage, "saved_evaluation_versions");
        assert.equal(
          sample.values.componentesEvaluados[0].fotos[0].rotation,
          90,
        );
        assert.equal(
          (
            await pool.query(
              "SELECT content #>> $3::text[] AS photo FROM local_hpi.saved_evaluation_versions WHERE id=$1 AND revision=$2",
              [key, 1, ref.sourcePath],
            )
          ).rows[0].photo,
          photo.dataUrl,
        );
        await call("PUT", "/saved-evaluations/" + key, {
          expectedRevision: 1,
          content,
        });
        assert.equal(
          (await call("GET", "/learning-samples/" + key + "/1")).json().events
            .length,
          1,
        );
        assert.equal(
          (
            await call("PUT", "/saved-evaluations/" + key, {
              expectedRevision: 0,
              content: { ...content, cliente: "Obsoleto" },
            })
          ).statusCode,
          409,
        );
        const fileBody = {
            expectedRevision: 1,
            format: "pdf",
            base64: Buffer.from("%PDF-1.4\nQA\n%%EOF").toString("base64"),
          },
          file = (
            await call("POST", "/saved-evaluations/" + key + "/files", fileBody)
          ).json();
        await call("POST", "/saved-evaluations/" + key + "/files", fileBody);
        await call("POST", "/saved-evaluations/" + key + "/files", {
          ...fileBody,
          format: "docx",
          base64: Buffer.from([80, 75, 3, 4, 1]).toString("base64"),
        });
        const withFiles = (
          await call("GET", "/learning-samples/" + key + "/1")
        ).json();
        assert.equal(withFiles.events.length, 3);
        assert.equal(
          withFiles.events.filter((e: any) => e.kind === "archivo_generado")
            .length,
          2,
        );
        assert.ok(
          withFiles.events.some(
            (e: any) => e.fileCode === file.code && e.format === "pdf",
          ),
        );
        assert.ok(
          !withFiles.events.some((e: any) => e.kind === "emision_reportada"),
        );
        const closed = (
          await call("POST", "/saved-evaluations/" + key + "/finalize", {
            expectedRevision: 1,
          })
        ).json();
        await call("POST", "/saved-evaluations/" + key + "/finalize", {
          expectedRevision: 1,
        });
        assert.equal(closed.revision, 2);
        assert.equal(
          (await call("GET", "/learning-samples/" + key + "/2")).json()
            .events[0].kind,
          "finalizado",
        );
        await call("POST", "/saved-evaluations/" + key + "/reopen", {
          expectedRevision: 2,
        });
        assert.equal(
          (await call("GET", "/learning-samples/" + key + "/3")).json()
            .events[0].kind,
          "reabierto",
        );
        await call("PUT", "/saved-evaluations/" + key, {
          expectedRevision: 3,
          content: {
            ...content,
            estado: "Emitida",
            cliente: "Cliente corregido",
          },
        });
        const issued = (
          await call("GET", "/learning-samples/" + key + "/4")
        ).json();
        assert.equal(issued.events[0].kind, "emision_reportada");
        assert.equal(issued.trainingEligible, false);
        assert.deepEqual(
          (await call("GET", "/learning-samples/" + key + "/1")).json().values,
          sample.values,
        );
        const list = await call(
          "GET",
          "/learning-samples?ot=002288-APRENDER&limit=2&offset=1",
        );
        assert.equal(list.statusCode, 200);
        assert.equal(list.json().length, 2);
        assert.ok(list.json().every((r: any) => r.ot === content.ot));
        assert.ok(!list.body.includes("camposAdicionales"));
        assert.ok(!list.body.includes("data:image/"));
        assert.equal(
          (await call("GET", "/learning-samples?limit=101")).statusCode,
          400,
        );
        assert.equal(
          (await call("GET", "/learning-samples/" + key + "/999")).statusCode,
          404,
        );
        await assert.rejects(
          pool.query(
            "UPDATE local_hpi.report_learning_samples SET values_json=$1 WHERE report_id=$2",
            ["{}", key],
          ),
          /inmutables/i,
        );
        await assert.rejects(
          pool.query(
            "DELETE FROM local_hpi.report_learning_events WHERE report_id=$1",
            [key],
          ),
          /inmutables/i,
        );
        await assert.rejects(
          pool.query(
            "UPDATE local_hpi.saved_evaluation_versions SET content=$1 WHERE id=$2 AND revision=1",
            ["{}", key],
          ),
          /inmutables/i,
        );
      },
    );
    await t.test(
      "R58: fallo de captura revierte guardado, cierre y archivo completos",
      async () => {
        const key = "rollback-aprendizaje-" + randomUUID(),
          content = {
            id: key,
            ot: "QA rollback",
            ev: "QA aislada",
            cliente: "Cliente aislado",
            componentesEvaluados: [],
            repuestos: [],
            trabajos: [],
            conclusiones: [],
          };
        await pool.query(
          "CREATE OR REPLACE FUNCTION local_hpi.qa_reject_learning() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'QA captura rechazada'; END $$",
        );
        try {
          await pool.query(
            "CREATE TRIGGER qa_learning_block BEFORE INSERT ON local_hpi.report_learning_samples FOR EACH ROW EXECUTE FUNCTION local_hpi.qa_reject_learning()",
          );
          assert.equal(
            (
              await call("PUT", "/saved-evaluations/" + key, {
                expectedRevision: 0,
                content,
              })
            ).statusCode,
            500,
          );
          assert.equal(
            (
              await pool.query(
                "SELECT 1 FROM local_hpi.saved_evaluations WHERE id=$1",
                [key],
              )
            ).rowCount,
            0,
          );
          assert.equal(
            (
              await pool.query(
                "SELECT 1 FROM local_hpi.saved_evaluation_versions WHERE id=$1",
                [key],
              )
            ).rowCount,
            0,
          );
          await pool.query(
            "DROP TRIGGER qa_learning_block ON local_hpi.report_learning_samples",
          );
          assert.equal(
            (
              await call("PUT", "/saved-evaluations/" + key, {
                expectedRevision: 0,
                content,
              })
            ).statusCode,
            200,
          );
          await pool.query(
            "CREATE TRIGGER qa_event_block BEFORE INSERT ON local_hpi.report_learning_events FOR EACH ROW EXECUTE FUNCTION local_hpi.qa_reject_learning()",
          );
          assert.equal(
            (
              await call("POST", "/saved-evaluations/" + key + "/files", {
                expectedRevision: 1,
                format: "pdf",
                base64: Buffer.from("%PDF-1.4\nQA\n%%EOF").toString("base64"),
              })
            ).statusCode,
            500,
          );
          assert.equal(
            (
              await pool.query(
                "SELECT 1 FROM local_hpi.report_files WHERE report_id=$1",
                [key],
              )
            ).rowCount,
            0,
          );
          assert.equal(
            (
              await call("POST", "/saved-evaluations/" + key + "/finalize", {
                expectedRevision: 1,
              })
            ).statusCode,
            500,
          );
          const report = (
            await call("GET", "/saved-evaluations/" + key)
          ).json();
          assert.equal(report.revision, 1);
          assert.equal(report.editingStatus, "borrador");
          assert.equal(
            (
              await pool.query(
                "SELECT 1 FROM local_hpi.report_learning_samples WHERE report_id=$1",
                [key],
              )
            ).rowCount,
            1,
          );
        } finally {
          await pool.query(
            "DROP TRIGGER IF EXISTS qa_learning_block ON local_hpi.report_learning_samples",
          );
          await pool.query(
            "DROP TRIGGER IF EXISTS qa_event_block ON local_hpi.report_learning_events",
          );
          await pool.query("DROP FUNCTION local_hpi.qa_reject_learning()");
        }
      },
    );
    await t.test(
      "R61: administración RAG exige credencial y permite consultar con acceso local",
      async () => {
        const ragApp = buildApp({
          rag: { adminKey: "isolated-rag-admin-12345678901234567890" },
        });
        try {
          assert.equal(
            (
              await ragApp.inject({
                method: "GET",
                url: "/api/local/rag/admin/summary",
              })
            ).statusCode,
            401,
          );
          assert.equal(
            (
              await ragApp.inject({
                method: "GET",
                url: "/api/local/rag/admin/summary",
                headers: {
                  authorization:
                    "Bearer isolated-rag-admin-12345678901234567890",
                },
              })
            ).statusCode,
            200,
          );
        } finally {
          await ragApp.close();
        }
      },
    );
    await t.test(
      "R59–R62: cola, CAS, cuarentena, citas y vectores obsoletos con doble controlado",
      async () => {
        const profile = {
            key: "controlled-test-profile",
            model: "test-double-not-real-model",
            revision: "test",
            dimensions: 384,
            dtype: "controlled",
            pooling: "mean",
            normalize: true,
            runtime: "test",
            prefixes: "query/passage",
          },
          vector = Array(384).fill(0);
        vector[0] = 1;
        let calls = 0,
          fail = false;
        const client = {
          status: async () => ({ ready: true, profile }),
          embed: async () => {
            calls++;
            if (fail) throw Error("fallo controlado");
            return { profile, vectors: [vector] };
          },
        };
        const a = buildApp({
            rag: {
              adminKey: "isolated-rag-queue-key",
              embeddingClient: client,
            },
          }),
          headers = { authorization: "Bearer isolated-rag-queue-key" };
        const request = async (
          method: string,
          path: string,
          payload?: unknown,
          admin = true,
        ) =>
          a.inject({
            method: method as any,
            url: "/api/local/rag/" + path,
            payload,
            headers: admin ? headers : {},
          });
        try {
          assert.equal(
            (
              await request(
                "POST",
                "admin/examples",
                {
                  title: "Ejemplo",
                  kind: "comentario",
                  text: "No presenta corrosión en el vástago.",
                  component: "Vástago",
                  reference: "Informe de QA aislada",
                },
                false,
              )
            ).statusCode,
            401,
          );
          const source = (
            await request("POST", "admin/examples", {
              title: "Ejemplo aislado",
              kind: "comentario",
              text: "No presenta corrosión en el vástago.",
              component: "Vástago",
              reference: "Informe de QA aislada",
            })
          ).json();
          const id = source.id;
          const read = () =>
            pool.query("SELECT * FROM local_hpi.rag_sources WHERE id=$1", [id]);
          let row = (await read()).rows[0];
          assert.equal(row.enabled, false);
          assert.equal(
            (
              await request("PUT", "admin/sources/" + id, {
                expectedRevision: row.revision + 1,
                enabled: true,
                note: "Revisión QA",
              })
            ).statusCode,
            409,
          );
          assert.equal(
            (
              await request("PUT", "admin/sources/" + id, {
                expectedRevision: row.revision,
                enabled: true,
                note: "Revisión QA",
              })
            ).statusCode,
            200,
          );
          const index = (
            await request("POST", "admin/jobs", { kind: "index" })
          ).json();
          assert.equal(
            (await request("POST", "admin/jobs", { kind: "index" })).statusCode,
            409,
          );
          await processNextRagJob(client, "/tmp/missing-rag-imports", index.id);
          assert.equal(
            (
              await pool.query(
                "SELECT status FROM local_hpi.rag_jobs WHERE id=$1",
                [index.id],
              )
            ).rows[0].status,
            "completed",
          );
          assert.ok(calls > 0);
          const search = (
            await request(
              "POST",
              "search",
              { query: "corrosión", sourceId: id },
              false,
            )
          ).json();
          assert.equal(search.results.length, 1);
          const result = search.results[0];
          assert.equal(result.text, "No presenta corrosión en el vástago.");
          assert.ok(result.citation.includes(id));
          assert.equal(
            result.reference.declaredReference,
            "Informe de QA aislada",
          );
          const reportKey = "rag-citation-" + randomUUID(),
            component: any = {
              id: "qa-component",
              tipo: "Vástago",
              categoria: "Principales",
              fotos: [],
              comentario: "Redacción manual reciente.",
              recomendacion: "",
            },
            applied = { ...component, ...applyRagResult(component, result) };
          assert.equal(
            (
              await call("PUT", "/saved-evaluations/" + reportKey, {
                expectedRevision: 0,
                content: {
                  id: reportKey,
                  ev: "QA aislada",
                  ot: "QA",
                  cliente: "QA aislada",
                  estado: "Borrador",
                  componentesEvaluados: [applied],
                  repuestos: [],
                  trabajos: [],
                  conclusiones: [],
                },
              })
            ).statusCode,
            200,
          );
          const captured = (
            await call("GET", "/learning-samples/" + reportKey + "/1")
          ).json();
          assert.equal(
            captured.values.componentesEvaluados[0].appliedAiSuggestions[0]
              .sourceRefs[0],
            result.citation,
          );
          assert.equal(
            captured.values.componentesEvaluados[0].appliedAiSuggestions[0]
              .model,
            profile.key,
          );
          assert.equal(captured.trainingEligible, false);
          assert.equal(
            (
              await request(
                "POST",
                "resolve",
                {
                  id: result.id,
                  sourceVersion: result.sourceVersion,
                  modelKey: profile.key,
                },
                false,
              )
            ).statusCode,
            200,
          );
          assert.equal(
            (
              await request(
                "POST",
                "resolve",
                {
                  id: result.id,
                  sourceVersion: result.sourceVersion,
                  modelKey: "otro-modelo",
                },
                false,
              )
            ).statusCode,
            409,
          );
          assert.equal(
            (
              await request(
                "POST",
                "search",
                { query: "corrosión", sourceId: id, kind: "recomendacion" },
                false,
              )
            ).json().results.length,
            0,
          );
          assert.equal(
            (
              await request(
                "POST",
                "search",
                { query: "corrosión", sourceId: id, component: "Tapa" },
                false,
              )
            ).json().results.length,
            0,
          );
          assert.equal(
            (
              await request(
                "POST",
                "search",
                { query: "corrosión", sourceId: id, includeDisabled: true },
                false,
              )
            ).statusCode,
            403,
          );
          const ranked = await transaction((c) =>
            storeSource(c, {
              originKey: "qa-ranked",
              title: "Ordenar coincidencias equivalentes",
              kind: "manual",
              sha256: textHash("rank"),
              valid: true,
              enabled: true,
              chunks: [
                {
                  key: "one",
                  kind: "recomendacion",
                  text: "Cromado del vástago.",
                  reference: { type: "qa" },
                },
                {
                  key: "two",
                  kind: "recomendacion",
                  text: "Bruñido de camisa.",
                  reference: { type: "qa" },
                },
              ],
            }),
          );
          const rankJob = (
            await request("POST", "admin/jobs", { kind: "index" })
          ).json();
          await processNextRagJob(client, "/tmp/missing", rankJob.id);
          const rankRows = (
            await pool.query(
              "SELECT id,text FROM local_hpi.rag_chunks WHERE source_id=$1 ORDER BY id DESC",
              [ranked.id],
            )
          ).rows;
          const rankQuery = rankRows[0].text.split(" ")[0];
          const rankResults = (
            await request(
              "POST",
              "search",
              { query: rankQuery, sourceId: ranked.id },
              false,
            )
          ).json().results;
          assert.equal(
            rankResults[0].id,
            rankRows[0].id,
            "Cuando los vectores empatan debe priorizarse la coincidencia de palabras, no el UUID",
          );
          row = (await read()).rows[0];
          const manifest = (await request("GET", "admin/sources/" + id)).json();
          const unchanged = await request("PUT", "admin/examples/" + id, {
            title: manifest.title,
            kind: "comentario",
            text: manifest.chunks[0].text,
            component: "Vástago",
            reference: "Informe de QA aislada",
            expectedRevision: row.revision,
          });
          assert.equal(unchanged.statusCode, 200);
          assert.equal((await read()).rows[0].revision, row.revision);
          assert.equal(
            (
              await request("PUT", "admin/examples/" + id, {
                title: "Ejemplo aislado",
                kind: "comentario",
                text: "Medición actualizada; comprobar diámetro.",
                component: "Vástago",
                reference: "Informe de QA aislada",
                expectedRevision: row.revision,
              })
            ).statusCode,
            200,
          );
          assert.equal(
            (
              await request(
                "POST",
                "resolve",
                {
                  id: result.id,
                  sourceVersion: result.sourceVersion,
                  modelKey: profile.key,
                },
                false,
              )
            ).statusCode,
            409,
          );
          assert.equal(
            (
              await request(
                "POST",
                "search",
                { query: "corrosión", sourceId: id },
                false,
              )
            ).json().results.length,
            0,
          );
          const cancelled = (
            await request("POST", "admin/jobs", { kind: "index" })
          ).json();
          assert.equal(
            (
              await request(
                "POST",
                "admin/jobs/" + cancelled.id + "/cancel",
                {},
              )
            ).json().status,
            "cancelled",
          );
          await processNextRagJob(client, "/tmp/missing", cancelled.id);
          fail = true;
          const retry = (
            await request("POST", "admin/jobs/" + cancelled.id + "/retry", {})
          ).json();
          await processNextRagJob(client, "/tmp/missing", retry.id);
          assert.equal(
            (
              await pool.query(
                "SELECT status FROM local_hpi.rag_jobs WHERE id=$1",
                [retry.id],
              )
            ).rows[0].status,
            "failed",
          );
          fail = false;
          const retry2 = (
            await request("POST", "admin/jobs/" + retry.id + "/retry", {})
          ).json();
          await processNextRagJob(client, "/tmp/missing", retry2.id);
          assert.equal(
            (
              await pool.query(
                "SELECT status FROM local_hpi.rag_jobs WHERE id=$1",
                [retry2.id],
              )
            ).rows[0].status,
            "completed",
          );
          const previousCalls = calls,
            nextIndex = (
              await request("POST", "admin/jobs", { kind: "index" })
            ).json();
          await pool.query(
            "UPDATE local_hpi.rag_jobs SET status='running',claim_token=$2,lease_until=now()-interval '1 second' WHERE id=$1",
            [nextIndex.id, randomUUID()],
          );
          await processNextRagJob(client, "/tmp/missing", nextIndex.id);
          assert.equal(
            (
              await pool.query(
                "SELECT status FROM local_hpi.rag_jobs WHERE id=$1",
                [nextIndex.id],
              )
            ).rows[0].status,
            "completed",
          );
          assert.equal(calls, previousCalls);
          const hidden = (
            await request(
              "POST",
              "search",
              { query: "medición", sourceId: id },
              false,
            )
          ).json();
          assert.equal(hidden.results.length, 0);
          assert.equal(
            (
              await request("POST", "admin/search", {
                query: "medición",
                sourceId: id,
                includeDisabled: true,
              })
            ).json().results.length,
            1,
          );
          const quarantine = await transaction((c) =>
            storeSource(c, {
              originKey: "qa-quarantine",
              title: "Códigos inconsistentes",
              kind: "excluido",
              sha256: textHash("x"),
              valid: false,
              chunks: [],
            }),
          );
          assert.equal(
            (
              await request("PUT", "admin/sources/" + quarantine.id, {
                expectedRevision: 1,
                enabled: true,
                note: "No permitido",
              })
            ).statusCode,
            409,
          );
          await assert.rejects(
            pool.query(
              "UPDATE local_hpi.rag_chunks SET text='alterado' WHERE id=$1",
              [result.id],
            ),
            /inmutables/,
          );
          const sync = (
            await request("POST", "admin/jobs", { kind: "sync" })
          ).json();
          await processNextRagJob(client, "/tmp/missing-rag-imports", sync.id);
          const count = (
            await pool.query("SELECT count(*) FROM local_hpi.rag_chunks")
          ).rows[0].count;
          const sync2 = (
            await request("POST", "admin/jobs", { kind: "sync" })
          ).json();
          await processNextRagJob(client, "/tmp/missing-rag-imports", sync2.id);
          assert.equal(
            (await pool.query("SELECT count(*) FROM local_hpi.rag_chunks"))
              .rows[0].count,
            count,
          );
        } finally {
          await a.close();
        }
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
    const initial = (await call("GET", "/reports")).json();
    let id: string, revision: number, exportId: string, hash: string;
    const content: any = {
      title: "Integración OT",
      reportType: "evaluacion",
      chart: "lecturas",
      header: { ot: "TEST-001", cliente: "Prueba local" },
      components: [
        {
          id: "c1",
          name: "Vástago",
          observation: "No presenta corrosión ni rayaduras",
          recommendation: "Revisar datos",
          plannedWork: "",
          completedWork: "",
          measurements: [
            { label: "Diámetro", value: 0, unit: "mm", criterion: null },
            { label: "Sin medir", value: null, unit: null, criterion: null },
          ],
          photos: [],
        },
      ],
      conclusions: "Pendiente de revisión",
      notes: "<script>sin ejecutar</script>",
    };
    await t.test(
      "R02/R03: salud real y 43 documentos/286 páginas",
      async () => {
        assert.equal(
          (await call("GET", "/health")).json().database,
          "connected",
        );
        assert.equal(initial.length, 43);
        assert.equal(
          Number(
            (await pool.query("SELECT count(*) n FROM local_hpi.source_pages"))
              .rows[0].n,
          ),
          286,
        );
      },
    );
    await t.test("R09: creación manual persistida", async () => {
      const r = await call("POST", "/reports", { ot: "TEST-001", content });
      assert.equal(r.statusCode, 201);
      id = r.json().id;
      revision = r.json().revision;
      assert.equal(
        (await call("GET", "/reports/" + id)).json().content.components[0]
          .measurements[0].value,
        0,
      );
    });
    await t.test(
      "R27: una OT admite varios informes con identidad y contenido independientes",
      async () => {
        const other = await call("POST", "/reports", {
          ot: "TEST-001",
          content: { ...content, title: "Segunda evaluación de la misma OT" },
        });
        assert.equal(other.statusCode, 201);
        assert.notEqual(other.json().id, id);
        assert.equal(
          (await call("GET", "/reports/" + id)).json().content.title,
          "Integración OT",
        );
        assert.equal(
          (await call("GET", "/reports/" + other.json().id)).json().content
            .title,
          "Segunda evaluación de la misma OT",
        );
      },
    );
    await t.test(
      "Azul: importar JSON ERP local es idempotente y rechaza cambios silenciosos",
      async () => {
        const payload = {
          schemaVersion: 1,
          sourceSystem: "ERP-TEST",
          externalId: "EXT-001",
          ot: "TEST-001",
          content: structuredClone(content),
        };
        const first = await call("POST", "/imports", payload);
        assert.equal(first.statusCode, 201);
        const again = await call("POST", "/imports", payload);
        assert.equal(again.statusCode, 200);
        assert.equal(first.json().id, again.json().id);
        const fetched = (
          await call("GET", "/reports/" + first.json().id)
        ).json();
        assert.equal(fetched.content.header.origen_datos, "ERP-TEST");
        payload.content.title = "No sobrescribir";
        assert.equal((await call("POST", "/imports", payload)).statusCode, 409);
      },
    );
    await t.test(
      "R06: rechaza identificador y estructura inválidos",
      async () => {
        assert.equal(
          (await call("GET", "/reports/not-a-uuid")).statusCode,
          400,
        );
        assert.equal(
          (await call("POST", "/reports", { ot: "x", content: {} })).statusCode,
          400,
        );
      },
    );
    await t.test(
      "R06: referencia de foto ajena falla sin modificar revisión",
      async () => {
        const bad = structuredClone(content);
        bad.components[0].photos = [
          { evidenceId: randomUUID(), page: 1, caption: "" },
        ];
        assert.equal(
          (
            await call("PUT", "/reports/" + id, {
              expectedRevision: revision,
              content: bad,
            })
          ).statusCode,
          400,
        );
        assert.equal(
          (await call("GET", "/reports/" + id)).json().revision,
          revision,
        );
      },
    );
    await t.test("R09: imagen real, hash y asignación", async () => {
      const png = Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Wl6hSIAAAAASUVORK5CYII=",
        "base64",
      );
      const boundary = "hpi-test-boundary";
      const payload = Buffer.concat([
        Buffer.from(
          `--${boundary}\r\nContent-Disposition: form-data; name="image"; filename="image.png"\r\nContent-Type: image/png\r\n\r\n`,
        ),
        png,
        Buffer.from(`\r\n--${boundary}--\r\n`),
      ]);
      const r = await app.inject({
        method: "POST",
        url: "/api/local/reports/" + id + "/images",
        headers: {
          "content-type": "multipart/form-data; boundary=" + boundary,
        },
        payload,
      });
      assert.equal(r.statusCode, 201);
      const e = r.json();
      content.components[0].photos = [
        { evidenceId: e.id, page: 2, caption: "Prueba" },
      ];
      assert.equal(
        (await call("GET", "/evidence/" + e.id)).rawPayload.compare(png),
        0,
      );
    });
    await t.test(
      "R06: guardado aumenta revisión y conflicto conserva contenido",
      async () => {
        const r = await call("PUT", "/reports/" + id, {
          expectedRevision: revision,
          content,
        });
        assert.equal(r.statusCode, 200);
        revision = r.json().revision;
        assert.equal(
          (
            await call("PUT", "/reports/" + id, {
              expectedRevision: 1,
              content: { ...content, title: "Obsoleto" },
            })
          ).statusCode,
          409,
        );
        assert.equal(
          (await call("GET", "/reports/" + id)).json().content.title,
          "Integración OT",
        );
      },
    );
    await t.test(
      "R08: exportación, JSON, HTML, imagen y hash reales",
      async () => {
        const r = await call("POST", "/reports/" + id + "/exports", {
          expectedRevision: revision,
        });
        assert.equal(r.statusCode, 201);
        exportId = r.json().id;
        hash = r.json().sha256;
        const j = (await call("GET", "/exports/" + exportId + "/json")).json();
        assert.equal(snapshotHash(j.snapshot), hash);
        assert.equal(j.snapshot.status, "pendiente_aprobacion");
        const html = (await call("GET", "/exports/" + exportId + "/html")).body;
        assert.ok(html.includes("data:image/png;base64,"));
        assert.ok(html.includes("No presenta corrosión ni rayaduras"));
        assert.ok(!html.includes("<script>"));
      },
    );
    await t.test(
      "R08: editar conserva exportación y DB impide mutarla",
      async () => {
        await call("PUT", "/reports/" + id, {
          expectedRevision: revision,
          content: { ...content, title: "Nueva edición" },
        });
        const j = (await call("GET", "/exports/" + exportId + "/json")).json();
        assert.equal(j.sha256, hash);
        assert.equal(j.snapshot.content.title, "Integración OT");
        await assert.rejects(
          pool.query("UPDATE local_hpi.exports SET sha256=$1 WHERE id=$2", [
            "alterado",
            exportId,
          ]),
          /inmutables/,
        );
      },
    );
    await t.test(
      "R11: reimportación preserva edición de documento fuente y conteos",
      async () => {
        const source = initial[0],
          doc = (await call("GET", "/reports/" + source.id)).json();
        doc.content.notes += " · prueba preservada";
        await call("PUT", "/reports/" + source.id, {
          expectedRevision: doc.revision,
          content: doc.content,
        });
        await seed("/data/seed.json");
        assert.equal(
          (await call("GET", "/reports/" + source.id)).json().content.notes,
          doc.content.notes,
        );
        assert.equal(
          Number(
            (await pool.query("SELECT count(*) n FROM local_hpi.sources"))
              .rows[0].n,
          ),
          43,
        );
      },
    );
    await t.test(
      "R10: corpus trazable con offset, texto y revisión pendiente",
      async () => {
        const d = (await call("GET", "/corpus")).json();
        assert.ok(d.chunks.length > 0);
        for (const ch of d.chunks) {
          assert.equal(ch.payload.reviewStatus, "pendiente_revision");
          const p = (
            await pool.query(
              "SELECT text FROM local_hpi.source_pages WHERE source_id=$1 AND page=$2",
              [ch.source_id, ch.page],
            )
          ).rows[0].text;
          assert.equal(
            p.slice(ch.payload.startOffset, ch.payload.endOffset),
            ch.payload.text,
          );
        }
      },
    );
    await t.test(
      "R11: fallo a mitad de carga revierte toda la transacción",
      async () => {
        const sid = randomUUID();
        await writeFile(
          "/tmp/bad-seed.json",
          JSON.stringify({
            schemaVersion: 1,
            sources: [
              {
                id: sid,
                sha256: "a".repeat(64),
                filename: "fallo.pdf",
                metadata: {},
                pages: [
                  { page: 1, text: "Prueba" },
                  { page: 1, text: "Duplicada" },
                ],
                evidence: [],
                report: { id: randomUUID(), ot: "X", content },
              },
            ],
            corpus: [],
          }),
        );
        await assert.rejects(seed("/tmp/bad-seed.json"));
        assert.equal(
          (
            await pool.query("SELECT id FROM local_hpi.sources WHERE id=$1", [
              sid,
            ])
          ).rowCount,
          0,
        );
      },
    );
    await purchaseOrderLinkChecks(t, call, purchaseFixture);
    await decisionSafetyChecks(t);
    await ragContextChecks(t);
    await classificationEditChecks(t);
    await decisionEvaluationChecks(t);
    await decisionDatasetChecks(t);
    await ragProposalChecks(t);
    await textGuardApiChecks(t);
    await conclusionAssistanceChecks(t);
    await workAssistanceChecks(t);
    await ragOriginChecks(t);
    await ragRelevanceChecks(t);
    await retrievalDatasetChecks(t);
    await ragReplayChecks(t);
    await ragLongQueryChecks(t);
    await pieceScopeChecks(t);
    await workIntentChecks(t);
    await vocabularyAdminChecks(t);
    await corpusScopeChecks(t);
    await corpusCoverageChecks(t);
    await originLinkChecks(t);
    await candidateEligibilityChecks(t);
    await regionScopeChecks(t);
    await generationGuardChecks(t);
  } finally {
    await app.close();
    await pool.end();
  }
});
