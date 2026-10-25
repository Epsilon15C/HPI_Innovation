import { Pool } from "pg";
import { createHash } from "node:crypto";
import {
  emptyState,
  applyCommand,
  StateSchema,
  type State,
} from "../shared/domain.js";
export const digest = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
export async function migrate(pool: Pool) {
  await pool.query(`
 CREATE TABLE IF NOT EXISTS users(id uuid PRIMARY KEY, username text UNIQUE NOT NULL, name text NOT NULL, role text NOT NULL CHECK(role IN ('admin','sales','viewer')), password_hash text NOT NULL, active boolean NOT NULL DEFAULT true, must_change boolean NOT NULL DEFAULT true, failed integer NOT NULL DEFAULT 0, locked_until timestamptz);
 CREATE TABLE IF NOT EXISTS sessions(token_hash text PRIMARY KEY,user_id uuid NOT NULL REFERENCES users(id),expires_at timestamptz NOT NULL);
 CREATE TABLE IF NOT EXISTS workspaces(name text PRIMARY KEY CHECK(name IN ('work','demo')), revision integer NOT NULL, payload jsonb NOT NULL);
 CREATE TABLE IF NOT EXISTS snapshots(workspace text NOT NULL,revision integer NOT NULL,payload jsonb NOT NULL,hash text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(workspace,revision));
 CREATE TABLE IF NOT EXISTS events(id bigserial PRIMARY KEY, workspace text, actor text NOT NULL, action text NOT NULL, input jsonb NOT NULL, result jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS commands(workspace text NOT NULL,key text NOT NULL,request_hash text NOT NULL,revision integer NOT NULL,PRIMARY KEY(workspace,key));
 CREATE TABLE IF NOT EXISTS attachments(id uuid PRIMARY KEY,workspace text NOT NULL,source_id text NOT NULL,name text NOT NULL,mime text NOT NULL,size integer NOT NULL,sha256 text NOT NULL,bytes bytea NOT NULL,actor text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
 CREATE TABLE IF NOT EXISTS notifications(id bigserial PRIMARY KEY,workspace text NOT NULL,reminder_id text NOT NULL,due_at text NOT NULL,owner text NOT NULL,note text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(workspace,reminder_id,due_at));
 CREATE TABLE IF NOT EXISTS extractions(id uuid PRIMARY KEY,workspace text NOT NULL,source_id text NOT NULL,actor text NOT NULL,provider text NOT NULL DEFAULT 'manual-json',input_hash text NOT NULL,payload jsonb NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
 CREATE INDEX IF NOT EXISTS events_workspace_date ON events(workspace,created_at DESC);
 `);
  for (const name of ["work", "demo"]) {
    await pool.query(
      "INSERT INTO workspaces VALUES($1,0,$2) ON CONFLICT DO NOTHING",
      [name, emptyState()],
    );
    await pool.query(
      "INSERT INTO snapshots(workspace,revision,payload,hash) VALUES($1,0,$2,$3) ON CONFLICT DO NOTHING",
      [name, emptyState(), digest(emptyState())],
    );
  }
}
export async function readState(pool: Pool, space: string) {
  const row = (
    await pool.query("SELECT revision,payload FROM workspaces WHERE name=$1", [
      space,
    ])
  ).rows[0];
  return { revision: row.revision, state: StateSchema.parse(row.payload) };
}
export async function execute(
  pool: Pool,
  space: string,
  actor: string,
  key: string,
  revision: number,
  input: unknown,
) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const row = (
      await db.query(
        "SELECT revision,payload FROM workspaces WHERE name=$1 FOR UPDATE",
        [space],
      )
    ).rows[0];
    const old = (
      await db.query("SELECT * FROM commands WHERE workspace=$1 AND key=$2", [
        space,
        key,
      ])
    ).rows[0];
    if (old) {
      if (old.request_hash !== digest(input))
        throw Object.assign(
          new Error("Clave de idempotencia reutilizada con otra entrada"),
          { statusCode: 409 },
        );
      await db.query("COMMIT");
      return { revision: old.revision, replayed: true };
    }
    if (row.revision !== revision)
      throw Object.assign(
        new Error(
          "Otro usuario guardó cambios. Actualiza y vuelve a intentar.",
        ),
        { statusCode: 409 },
      );
    const next = applyCommand(StateSchema.parse(row.payload), input),
      rev = revision + 1;
    await db.query(
      "UPDATE workspaces SET revision=$2,payload=$3 WHERE name=$1",
      [space, rev, next],
    );
    await db.query(
      "INSERT INTO snapshots(workspace,revision,payload,hash) VALUES($1,$2,$3,$4)",
      [space, rev, next, digest(next)],
    );
    await db.query(
      "INSERT INTO events(workspace,actor,action,input,result) VALUES($1,$2,$3,$4,$5)",
      [
        space,
        actor,
        (input as any).type,
        input,
        { revision: rev, snapshotHash: digest(next) },
      ],
    );
    await db.query("INSERT INTO commands VALUES($1,$2,$3,$4)", [
      space,
      key,
      digest(input),
      rev,
    ]);
    await db.query("COMMIT");
    return { revision: rev, replayed: false };
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}
export async function tick(pool: Pool, now = new Date().toISOString()) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    const rows = (await db.query("SELECT * FROM workspaces FOR UPDATE")).rows;
    for (const row of rows) {
      const s = StateSchema.parse(row.payload);
      for (const r of s.reminders.filter((x) => !x.done && x.dueAt <= now)) {
        const inserted = await db.query(
          "INSERT INTO notifications(workspace,reminder_id,due_at,owner,note) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id",
          [row.name, r.id, r.dueAt, r.owner, r.note],
        );
        if (inserted.rowCount)
          await db.query(
            "INSERT INTO events(workspace,actor,action,input,result) VALUES($1,$2,$3,$4,$5)",
            [
              row.name,
              "sistema",
              "reminderDue",
              { reminderId: r.id, dueAt: r.dueAt },
              { notificationId: inserted.rows[0].id, owner: r.owner },
            ],
          );
      }
    }
    await db.query("DELETE FROM sessions WHERE expires_at<now()");
    await db.query("COMMIT");
  } catch (e) {
    await db.query("ROLLBACK");
    throw e;
  } finally {
    db.release();
  }
}
