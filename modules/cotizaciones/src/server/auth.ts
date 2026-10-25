import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
export function hashPassword(p: string): string {
  if (p.length < 12 || p.length > 128)
    throw new Error("Usa entre 12 y 128 caracteres");
  const salt = randomBytes(16).toString("hex");
  return `scrypt:${salt}:${scryptSync(p, salt, 64).toString("hex")}`;
}
export function verifyPassword(p: string, hash: string): boolean {
  try {
    const [kind, salt, value] = hash.split(":");
    if (kind !== "scrypt" || !salt || !value || p.length > 128) return false;
    const expected = Buffer.from(value, "hex"),
      actual = scryptSync(p, salt, 64);
    return (
      expected.length === actual.length && timingSafeEqual(expected, actual)
    );
  } catch {
    return false;
  }
}
export function canWrite(role: string): boolean {
  return role === "admin" || role === "sales";
}
export function canManage(role: string): boolean {
  return role === "admin";
}
