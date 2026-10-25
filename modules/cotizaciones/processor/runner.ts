import { Pool } from "pg";
import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import {
  claimIntake,
  heartbeatIntake,
  publishIntake,
  failIntake,
  recordIntakeCall,
  recordIntakeModelError,
  readIntakeCheckpoints,
  type Claim,
} from "../src/server/intake.js";

const connection = process.env.DATABASE_URL;
if (!connection) throw Error("DATABASE_URL requerida");
const database = new URL(connection).pathname;
if (
  database !==
  (process.env.PROCESSOR_TEST === "1" ? "/hpi_quotes_test" : "/hpi_quotes")
)
  throw Error("Base de datos no permitida para este worker");
const pool = new Pool({ connectionString: connection, max: 3 });
let stopping = false,
  killCurrent: (() => void) | undefined;
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    stopping = true;
    killCurrent?.();
  });
async function processSource(claim: Claim) {
  const checkpoints = await readIntakeCheckpoints(pool, claim);
  const child = spawn("python", ["processor/process.py"], {
    stdio: ["pipe", "pipe", "pipe"],
    detached: true,
  });
  let progress = 1,
    stage = "starting",
    bundle: unknown,
    outputError: string | undefined,
    stderr = "",
    savedError: unknown;
  let saved = Promise.resolve(),
    checking = false;
  const kill = () => {
    if (child.pid) {
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch {
        child.kill("SIGTERM");
      }
    }
  };
  killCurrent = kill;
  const heartbeat = setInterval(async () => {
    if (checking) return;
    checking = true;
    try {
      if (!(await heartbeatIntake(pool, claim, progress, stage))) {
        outputError = "La ejecución fue cancelada o su lease venció";
        kill();
      }
    } catch {
      outputError = "No se pudo renovar el lease";
      kill();
    } finally {
      checking = false;
    }
  }, 10000);
  const lines = createInterface({ input: child.stdout });
  lines.on("line", (line) => {
    try {
      const item = JSON.parse(line);
      if (item.event === "progress") {
        progress = Number(item.progress);
        stage = String(item.stage);
      } else if (item.event === "model_call") {
        saved = saved
          .then(() => recordIntakeCall(pool, claim, item))
          .then(() => {})
          .catch((error) => {
            savedError = error;
            kill();
          });
      } else if (item.event === "model_error") {
        saved = saved
          .then(() => recordIntakeModelError(pool, claim, item))
          .then(() => {})
          .catch((error) => {
            savedError = error;
            kill();
          });
      } else if (item.event === "result") bundle = item.bundle;
      else if (item.event === "error")
        outputError = String(item.error).slice(0, 1500);
    } catch {
      outputError = "El procesador emitió un evento inválido";
      kill();
    }
  });
  child.stderr.on("data", (value) => {
    stderr = (stderr + value.toString()).slice(-1500);
  });
  child.stdin.on("error", () => {});
  child.stdin.end(
    JSON.stringify({
      filename: claim.filename,
      mime: claim.mime,
      context: claim.context,
      bytesBase64: claim.bytes.toString("base64"),
      checkpoints,
    }),
  );
  try {
    const code = await new Promise<number | null>((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    });
    await saved;
    if (savedError) throw savedError;
    if (code !== 0 || !bundle)
      throw Error(outputError ?? `Procesador interrumpido. ${stderr}`);
    if (!(await heartbeatIntake(pool, claim, 98, "saving")))
      throw Error("La ejecución fue cancelada o su lease venció");
    await publishIntake(pool, claim, bundle);
    console.log(
      JSON.stringify({
        sourceId: claim.id,
        runId: claim.runId,
        status: "succeeded",
      }),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    try {
      await failIntake(pool, claim, message);
    } catch {
      /* Cancelación/lease vencido conserva su estado. */
    }
    console.error(
      JSON.stringify({
        sourceId: claim.id,
        runId: claim.runId,
        status: "interrupted",
        error: message.slice(0, 1500),
      }),
    );
  } finally {
    clearInterval(heartbeat);
    lines.close();
    killCurrent = undefined;
  }
}
while (!stopping) {
  try {
    const claim = await claimIntake(pool);
    if (claim) await processSource(claim);
    else await new Promise((resolve) => setTimeout(resolve, 1500));
  } catch (error) {
    console.error(
      JSON.stringify({
        status: "queue-unavailable",
        error: error instanceof Error ? error.message : String(error),
      }),
    );
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
}
await pool.end();
