import { createReadStream, createWriteStream } from "node:fs";
import { access, mkdir, rename } from "node:fs/promises";
import { pipeline } from "node:stream/promises";
import { createHash } from "node:crypto";
const filename = "qwen3-4b-instruct-q4_k_m.gguf",
  expected = "3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597",
  target = "/model-cache/" + filename;
async function hash(path) {
  const digest = createHash("sha256");
  for await (const chunk of createReadStream(path)) digest.update(chunk);
  return digest.digest("hex");
}
await mkdir("/model-cache", { recursive: true });
let exists = false;
try {
  await access(target);
  exists = true;
} catch {}
if (exists) {
  if ((await hash(target)) !== expected)
    throw Error("Caché existente no coincide; se conserva para revisar");
  console.log("Caché GGUF verificada; sin copia nueva.");
} else {
  const temporary = target + ".partial-" + process.pid;
  await pipeline(
    createReadStream("/input-models/" + filename),
    createWriteStream(temporary, { flags: "wx" }),
  );
  if ((await hash(temporary)) !== expected)
    throw Error("Hash incorrecto; archivo parcial conservado y no activado");
  await rename(temporary, target);
  console.log("Caché GGUF creada y SHA-256 verificado.");
}
