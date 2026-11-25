import { Type, type Static } from '@sinclair/typebox';
import { AssemblyViewSchema } from './assembly-view.js';

export const EvaluationKeyParamsSchema = Type.Object({
  key: Type.String({ minLength: 1, maxLength: 100 }),
});
export type EvaluationKeyParams = Static<typeof EvaluationKeyParamsSchema>;

export const SaveEvaluationBodySchema = Type.Object(
  {
    expectedRevision: Type.Integer({ minimum: 0 }),
    content: Type.Object(
      {
        assemblyView: Type.Optional(AssemblyViewSchema),
        appliedReportSuggestions: Type.Optional(Type.Array(Type.Unknown())),
      },
      { additionalProperties: true },
    ),
  },
  { additionalProperties: false },
);
export type SaveEvaluationBody = Static<typeof SaveEvaluationBodySchema>;

export const ExpectedRevisionBodySchema = Type.Object(
  {
    expectedRevision: Type.Integer({ minimum: 1 }),
  },
  { additionalProperties: false },
);
export type ExpectedRevisionBody = Static<typeof ExpectedRevisionBodySchema>;
