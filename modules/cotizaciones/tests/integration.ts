import { test } from "node:test";
import assert from "node:assert/strict";
import { Pool } from "pg";
import { createHash, randomUUID } from "node:crypto";
import { buildApp } from "../src/server/app.js";
import { tick, readState } from "../src/server/db.js";
const url = process.env.TEST_DATABASE_URL;
if (!url || new URL(url).pathname !== "/hpi_quotes_test")
  throw new Error(
    "Sólo se permite TEST_DATABASE_URL con base hpi_quotes_test desechable",
  );
const pool = new Pool({ connectionString: url, max: 5 });
await pool.query("DROP SCHEMA public CASCADE; CREATE SCHEMA public");
const app = await buildApp(pool, { bootstrapPassword: "Inicial-TEST-2026!" });
await app.ready();
let cookie = "";
const call = (method: any, url: string, payload?: any, otherCookie?: string) =>
  app.inject({
    method,
    url,
    payload,
    headers: { cookie: otherCookie ?? cookie },
  });
async function login(name = "bryan", password = "Nueva-TEST-2026!") {
  const r = await call("POST", "/api/login", { username: name, password });
  assert.equal(r.statusCode, 200, r.body);
  return r.headers["set-cookie"]!.toString().split(";")[0];
}
async function cmd(command: any, rev?: number, key = randomUUID()) {
  const current = await readState(pool, "work");
  return call("POST", "/api/work/commands", {
    key,
    revision: rev ?? current.revision,
    command,
  });
}
await test("API y PostgreSQL desde esquema vacío", async (t) => {
  await t.test(
    "R11 acceso anónimo denegado y cambio inicial obligatorio",
    async () => {
      assert.equal((await call("GET", "/api/work/state")).statusCode, 401);
      cookie = await login("bryan", "Inicial-TEST-2026!");
      assert.equal((await call("GET", "/api/work/state")).statusCode, 428);
      assert.equal(
        (
          await call("POST", "/api/password", {
            current: "Inicial-TEST-2026!",
            password: "Nueva-TEST-2026!",
          })
        ).statusCode,
        200,
      );
      assert.equal((await call("GET", "/api/me")).statusCode, 401);
      cookie = await login();
    },
  );
  await t.test("R11 no reutilizar la contraseña al cambiarla", async () => {
    assert.equal(
      (
        await call("POST", "/api/password", {
          current: "Nueva-TEST-2026!",
          password: "Nueva-TEST-2026!",
        })
      ).statusCode,
      422,
    );
  });
  await t.test("R11 origen ajeno rechazado", async () => {
    const r = await app.inject({
      method: "POST",
      url: "/api/work/commands",
      headers: { cookie, origin: "https://ajeno.example" },
      payload: {},
    });
    assert.equal(r.statusCode, 403);
  });
  await t.test(
    "R01/R07 OT persiste; clave idempotente y auditoría",
    async () => {
      const input = {
          type: "ot",
          code: "OT-INTEGRACION",
          client: "Prueba aislada",
          owner: "Ventas",
          neededAt: "2026-12-01",
        },
        key = randomUUID();
      const a = await cmd(input, 0, key);
      assert.equal(a.statusCode, 200, a.body);
      assert.equal((await cmd(input, 0, key)).json().replayed, true);
      assert.equal(
        (await cmd({ ...input, client: "Distinto" }, 1, key)).statusCode,
        409,
      );
      assert.equal(
        (await pool.query("SELECT count(*) FROM events WHERE action='ot'"))
          .rows[0].count,
        "1",
      );
      assert.equal(
        (await readState(pool, "work")).state.ots[0].code,
        "OT-INTEGRACION",
      );
    },
  );
  await t.test("R07 escritura obsoleta 409 no pierde datos", async () => {
    const r = await cmd(
      { type: "supplier", name: "A", contact: "X", channel: "manual" },
      0,
    );
    assert.equal(r.statusCode, 409);
    assert.equal((await readState(pool, "work")).state.suppliers.length, 0);
  });
  await t.test("R07 dos escrituras simultáneas sólo una confirma", async () => {
    const rev = (await readState(pool, "work")).revision;
    const rs = await Promise.all([
      cmd(
        {
          type: "supplier",
          name: "Proveedor A",
          contact: "A",
          channel: "whatsapp",
        },
        rev,
      ),
      cmd(
        {
          type: "supplier",
          name: "Proveedor B",
          contact: "B",
          channel: "email",
        },
        rev,
      ),
    ]);
    assert.deepEqual(rs.map((r) => r.statusCode).sort(), [200, 409]);
  });
  let otId = "",
    supplierId = "",
    itemId = "",
    requestId = "",
    sourceId = "";
  await t.test(
    "R01-R04 flujo OT ítem proveedor solicitud respuesta oferta",
    async () => {
      let s = (await readState(pool, "work")).state;
      otId = s.ots[0].id;
      supplierId = s.suppliers[0].id;
      assert.equal(
        (
          await cmd({
            type: "item",
            otId,
            code: "KIT",
            description: "Kit de prueba",
            quantity: 2,
            unit: "kit",
          })
        ).statusCode,
        200,
      );
      s = (await readState(pool, "work")).state;
      itemId = s.items[0].id;
      assert.equal(
        (
          await cmd({
            type: "request",
            otId,
            supplierId,
            itemIds: [itemId],
            dueAt: "2026-10-20T10:00:00Z",
          })
        ).statusCode,
        200,
      );
      s = (await readState(pool, "work")).state;
      requestId = s.requests[0].id;
      assert.equal(
        (
          await cmd({
            type: "message",
            requestId,
            channel: "whatsapp",
            text: "2 kits a 0 PEN, entrega 3 días",
            receivedAt: "2026-10-24T12:00:00Z",
          })
        ).statusCode,
        200,
      );
      s = (await readState(pool, "work")).state;
      sourceId = s.messages[0].id;
      assert.equal(
        (
          await cmd({
            type: "offer",
            requestId,
            itemId,
            sourceId,
            quantity: 2,
            unitPrice: 0,
            currency: "PEN",
            leadDays: 3,
            validUntil: "2027-01-01",
            tax: "excluido",
            reviewed: true,
          })
        ).statusCode,
        200,
      );
      assert.equal(
        (await readState(pool, "work")).state.offers[0].unitPrice,
        0,
      );
    },
  );
  await t.test(
    "R04 fuente ajena rechazada sin snapshot adicional",
    async () => {
      const before = (await readState(pool, "work")).revision;
      const r = await cmd({
        type: "offer",
        requestId,
        itemId,
        sourceId: "ajena",
        quantity: 2,
        unitPrice: 10,
        currency: "PEN",
        leadDays: 1,
        validUntil: "2027-01-01",
        tax: "incluido",
        reviewed: true,
      });
      assert.equal(r.statusCode, 422);
      assert.equal((await readState(pool, "work")).revision, before);
    },
  );
  await t.test(
    "R03 archivo con bytes y hash; descarga autenticada; tipo falso rechazado",
    async () => {
      const boundary = "hpi-boundary-test",
        bytes = Buffer.from("Documento de prueba UTF-8");
      const upload = (filename: string, data: Buffer) =>
        Buffer.concat([
          Buffer.from(
            `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: text/plain\r\n\r\n`,
          ),
          data,
          Buffer.from(`\r\n--${boundary}--\r\n`),
        ]);
      const r = await app.inject({
        method: "POST",
        url: `/api/work/attachments/${sourceId}`,
        headers: {
          cookie,
          "content-type": `multipart/form-data; boundary=${boundary}`,
        },
        payload: upload("prueba.txt", bytes),
      });
      assert.equal(r.statusCode, 200, r.body);
      const value = r.json();
      assert.equal(
        value.sha256,
        createHash("sha256").update(bytes).digest("hex"),
      );
      const file = await call("GET", `/api/work/attachments/${value.id}`);
      assert.ok(file.rawPayload.equals(bytes));
      assert.equal(
        (await call("GET", `/api/work/attachments/${value.id}`, undefined, ""))
          .statusCode,
        401,
      );
      const bad = await app.inject({
        method: "POST",
        url: `/api/work/attachments/${sourceId}`,
        headers: {
          cookie,
          "content-type": `multipart/form-data; boundary=${boundary}`,
        },
        payload: upload("falso.pdf", bytes),
      });
      assert.equal(bad.statusCode, 422);
      assert.equal(
        (await call("GET", `/api/demo/attachments/${value.id}`)).statusCode,
        404,
      );
    },
  );
  await t.test(
    "R08 propuesta trazada sin aplicar ofertas; cita inventada rechazada",
    async () => {
      const input = {
        sourceId,
        lines: [
          {
            itemId,
            quantity: 2,
            unitPrice: 0,
            currency: "PEN",
            quote: "2 kits a 0 PEN",
            confidence: 0.9,
          },
        ],
      };
      const before = (await readState(pool, "work")).state.offers.length;
      const r = await call("POST", "/api/work/extractions", input);
      assert.equal(r.statusCode, 200, r.body);
      assert.equal(r.json().applied, false);
      assert.equal((await readState(pool, "work")).state.offers.length, before);
      assert.equal(
        (
          await call("POST", "/api/work/extractions", {
            ...input,
            lines: [{ ...input.lines[0], quote: "inventado" }],
          })
        ).statusCode,
        422,
      );
    },
  );
  await t.test(
    "R06 tick sin navegador: aviso único, completar retira y reprogramar genera otro",
    async () => {
      await cmd({
        type: "reminder",
        requestId,
        owner: "Ventas",
        dueAt: "2026-10-20T10:00:00Z",
        note: "Faltantes",
      });
      await tick(pool);
      await tick(pool);
      assert.equal(
        (await pool.query("SELECT count(*) FROM notifications")).rows[0].count,
        "1",
      );
      let s = (await readState(pool, "work")).state;
      await cmd({ type: "reminderDone", id: s.reminders[0].id });
      assert.equal(
        (await call("GET", "/api/work/notifications")).json().length,
        0,
      );
      await cmd({
        type: "reminderReschedule",
        id: s.reminders[0].id,
        dueAt: "2026-10-21T10:00:00Z",
      });
      await tick(pool);
      assert.equal(
        (await pool.query("SELECT count(*) FROM notifications")).rows[0].count,
        "2",
      );
      assert.equal(
        (await call("GET", "/api/work/notifications")).json().length,
        1,
      );
    },
  );
  await t.test("R11 usuarios, permisos lectura y revocación", async () => {
    const r = await call("POST", "/api/users", {
      username: "lector",
      name: "Lector",
      role: "viewer",
      password: "Inicial-Lector-2026!",
    });
    assert.equal(r.statusCode, 200);
    let viewer = await login("lector", "Inicial-Lector-2026!");
    assert.equal(
      (
        await call(
          "POST",
          "/api/password",
          { current: "Inicial-Lector-2026!", password: "Nueva-Lector-2026!" },
          viewer,
        )
      ).statusCode,
      200,
    );
    viewer = await login("lector", "Nueva-Lector-2026!");
    assert.equal(
      (await call("GET", "/api/work/state", undefined, viewer)).statusCode,
      200,
    );
    assert.equal(
      (
        await call(
          "POST",
          "/api/work/commands",
          { key: randomUUID(), revision: 99, command: {} },
          viewer,
        )
      ).statusCode,
      403,
    );
    assert.equal(
      (await call("GET", "/api/users", undefined, viewer)).statusCode,
      403,
    );
    assert.equal(
      (
        await call("PATCH", `/api/users/${r.json().id}`, {
          role: "viewer",
          active: false,
        })
      ).statusCode,
      200,
    );
    assert.equal(
      (await call("GET", "/api/me", undefined, viewer)).statusCode,
      401,
    );
  });
  await t.test("R11 bloqueo por cinco intentos fallidos", async () => {
    await call("POST", "/api/users", {
      username: "bloqueado",
      name: "Bloqueado",
      role: "sales",
      password: "Inicial-Bloqueo-2026!",
    });
    for (let i = 0; i < 5; i++)
      assert.equal(
        (
          await call("POST", "/api/login", {
            username: "bloqueado",
            password: "erronea",
          })
        ).statusCode,
        401,
      );
    assert.equal(
      (
        await call("POST", "/api/login", {
          username: "bloqueado",
          password: "Inicial-Bloqueo-2026!",
        })
      ).statusCode,
      401,
    );
  });
  await t.test(
    "R12 historial con actor entrada resultado, snapshots verificables sin claves",
    async () => {
      const rows = (await pool.query("SELECT * FROM events")).rows;
      const entry = rows.find((r) => r.action === "offer");
      assert.equal(entry.actor, "bryan");
      assert.equal(entry.input.unitPrice, 0);
      const snap = (
        await call("GET", `/api/work/snapshots/${entry.result.revision}`)
      ).json();
      assert.equal(snap.hash, entry.result.snapshotHash);
      assert.equal(snap.payload.offers[0].sourceId, sourceId);
      assert.ok(!JSON.stringify(rows).includes("Inicial-"));
      assert.ok(!JSON.stringify(rows).includes("Nueva-"));
      const hashes = (await pool.query("SELECT password_hash FROM users")).rows;
      assert.ok(hashes.every((x) => x.password_hash.startsWith("scrypt:")));
    },
  );
  await t.test("R12 demo aislada y carga no destructiva", async () => {
    const before = await readState(pool, "work");
    assert.equal((await call("POST", "/api/demo/seed", {})).statusCode, 200);
    assert.equal((await call("POST", "/api/demo/seed", {})).statusCode, 409);
    assert.deepEqual(await readState(pool, "work"), before);
    assert.ok(
      (await readState(pool, "demo")).state.ots.every((o) =>
        o.code.startsWith("DEMO-"),
      ),
    );
  });
  await t.test(
    "R12 reiniciar API conserva estado y sesión PostgreSQL",
    async () => {
      const second = await buildApp(pool);
      const r = await second.inject({
        method: "GET",
        url: "/api/work/state",
        headers: { cookie },
      });
      assert.equal(r.statusCode, 200);
      assert.equal(r.json().state.ots[0].code, "OT-INTEGRACION");
      await second.close();
    },
  );
  await t.test(
    "R11 no permite perder todos los administradores con cambios concurrentes",
    async () => {
      const id = (
        await pool.query("SELECT id FROM users WHERE username='bryan'")
      ).rows[0].id;
      const second = (
        await call("POST", "/api/users", {
          username: "segundo",
          name: "Segundo administrador de prueba",
          role: "admin",
          password: "Inicial-Segundo-2026!",
        })
      ).json();
      let c = await login("segundo", "Inicial-Segundo-2026!");
      await call(
        "POST",
        "/api/password",
        { current: "Inicial-Segundo-2026!", password: "Nueva-Segundo-2026!" },
        c,
      );
      c = await login("segundo", "Nueva-Segundo-2026!");
      const rs = await Promise.all([
        call("PATCH", `/api/users/${second.id}`, {
          role: "admin",
          active: false,
        }),
        call("PATCH", `/api/users/${id}`, { role: "admin", active: false }, c),
      ]);
      assert.equal(rs.filter((r) => r.statusCode === 200).length, 1);
      assert.equal(
        (
          await pool.query(
            "SELECT count(*)::int AS count FROM users WHERE role='admin' AND active",
          )
        ).rows[0].count,
        1,
      );
    },
  );
});
await test("R18 ejemplo público no concede acceso a API ni modifica trabajo", async () => {
  const before = await readState(pool, "work"),
    publicApp = await buildApp(pool, { staticDir: "dist" });
  const page = await publicApp.inject({ method: "GET", url: "/?ejemplo=1" });
  assert.equal(page.statusCode, 200);
  assert.match(page.body, /<html lang="es">/);
  for (const url of ["/api/work/state", "/api/demo/state", "/api/users"])
    assert.equal(
      (await publicApp.inject({ method: "GET", url })).statusCode,
      401,
    );
  assert.equal(
    (
      await publicApp.inject({
        method: "POST",
        url: "/api/work/commands",
        payload: {},
      })
    ).statusCode,
    401,
  );
  assert.deepEqual(await readState(pool, "work"), before);
  await publicApp.close();
});
await app.close();
await pool.end();
