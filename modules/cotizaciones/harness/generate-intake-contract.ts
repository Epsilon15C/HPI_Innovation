import { writeFileSync } from "node:fs";
import { z } from "zod";
import {
  modelOutputSchema,
  CONTRACT_VERSION,
} from "../src/shared/intake-contract.js";
writeFileSync(
  "contracts/model-output.v1.schema.json",
  JSON.stringify(
    { ...z.toJSONSchema(modelOutputSchema), title: CONTRACT_VERSION },
    null,
    2,
  ) + "\n",
);
