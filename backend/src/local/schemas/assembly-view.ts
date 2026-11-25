import { Type, type Static } from '@sinclair/typebox';

const IdSchema = Type.String({ minLength: 1, maxLength: 200 });

export const BasicPieceSchema = Type.Union([
  Type.Literal('camisa'),
  Type.Literal('vastago'),
  Type.Literal('tapa'),
  Type.Literal('piston'),
  Type.Literal('intermedio'),
]);
export type BasicPiece = Static<typeof BasicPieceSchema>;

export const WorkAssessmentSchema = Type.Union([
  Type.Literal('good'),
  Type.Literal('minor'),
  Type.Literal('work'),
]);
export type WorkAssessment = Static<typeof WorkAssessmentSchema>;

export const AssemblyVectorSchema = Type.Tuple([
  Type.Number({ minimum: -100, maximum: 100 }),
  Type.Number({ minimum: -100, maximum: 100 }),
  Type.Number({ minimum: -100, maximum: 100 }),
]);
export type AssemblyVector = Static<typeof AssemblyVectorSchema>;

export const AssemblyPartSchema = Type.Object(
  {
    id: IdSchema,
    componentId: Type.Optional(IdSchema),
    family: BasicPieceSchema,
    label: Type.String({ maxLength: 200 }),
    offset: AssemblyVectorSchema,
  },
  { additionalProperties: false },
);
export type AssemblyPart = Static<typeof AssemblyPartSchema>;

export const AssemblyPointSchema = Type.Object(
  {
    id: IdSchema,
    partId: IdSchema,
    position: AssemblyVectorSchema,
    photoIds: Type.Array(IdSchema, { minItems: 1, maxItems: 200, uniqueItems: true }),
    observation: Type.String({ maxLength: 20000 }),
    workAssessment: Type.Optional(WorkAssessmentSchema),
    workAssessmentIndependent: Type.Optional(Type.Boolean()),
    workAssessmentSource: Type.Optional(Type.Object({}, { additionalProperties: true })),
    workAssessments: Type.Optional(
      Type.Array(WorkAssessmentSchema, { minItems: 1, maxItems: 2, uniqueItems: true }),
    ),
  },
  { additionalProperties: false },
);
export type AssemblyPoint = Static<typeof AssemblyPointSchema>;

export const AssemblyViewSchema = Type.Object(
  {
    schemaVersion: Type.Literal(1),
    modelVersion: Type.Literal('basic-v1'),
    parts: Type.Array(AssemblyPartSchema, { maxItems: 32 }),
    points: Type.Array(AssemblyPointSchema, { maxItems: 2000 }),
  },
  { additionalProperties: false },
);
export type AssemblyView = Static<typeof AssemblyViewSchema>;
