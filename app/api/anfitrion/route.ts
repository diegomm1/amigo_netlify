import { randomInt } from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { redis, hash, clave, origenValido, cabeceras, cuerpo } from "@/lib/almacen";
export const runtime = "nodejs";
const respuesta = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: cabeceras });
const cookie = "anfitrion";
const opciones = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/", maxAge: 60 * 60 * 8 };
async function sesion() {
  const value = (await cookies()).get(cookie)?.value;
  return value && /^[A-Za-z0-9_-]{32}$/.test(value) ? value : null;
}
export async function GET() {
  try {
    const token = await sesion();
    if (!token) return respuesta({ error: "Inicia sesión." }, 401);
    const estado = await redis("GET", `host:${hash(token)}`);
    if (estado === null) return respuesta({ error: "Sesión no válida." }, 401);
    return respuesta({ sorteo: estado === "nuevo" ? null : estado });
  } catch { return respuesta({ error: "El almacenamiento no está disponible." }, 503); }
}
export async function POST(request: Request) {
  if (!origenValido(request)) return respuesta({ error: "Origen no permitido." }, 403);
  try {
    const data = await cuerpo(request);
    if (data.accion === "crear") {
      const token = clave();
      await redis("SET", `host:${hash(token)}`, "nuevo", "NX");
      const res = respuesta({ codigo: token });
      res.cookies.set(cookie, token, opciones);
      return res;
    }
    if (data.accion === "entrar") {
      if (typeof data.codigo !== "string" || !/^[A-Za-z0-9_-]{32}$/.test(data.codigo) || await redis("GET", `host:${hash(data.codigo)}`) === null) return respuesta({ error: "Código incorrecto." }, 401);
      const res = respuesta({ ok: true });
      res.cookies.set(cookie, data.codigo, opciones);
      return res;
    }
    if (data.accion === "salir") {
      const res = respuesta({ ok: true });
      res.cookies.set(cookie, "", { ...opciones, maxAge: 0 });
      return res;
    }
    if (data.accion !== "sortear") return respuesta({ error: "Acción no válida." }, 400);
    const token = await sesion();
    if (!token) return respuesta({ error: "Inicia sesión." }, 401);
    if (!Array.isArray(data.nombres) || data.nombres.length < 2 || data.nombres.length > 100 || data.nombres.some((n: unknown) => typeof n !== "string" || n.trim().length < 1 || n.trim().length > 60)) return respuesta({ error: "Introduce entre 2 y 100 nombres de hasta 60 caracteres." }, 400);
    const nombres: string[] = data.nombres.map((n: string) => n.trim());
    if (new Set(nombres.map(n => n.toLocaleLowerCase("es"))).size !== nombres.length) return respuesta({ error: "Los nombres no pueden repetirse." }, 400);
    // Sattolo con aleatoriedad criptográfica: nadie se asigna a sí mismo.
    const destinos = [...nombres];
    for (let i = destinos.length - 1; i > 0; i--) { const j = randomInt(i); [destinos[i], destinos[j]] = [destinos[j], destinos[i]]; }
    const codigoSorteo = clave();
    const accesos = nombres.map(nombre => ({ nombre, contrasena: clave() }));
    const registros = accesos.map((p, i) => ({ nombre: p.nombre, hash: hash(p.contrasena), amigo: destinos[i] }));
    // Una sola operación atómica impide crear dos sorteos al pulsar dos veces.
    const script = `if redis.call('GET',KEYS[1]) ~= 'nuevo' then return 0 end redis.call('SET',KEYS[2],ARGV[1]); redis.call('SET',KEYS[1],ARGV[2]); return 1`;
    const creado = await redis("EVAL", script, 2, `host:${hash(token)}`, `sorteo:${codigoSorteo}`, JSON.stringify(registros), codigoSorteo);
    if (!creado) return respuesta({ error: "Este anfitrión ya tiene un sorteo o la sesión ha caducado." }, 409);
    return respuesta({ codigoSorteo, accesos });
  } catch { return respuesta({ error: "No se pudo completar la operación. Comprueba la configuración e inténtalo de nuevo." }, 503); }
}
