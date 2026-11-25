import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Value } from '@sinclair/typebox/value';
import { AssemblyViewSchema } from '../src/local/schemas/assembly-view.js';
import {
  EvaluationKeyParamsSchema,
  ExpectedRevisionBodySchema,
  SaveEvaluationBodySchema,
} from '../src/local/schemas/saved-evaluation.js';

test('SDD 056: AssemblyViewSchema (TypeBox) valida payloads válidos y rechaza campos extra o fuera de rango', () => {
  const valid = {
    schemaVersion: 1,
    modelVersion: 'basic-v1',
    parts: [
      {
        id: 'part-1',
        componentId: 'comp-1',
        family: 'camisa',
        label: 'Camisa',
        offset: [0, 0, 0],
      },
    ],
    points: [
      {
        id: 'pt-1',
        partId: 'part-1',
        position: [1, -2, 0.5],
        photoIds: ['photo-1'],
        observation: 'Desgaste superficial',
        workAssessment: 'minor',
      },
    ],
  };
  assert.equal(Value.Check(AssemblyViewSchema, valid), true);

  // Rechaza photoViews obsoleto por additionalProperties: false
  const withRetiredPhotoViews = {
    ...valid,
    points: [{ ...valid.points[0], photoViews: [] }],
  };
  assert.equal(Value.Check(AssemblyViewSchema, withRetiredPhotoViews), false);

  // Rechaza coordenadas fuera de rango [-100, 100]
  const outOfRange = {
    ...valid,
    parts: [{ ...valid.parts[0], offset: [250, 0, 0] }],
  };
  assert.equal(Value.Check(AssemblyViewSchema, outOfRange), false);
});

test('SDD 056: esquemas TypeBox de saved-evaluations validan params y bodies', () => {
  assert.equal(Value.Check(EvaluationKeyParamsSchema, { key: 'ev-123' }), true);
  assert.equal(Value.Check(EvaluationKeyParamsSchema, { key: '' }), false);

  assert.equal(Value.Check(ExpectedRevisionBodySchema, { expectedRevision: 1 }), true);
  assert.equal(Value.Check(ExpectedRevisionBodySchema, { expectedRevision: 0 }), false);

  assert.equal(
    Value.Check(SaveEvaluationBodySchema, {
      expectedRevision: 0,
      content: { id: 'ev-1', ot: '2345', cliente: 'HPI' },
    }),
    true,
  );
  assert.equal(
    Value.Check(SaveEvaluationBodySchema, {
      expectedRevision: -1,
      content: {},
    }),
    false,
  );
});
