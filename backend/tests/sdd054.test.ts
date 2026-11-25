import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repoRoot = resolve(import.meta.dirname, '../..');
const hasHostWorkspace = existsSync(resolve(repoRoot, 'compose.yaml'));

test('SDD 054: frontend/package.json retira pdf-lib y conserva pizzip para Word', (t) => {
  if (!hasHostWorkspace) {
    t.skip('Solo aplica en el workspace host con frontend/package.json');
    return;
  }
  const pkg = JSON.parse(readFileSync(resolve(repoRoot, 'frontend/package.json'), 'utf8'));
  assert.equal(pkg.dependencies?.['pdf-lib'], undefined);
  assert.equal(pkg.devDependencies?.['pdf-lib'], undefined);
  assert.ok(pkg.dependencies?.['pizzip']);
});

test('SDD 054: compose.yaml usa postgres:17-alpine oficial sin Dockerfile.db ni servicios pool-*', (t) => {
  if (!hasHostWorkspace) {
    t.skip('Solo aplica en el workspace host con compose.yaml');
    return;
  }
  assert.equal(existsSync(resolve(repoRoot, 'backend/Dockerfile.db')), false);
  const compose = readFileSync(resolve(repoRoot, 'compose.yaml'), 'utf8');
  assert.match(compose, /postgres:17-alpine@sha256:/);
  for (const retired of [
    'hpi-informes-local-db-vector',
    'Dockerfile.db',
    'photo-proof-index',
    'pool-python',
    'pool-render',
  ]) {
    assert.ok(!compose.includes(retired), `compose.yaml no debe contener ${retired}`);
  }
});
