import { NextResponse } from "next/server";
import { redis, hash, origenValido, cabeceras, cuerpo } from "@/lib/almacen";
export const runtime = "nodejs";
const respuesta = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: cabeceras });
const formato = (v: unknown): v is string => typeof v === "string" && /^[A-Za-z0-9_-]{32}$/.test(v);
export async function POST(request: Request) {
  if (!origenValido(request)) return respuesta({ error: "Origen no permitido." }, 403);
  try {
    const data = await cuerpo(request);
    if (!formato(data.codigoSorteo)) return respuesta({ error: "Código de sorteo no válido." }, 400);
    const key = `sorteo:${data.codigoSorteo}`;
    if (data.accion === "listar") {
      const raw = await redis("GET", key);
      if (!raw) return respuesta({ error: "Sorteo no encontrado." }, 404);
      const participantes = JSON.parse(raw) as { nombre: string }[];
      return respuesta({ nombres: participantes.map(p => p.nombre) });
    }
    if (data.accion !== "consultar" || typeof data.nombre !== "string" || data.nombre.length > 60 || !formato(data.contrasena)) return respuesta({ error: "Datos incorrectos." }, 400);
    // Límite compartido por participante, aplicado de forma atómica incluso en peticiones paralelas.
    const script = `local n=redis.call('INCR',KEYS[2]); if n==1 then redis.call('EXPIRE',KEYS[2],900) end; if n>10 then return {'limite'} end; local raw=redis.call('GET',KEYS[1]); if not raw then return {'incorrecto'} end; for _,p in ipairs(cjson.decode(raw)) do if p.nombre==ARGV[1] and p.hash==ARGV[2] then redis.call('DEL',KEYS[2]); return {'ok',p.amigo} end end; return {'incorrecto'}`;
    const result = await redis("EVAL", script, 2, key, `intentos:${hash(data.codigoSorteo + ":" + data.nombre.toLocaleLowerCase("es"))}`, data.nombre, hash(data.contrasena));
    if (result[0] === "limite") return respuesta({ error: "Demasiados intentos. Prueba de nuevo en 15 minutos." }, 429);
    if (result[0] === "incorrecto") return respuesta({ error: "Nombre o contraseña incorrectos." }, 401);
    return respuesta({ amigoInvisible: result[1] });
  } catch { return respuesta({ error: "No se pudo consultar el sorteo." }, 503); }
}
