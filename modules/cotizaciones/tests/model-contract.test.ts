import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { z } from "zod";
import {
  modelOutputSchema,
  CONTRACT_VERSION,
} from "../src/shared/intake-contract.js";

test("R26 el contrato JSON de Python/LLM conserva todos los campos y límites de Zod", () => {
  const workerContract = JSON.parse(
    readFileSync(
      new URL("../contracts/model-output.v1.schema.json", import.meta.url),
      "utf8",
    ),
  );
  assert.deepEqual(
    workerContract,
    {
      ...z.toJSONSchema(modelOutputSchema, { target: "draft-2020-12" }),
      title: CONTRACT_VERSION,
    },
    "Regenera el contrato desde Zod; no mantengas otro esquema a mano",
  );
});
