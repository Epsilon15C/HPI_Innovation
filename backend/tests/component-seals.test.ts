import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { buildApp } from '../src/local/app.js';
import { migrate, pool } from '../src/local/store.js';
import {
  filterComponentCatalog,
  groupExcelRowsToComponents,
} from '../../shared/component-catalog.js';

const hasIsolatedDb = Boolean(process.env.DATABASE_URL);

test('SDD 060: groupExcelRowsToComponents agrupa 10 columnas del Excel en data + seals', () => {
  const entries = groupExcelRowsToComponents([
    {
      cylinderPn: '3128 3176 98',
      kitPn: '3128 2592 58',
      componentName: 'CILINDRO HIDRAULICO',
      aplicacion: 'LEVANTE DE TOLVA',
      model: 'S1D',
      brand: 'EPIROC',
      descripcion: 'LIMPIADOR',
      partNumber: 'AN-49',
      dimensions: 'ID 50 X OD 60',
      quantity: 1,
    },
    {
      cylinderPn: '3128 3176 98',
      kitPn: '',
      componentName: 'CILINDRO HIDRAULICO',
      aplicacion: 'LEVANTE DE TOLVA',
      model: 'S1D',
      brand: 'EPIROC',
      descripcion: 'ORING',
      partNumber: '568-256',
      dimensions: 'ID 55 X OD 60',
      quantity: 2,
    },
  ]);

  assert.equal(entries.length, 1);
  assert.equal(entries[0].data.descripcion, 'CILINDRO HIDRAULICO');
  assert.equal(entries[0].data.aplicacion, 'LEVANTE DE TOLVA');
  assert.equal(entries[0].data.parte, '3128 3176 98');
  assert.equal(entries[0].seals.kitPn, '3128 2592 58');
  assert.equal(entries[0].seals.items.length, 2);

  // filterComponentCatalog busca también por P/N normalizado y kitPn
  const fakeRow = {
    id: '1',
    code: 'CMP-000001',
    revision: 1,
    updatedAt: '',
    ...entries[0],
  };
  assert.equal(filterComponentCatalog([fakeRow], '3128-3176-98').length, 1);
  assert.equal(filterComponentCatalog([fakeRow], '3128259258').length, 1);
  assert.equal(filterComponentCatalog([fakeRow], 'AN-49').length, 1);
});

test('SDD 060: component_catalog.seals persiste sellos, import es idempotente y seal_kits ya no existe', async (t) => {
  if (!hasIsolatedDb) {
    t.skip('Requiere DATABASE_URL (test-db)');
    return;
  }

  await migrate();
  const app = buildApp();
  try {
    // Tabla seal_kits retirada
    const oldTbl = await pool.query("SELECT to_regclass('local_hpi.seal_kits') AS tbl");
    assert.equal(oldTbl.rows[0].tbl, null);
    assert.equal((await app.inject({ method: 'GET', url: '/api/local/seal-kits' })).statusCode, 404);

    const entries = [
      {
        data: {
          descripcion: 'CILINDRO HIDRAULICO',
          marca: 'KOMATSU',
          modelo: 'D16T',
          parte: '039259-001',
          aplicacion: 'LEVANTE DE TOLVA',
        },
        seals: {
          kitPn: 'SDK-039259',
          items: [
            { descripcion: 'LIMPIADOR', partNumber: 'AN-49', dimensions: 'ID 5-1/2"', quantity: 1 },
          ],
        },
      },
      {
        data: {
          descripcion: 'CILINDRO HIDRAULICO',
          marca: 'EPIROC',
          modelo: 'MT2200',
          parte: '',
          aplicacion: 'DIRECCION',
        },
        seals: {
          kitPn: '',
          items: [
            { descripcion: 'O RING', partNumber: 'MOR-110X3', dimensions: 'ID 110', quantity: 2 },
          ],
        },
      },
    ];

    const imp1 = await app.inject({
      method: 'POST',
      url: '/api/local/component-catalog/import',
      payload: { entries },
    });
    assert.equal(imp1.statusCode, 200, imp1.body);
    assert.equal(imp1.json().created, 2);

    const imp2 = await app.inject({
      method: 'POST',
      url: '/api/local/component-catalog/import',
      payload: { entries },
    });
    assert.equal(imp2.statusCode, 200);
    assert.equal(imp2.json().created, 0);
    assert.equal(imp2.json().updated, 2);

    const list = (await app.inject({ method: 'GET', url: '/api/local/component-catalog' })).json();
    const komatsu = list.find((r: any) => r.data.parte === '039259-001');
    assert.ok(komatsu);
    assert.equal(komatsu.seals.kitPn, 'SDK-039259');
    assert.equal(komatsu.seals.items.length, 1);

    // Editar con PUT actualiza seals
    const edited = await app.inject({
      method: 'PUT',
      url: '/api/local/component-catalog/' + komatsu.id,
      payload: {
        expectedRevision: komatsu.revision,
        data: komatsu.data,
        seals: {
          kitPn: 'SDK-039259-V2',
          items: [
            ...komatsu.seals.items,
            { descripcion: 'SELLO', partNumber: 'RTUB25', dimensions: '5.5"', quantity: 1 },
          ],
        },
      },
    });
    assert.equal(edited.statusCode, 200, edited.body);
    assert.equal(edited.json().seals.kitPn, 'SDK-039259-V2');
    assert.equal(edited.json().seals.items.length, 2);

    // Limpiar registros de prueba
    for (const row of list) {
      await app.inject({ method: 'DELETE', url: '/api/local/component-catalog/' + row.id });
    }
  } finally {
    await app.close();
  }
});
