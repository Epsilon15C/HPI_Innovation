import { Type, type Static } from '@sinclair/typebox';

export const SealItemSchema = Type.Object(
  {
    descripcion: Type.String({ minLength: 1, maxLength: 200 }),
    partNumber: Type.String({ maxLength: 120 }),
    dimensions: Type.String({ maxLength: 200 }),
    quantity: Type.Integer({ minimum: 1, maximum: 999 }),
  },
  { additionalProperties: false },
);
export type SealItemInput = Static<typeof SealItemSchema>;

export const SealKitDataSchema = Type.Object(
  {
    cylinderPn: Type.String({ maxLength: 120 }),
    kitPn: Type.String({ maxLength: 120 }),
    componentName: Type.String({ maxLength: 200 }),
    model: Type.String({ maxLength: 120 }),
    brand: Type.String({ maxLength: 120 }),
    items: Type.Array(SealItemSchema, { maxItems: 200 }),
  },
  { additionalProperties: false },
);
export type SealKitDataInput = Static<typeof SealKitDataSchema>;

export const SaveSealKitBodySchema = Type.Object(
  {
    expectedRevision: Type.Integer({ minimum: 0 }),
    data: SealKitDataSchema,
  },
  { additionalProperties: false },
);

export const ImportSealKitsBodySchema = Type.Object(
  {
    kits: Type.Array(SealKitDataSchema, { minItems: 1, maxItems: 1000 }),
  },
  { additionalProperties: false },
);

export const LookupSealKitsQuerySchema = Type.Object(
  {
    pn: Type.Optional(Type.String({ maxLength: 120 })),
    model: Type.Optional(Type.String({ maxLength: 120 })),
    brand: Type.Optional(Type.String({ maxLength: 120 })),
    q: Type.Optional(Type.String({ maxLength: 120 })),
  },
  { additionalProperties: true },
);
