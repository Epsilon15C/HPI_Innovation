import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { validateContent } from './domain.js';
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10 });
export async function transaction<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');
    const r = await fn(c);
    await c.query('COMMIT');
    return r;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
export async function migrate() {
  await pool.query(
    await readFile(new URL('../../sql/001_production_schema.sql', import.meta.url), 'utf8'),
  );
}
export async function seed(_path: string) {
  // Función de seed histórico deprecada; los datos de producción residen en local_hpi.saved_evaluations
}
