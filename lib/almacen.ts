import { createHash, randomBytes } from "node:crypto";

// Almacenamiento compartido entre instancias y despliegues serverless.
export async function redis(...command: (string | number)[]): Promise<any> {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("Falta configurar el almacenamiento del sorteo.");
  const response = await fetch(url, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: JSON.stringify(command), cache: "no-store" });
  if (!response.ok) throw new Error("No se pudo acceder al almacenamiento.");
  const data = await response.json();
  if (data.error) throw new Error("Error del almacenamiento.");
  return data.result;
}
export const hash = (value: string) => createHash("sha256").update(value).digest("hex");
export const clave = () => randomBytes(24).toString("base64url");
export function origenValido(request: Request) {
  const origin = request.headers.get("origin");
  try { const parsed = new URL(origin || ""); return (parsed.protocol === "https:" || parsed.protocol === "http:") && parsed.host === request.headers.get("host"); } catch { return false; }
}
export const cabeceras = { "Cache-Control": "no-store, max-age=0", "X-Content-Type-Options": "nosniff" };
export async function cuerpo(request: Request) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > 16384) throw new Error("Solicitud demasiado grande.");
  const text = await request.text();
  if (text.length > 16384) throw new Error("Solicitud demasiado grande.");
  return JSON.parse(text);
}
