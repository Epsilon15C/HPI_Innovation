import { Type, type Static } from '@sinclair/typebox';

export const ComponentSealItemSchema = Type.Object(
  {
    descripcion: Type.String({ minLength: 1, maxLength: 200 }),
    partNumber: Type.String({ maxLength: 120 }),
    dimensions: Type.String({ maxLength: 200 }),
    quantity: Type.Integer({ minimum: 1, maximum: 999 }),
  },
  { additionalProperties: false },
);

export const ComponentSealsSchema = Type.Object(
  {
    kitPn: Type.String({ maxLength: 120 }),
    items: Type.Array(ComponentSealItemSchema, { maxItems: 200 }),
  },
  { additionalProperties: false },
);
export type ComponentSealsInput = Static<typeof ComponentSealsSchema>;

export const ComponentDataImportSchema = Type.Object(
  {
    descripcion: Type.String({ minLength: 1, maxLength: 300 }),
    marca: Type.String({ maxLength: 250 }),
    modelo: Type.String({ maxLength: 250 }),
    parte: Type.String({ maxLength: 250 }),
    aplicacion: Type.String({ maxLength: 300 }),
  },
  { additionalProperties: false },
);

export const ImportComponentsBodySchema = Type.Object(
  {
    entries: Type.Array(
      Type.Object(
        {
          data: ComponentDataImportSchema,
          seals: Type.Optional(ComponentSealsSchema),
        },
        { additionalProperties: false },
      ),
      { minItems: 1, maxItems: 1000 },
    ),
  },
  { additionalProperties: false },
);
