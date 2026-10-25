// Comprobación no destructiva sobre los casos sintéticos restaurados.
import assert from "node:assert/strict";
import { Pool } from "pg";
import { buildApp } from "../src/server/app.js";
const url = process.env.TEST_DATABASE_URL;
if (!url || new URL(url).pathname != "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: url, max: 2 }),
  app = await buildApp(pool);
await app.ready();
try {
  const source = (
    await pool.query(
      "select id,current_run from intake_sources where title='EVAL 1.1 · quote-500.tsv' and status='succeeded'",
    )
  ).rows[0];
  assert.ok(source);
  const path = `/api/work/intakes/${source.id}/runs/${source.current_run}/trace`;
  assert.equal(
    (await app.inject({ method: "GET", url: path })).statusCode,
    401,
  );
  const login = await app.inject({
    method: "POST",
    url: "/api/login",
    payload: {
      username: "intake-viewer",
      password: "TEST-sólo-base-desechable-2026",
    },
  });
  assert.equal(login.statusCode, 200);
  const cookie = login.headers["set-cookie"]!.toString().split(";")[0],
    get = (url: string) =>
      app.inject({ method: "GET", url, headers: { cookie } });
  const first = await get(path + "?section=rows&limit=20");
  assert.equal(first.statusCode, 200, first.body);
  const page = first.json();
  assert.equal(page.total, 500);
  assert.equal(page.rows.length, 20);
  assert.equal(page.nextOffset, 20);
  const second = await get(path + "?section=rows&limit=20&offset=20");
  assert.equal(second.json().rows[0].ordinal, 20);
  assert.equal((await get(path.replace("/work/", "/demo/"))).statusCode, 404);
  assert.equal(
    (await get(path.replace(source.current_run, source.id))).statusCode,
    404,
  );
  assert.equal((await get(path + "?limit=21")).statusCode, 422);
  const calls = (await get(path + "?section=calls")).json();
  assert.equal(calls.total, 0); // Lector estándar: no llamada LLM ficticia.
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url: `/api/work/intakes/${source.id}/review`,
        headers: { cookie },
        payload: {},
      })
    ).statusCode,
    403,
  );
  console.log(
    JSON.stringify({
      checks: 9,
      synthetic: true,
      destructive: false,
      historyPagination: 500,
      viewerReadOnly: true,
      foreignRunBlocked: true,
    }),
  );
} finally {
  await app.close();
  await pool.end();
}
