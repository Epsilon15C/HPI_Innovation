import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { buildApp } from '../src/local/app.js';
import { migrate, pool } from '../src/local/store.js';
import { groupExcelRowsToSealKits } from '../../shared/seal-catalog.js';

const hasIsolatedDb = Boolean(process.env.DATABASE_URL);

test('SDD 059: groupExcelRowsToSealKits agrupa filas con y sin P/N cilindro', () => {
  const grouped = groupExcelRowsToSealKits([
    {
      cylinderPn: '3128 3176 98',
      kitPn: '3128 2592 58',
      componentName: 'CILINDRO DE LEVANTE',
      model: 'S1D',
      brand: 'EPIROC',
      descripcion: 'LIMPIADOR',
      partNumber: 'AN-49',
      dimensions: 'ID 50 X OD 60',
      quantity: 1,
    },
    {
      cylinderPn: '3128-3176-98',
      kitPn: '',
      componentName: 'CILINDRO DE LEVANTE',
      model: 'S1D',
      brand: 'EPIROC',
      descripcion: 'ORING',
      partNumber: '568-256',
      dimensions: 'ID 55 X OD 60',
      quantity: 2,
    },
    {
      cylinderPn: '',
      kitPn: 'SDK-56019157',
      componentName: 'CILINDRO HIDRAULICO DE LEVANTE',
      model: 'LH203',
      brand: 'SANDVICK',
      descripcion: 'U SEAL',
      partNumber: 'MRTUB-90X105',
      dimensions: 'ID 90 X OD 105',
      quantity: 1,
    },
  ]);

  assert.equal(grouped.length, 2);
  assert.equal(grouped[0].cylinderPn, '3128 3176 98');
  assert.equal(grouped[0].kitPn, '3128 2592 58');
  assert.equal(grouped[0].items.length, 2);
  assert.equal(grouped[1].cylinderPn, '');
  assert.equal(grouped[1].kitPn, 'SDK-56019157');
  assert.equal(grouped[1].items.length, 1);
});

test('SDD 059: API /api/local/seal-kits soporta import idempotente, lookup normalizado, fallback y CRUD', async (t) => {
  if (!hasIsolatedDb) {
    t.skip('Requiere DATABASE_URL (test-db)');
    return;
  }

  await migrate();
  const app = buildApp();
  try {
    const kits = [
      {
        cylinderPn: '3128 3176 98',
        kitPn: '3128 2592 58',
        componentName: 'CILINDRO HIDRAULICO DE LEVANTE',
        model: 'S1D',
        brand: 'EPIROC',
        items: [
          { descripcion: 'LIMPIADOR', partNumber: 'AN-49', dimensions: 'ID 50 X OD 60', quantity: 1 },
          { descripcion: 'ORING', partNumber: '568-256', dimensions: 'ID 55 X OD 60', quantity: 2 },
        ],
      },
      {
        cylinderPn: '',
        kitPn: 'SDK-56019157',
        componentName: 'CILINDRO HIDRAULICO DE LEVANTE',
        model: 'LH203',
        brand: 'SANDVICK',
        items: [
          { descripcion: 'U SEAL', partNumber: 'MRTUB-90', dimensions: 'ID 90 X OD 105', quantity: 1 },
        ],
      },
    ];

    const first = await app.inject({
      method: 'POST',
      url: '/api/local/seal-kits/import',
      payload: { kits },
    });
    assert.equal(first.statusCode, 200, first.body);
    assert.equal(first.json().created, 2);
    assert.equal(first.json().updated, 0);

    // Reimportar los mismos datos es idempotente (0 creados, 2 actualizados)
    const second = await app.inject({
      method: 'POST',
      url: '/api/local/seal-kits/import',
      payload: { kits },
    });
    assert.equal(second.statusCode, 200);
    assert.equal(second.json().created, 0);
    assert.equal(second.json().updated, 2);

    // Lookup normalizado por P/N cilindro (guiones/minúsculas)
    const exact = await app.inject({
      method: 'GET',
      url: '/api/local/seal-kits/lookup?pn=3128-3176-98',
    });
    assert.equal(exact.statusCode, 200);
    assert.equal(exact.json().matchType, 'exact_pn');
    assert.equal(exact.json().matches.length, 1);
    assert.equal(exact.json().matches[0].data.kitPn, '3128 2592 58');
    assert.equal(exact.json().matches[0].data.items.length, 2);

    // Fallback por modelo/marca cuando no hay P/N cilindro
    const fallback = await app.inject({
      method: 'GET',
      url: '/api/local/seal-kits/lookup?pn=NOEXISTE&model=LH203&brand=SANDVICK',
    });
    assert.equal(fallback.statusCode, 200);
    assert.equal(fallback.json().matchType, 'fallback_model');
    assert.equal(fallback.json().matches[0].data.kitPn, 'SDK-56019157');

    // Alta y edición manual con CAS + eliminación
    const id = randomUUID();
    const created = await app.inject({
      method: 'PUT',
      url: '/api/local/seal-kits/' + id,
      payload: {
        expectedRevision: 0,
        data: {
          cylinderPn: '039259-001',
          kitPn: '',
          componentName: 'CILINDRO LEVANTE TOLVA',
          model: 'D16T',
          brand: 'KOMATSU',
          items: [{ descripcion: 'SELLO', partNumber: 'RTUB25', dimensions: '5.5"', quantity: 1 }],
        },
      },
    });
    assert.equal(created.statusCode, 200, created.body);
    assert.equal(created.json().revision, 1);

    const conflict = await app.inject({
      method: 'PUT',
      url: '/api/local/seal-kits/' + id,
      payload: { expectedRevision: 99, data: created.json().data },
    });
    assert.equal(conflict.statusCode, 409);

    const del = await app.inject({ method: 'DELETE', url: '/api/local/seal-kits/' + id });
    assert.equal(del.statusCode, 200);
    assert.equal(del.json().ok, true);
  } finally {
    await app.close();
    await pool.query('DELETE FROM local_hpi.seal_kits');
  }
});
