import { validateNames, buildDraw, findAssignment, sameSecret } from "./draw.mjs";

const json = (data, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const fail = (error, status) => json({ error }, status);
const safeDecode = (s) => { try { return decodeURIComponent(s ?? ""); } catch { return ""; } };

async function body(req) {
  if (!req.headers.get("content-type")?.includes("application/json")) return null;
  const text = await req.text();
  if (text.length > 20000) return null;
  try { return JSON.parse(text); } catch { return null; }
}

export async function createDraw(req, { store, secret, max }) {
  if (req.method !== "POST") return fail("Método no permitido.", 405);
  if (!secret || secret.length < 16) return fail("El organizador aún no está configurado.", 503);
  if (!sameSecret(safeDecode(req.headers.get("x-admin-secret")), secret)) return fail("Clave de organizador incorrecta.", 401);
  const data = await body(req);
  if (!data || typeof data.requestId !== "string") return fail("La petición no es válida.", 400);
  const { names, error } = validateNames(data.participants, max);
  if (error) return fail(error, 400);
  const current = await store.getWithMetadata("active", { type: "json" });
  if (current?.data.requestId === data.requestId) return fail("Este sorteo ya se había confirmado. Vuelve a pulsar para crear otro.", 409);
  const { record, credentials } = await buildDraw(names, data.requestId);
  // Una sola clave: el sorteo nuevo sustituye al anterior de forma atómica.
  const { modified } = await store.setJSON("active", record, current ? { onlyIfMatch: current.etag } : { onlyIfNew: true });
  if (!modified) return fail("Se ha creado otro sorteo a la vez. Inténtalo de nuevo.", 409);
  return json({ credentials }, 201);
}

export async function reveal(req, { store }) {
  if (req.method !== "POST") return fail("Método no permitido.", 405);
  const data = await body(req);
  const { name, password } = data ?? {};
  if (typeof name !== "string" || typeof password !== "string" || !name.trim() || !password || name.length > 100 || password.length > 100)
    return fail("Escribe tu nombre y tu contraseña.", 400);
  const record = await store.get("active", { type: "json" });
  const assignment = record && (await findAssignment(record, name, password));
  return assignment ? json({ assignment }) : fail("Nombre o contraseña incorrectos.", 401);
}
