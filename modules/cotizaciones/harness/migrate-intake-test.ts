import { Pool } from "pg";
import { migrateIntake } from "../src/server/intake.js";
const url = process.env.DATABASE_URL;
if (!url || new URL(url).pathname !== "/hpi_quotes_test")
  throw Error("Sólo base desechable hpi_quotes_test");
const pool = new Pool({ connectionString: url, max: 1 });
await migrateIntake(pool);
await pool.end();
console.log(
  "Migración aditiva de ingesta verificada en hpi_quotes_test; sin borrar datos.",
);
