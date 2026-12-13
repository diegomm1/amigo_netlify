import { randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
const kdf = promisify(scrypt);
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // sin i, l, o, 0, 1

export const clean = (s) => s.normalize("NFKC").trim().replace(/\s+/g, " ");
export const keyOf = (s) => clean(s).toLocaleLowerCase("es");

export function validateNames(list, max = 100) {
  if (!Array.isArray(list) || list.some((n) => typeof n !== "string")) return { error: "La lista de participantes no es válida." };
  const names = list.map(clean);
  if (names.length < 2) return { error: "Necesitas al menos dos participantes." };
  if (names.length > max) return { error: `El máximo es de ${max} participantes.` };
  if (names.some((n) => !n)) return { error: "No puede haber nombres vacíos." };
  if (names.some((n) => n.length > 50)) return { error: "Cada nombre puede tener 50 caracteres como máximo." };
  if (new Set(names.map(keyOf)).size !== names.length) return { error: "Hay nombres repetidos." };
  return { names };
}

// Sattolo: un único ciclo, así nadie se regala a sí mismo.
export function sattolo(n) {
  const to = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = randomInt(i);
    [to[i], to[j]] = [to[j], to[i]];
  }
  return to;
}

export const newPassword = () =>
  Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("").match(/.{4}/g).join("-");
const normPass = (p) => p.trim().toLowerCase();

export async function buildDraw(names, requestId) {
  const to = sattolo(names.length);
  const passwords = new Set();
  while (passwords.size < names.length) passwords.add(newPassword());
  const list = [...passwords];
  const people = await Promise.all(names.map(async (name, i) => {
    const salt = randomBytes(16).toString("hex");
    const hash = (await kdf(list[i], salt, 32)).toString("hex");
    return { name, salt, hash, to: to[i] };
  }));
  return {
    record: { id: randomUUID(), requestId, createdAt: new Date().toISOString(), people },
    credentials: names.map((name, i) => ({ name, password: list[i] })),
  };
}

export async function findAssignment(record, name, password) {
  const person = record.people.find((p) => keyOf(p.name) === keyOf(name));
  // Se calcula scrypt aunque el nombre no exista, para no delatarlo por el tiempo.
  const hash = await kdf(normPass(password), person?.salt ?? "x", 32);
  if (!person || !timingSafeEqual(hash, Buffer.from(person.hash, "hex"))) return null;
  return record.people[person.to].name;
}

export function sameSecret(a, b) {
  const h = (s) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(a), h(b));
}
