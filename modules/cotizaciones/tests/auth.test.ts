import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  verifyPassword,
  canWrite,
  canManage,
} from "../src/server/auth.js";
test("R11 contraseña con hash y sal; verificación sin texto plano", () => {
  const a = hashPassword("Clave-local-2026!"),
    b = hashPassword("Clave-local-2026!");
  assert.notEqual(a, b);
  assert.ok(!a.includes("Clave-local"));
  assert.ok(verifyPassword("Clave-local-2026!", a));
  assert.ok(!verifyPassword("incorrecta", a));
});
test("R11 lectura no escribe; sólo administrador gestiona usuarios", () => {
  assert.equal(canWrite("viewer"), false);
  assert.equal(canWrite("sales"), true);
  assert.equal(canManage("sales"), false);
  assert.equal(canManage("admin"), true);
});
