import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import {
  createIntake,
  controlIntake,
  readIntakeCheckpoints,
} from "../src/server/intake.js";
const url = process.env.TEST_DATABASE_URL;
if (!url || new URL(url).pathname != "/hpi_quotes_test")
  throw Error("Sólo hpi_quotes_test");
const pool = new Pool({ connectionString: url, max: 2 });
try {
  const sources = [];
  for (let n = 0; n < 2; n++) {
    const src = await createIntake(pool, {
      space: "work",
      actor: "fixture-checkpoint",
      title: "Checkpoint sintético " + n,
      filename: "checkpoint.txt",
      mime: "text/plain",
      bytes: Buffer.from("texto sintético"),
      context: { purpose: "auto", otId: null, requestId: null, language: "es" },
      key: randomUUID(),
    });
    await controlIntake(pool, "work", src.id, "cancel", "fixture-checkpoint");
    sources.push(src);
  }
  const expectedRun = randomUUID();
  let attempt = 0;
  for (const [sourceId, status] of [
    [sources[0].id, "failed"],
    [sources[0].id, "cancelled"],
    [sources[0].id, "succeeded"],
    [sources[1].id, "failed"],
  ]) {
    const run = attempt === 0 ? expectedRun : randomUUID();
    attempt++;
    await pool.query(
      "INSERT INTO intake_runs(id,source_id,attempt,status) VALUES($1,$2,$3,$4)",
      [run, sourceId, attempt, status],
    );
    for (let n = 0; n < 3; n++) {
      const payload: any = {
        request: { messages: [] },
        profile: {},
        response: {
          choices: [
            {
              finish_reason: n === 2 ? "length" : "stop",
              message: { content: "{}" },
            },
          ],
        },
      };
      if (n === 1) payload.validationError = "cita inválida";
      await pool.query(
        "INSERT INTO intake_model_calls(run_id,ordinal,attempt,payload) VALUES($1,$2,1,$3)",
        [run, n, payload],
      );
    }
  }
  const rows = await readIntakeCheckpoints(pool, {
    id: sources[0].id,
    runId: randomUUID(),
  } as any);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].runId, expectedRun);
  assert.equal(rows[0].ordinal, 0);
  console.log(
    JSON.stringify({
      checks: 4,
      onlySameSource: true,
      failedRunAccepted: true,
      cancelledOrSuccessfulExcluded: true,
      invalidOrTruncatedExcluded: true,
    }),
  );
} finally {
  await pool.end();
}
