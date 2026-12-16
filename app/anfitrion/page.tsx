"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";

type Acceso = { nombre: string; contrasena: string };
const campo = "mt-2 w-full rounded-xl border border-white/15 bg-black/30 px-4 py-3 outline-none focus:border-cian";
export default function Anfitrion() {
  const [sesion, setSesion] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [codigo, setCodigo] = useState("");
  const [claveNueva, setClaveNueva] = useState("");
  const [sorteo, setSorteo] = useState<string | null>(null);
  const [accesos, setAccesos] = useState<Acceso[]>([]);
  const [nombres, setNombres] = useState(["", ""]);
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  async function estado() { const r = await fetch("/api/anfitrion", { cache: "no-store" }); if (r.ok) { const d = await r.json(); setSesion(true); setSorteo(d.sorteo); } setCargando(false); }
  useEffect(() => { estado().catch(() => { setError("No se pudo conectar con el servidor."); setCargando(false); }); }, []);
  async function enviar(accion: string, extra = {}) {
    setOcupado(true); setError("");
    try {
      const r = await fetch("/api/anfitrion", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ accion, ...extra }) });
      const d = await r.json(); if (!r.ok) { setError(d.error); return; }
      if (accion === "crear") { setClaveNueva(d.codigo); setSesion(true); }
      if (accion === "entrar") { setCodigo(""); await estado(); }
      if (accion === "sortear") { setSorteo(d.codigoSorteo); setAccesos(d.accesos); }
      if (accion === "salir") { setSesion(false); setSorteo(null); setClaveNueva(""); setAccesos([]); }
    } catch { setError("No se pudo conectar con el servidor."); } finally { setOcupado(false); }
  }
  function sortear(e: FormEvent) { e.preventDefault(); enviar("sortear", { nombres }); }
  return <main className="relative flex min-h-[100dvh] flex-col items-center justify-center px-5 py-10"><section className="glass w-full max-w-lg rounded-3xl p-6 sm:p-8">
    <h1 className="text-center font-display text-3xl font-bold">Zona del anfitrión</h1>
    {cargando ? <p className="mt-6 text-center">Cargando…</p> : !sesion ? <>
      <p className="mt-4 text-center text-slate-300">Crea tu clave privada para organizar un sorteo o introduce la que ya tienes.</p>
      <button className="boton mt-6 w-full px-4 py-3 disabled:opacity-50" disabled={ocupado} onClick={() => enviar("crear")}>Generar mi clave de anfitrión</button>
      <form className="mt-6" onSubmit={e => { e.preventDefault(); enviar("entrar", { codigo: codigo.trim() }); }}><label htmlFor="codigo">Tu clave de anfitrión</label><input id="codigo" className={campo} type="password" autoComplete="off" value={codigo} onChange={e => setCodigo(e.target.value)} required /><button className="boton mt-4 w-full px-4 py-3 disabled:opacity-50" disabled={ocupado}>Entrar</button></form>
    </> : <>
      {claveNueva && <div className="mt-6 rounded-xl border border-cian/40 p-4"><p className="font-bold">Tu clave privada de anfitrión</p><p className="mt-2 break-all select-all text-cian">{claveNueva}</p><p className="mt-2 text-sm text-slate-300">Guárdala ahora en un lugar seguro. Solo se muestra una vez y la necesitarás para volver a entrar. No la compartas con los participantes.</p></div>}
      {!sorteo ? <form onSubmit={sortear} className="mt-6"><h2 className="font-display text-xl">Crear participantes</h2><p className="mt-2 text-sm text-slate-400">Añade entre 2 y 100 personas. El sorteo se realizará al confirmar y no podrá modificarse.</p>{nombres.map((nombre, i) => <div key={i} className="flex items-center gap-2"><label className="sr-only" htmlFor={`nombre-${i}`}>Participante {i + 1}</label><input id={`nombre-${i}`} className={campo} placeholder={i === 0 ? "Pablo" : `Participante ${i + 1}`} maxLength={60} required value={nombre} onChange={e => setNombres(nombres.map((n, j) => i === j ? e.target.value : n))} />{nombres.length > 2 && <button type="button" className="mt-2 text-sm underline" onClick={() => setNombres(nombres.filter((_, j) => j !== i))}>Eliminar</button>}</div>)}<button type="button" className="mt-4 text-cian underline" disabled={nombres.length >= 100} onClick={() => setNombres([...nombres, ""])}>Añadir participante</button><button className="boton mt-6 w-full px-4 py-3 disabled:opacity-50" disabled={ocupado}>Confirmar participantes y realizar sorteo</button></form> : <div className="mt-6"><h2 className="font-display text-xl">Sorteo creado</h2><p className="mt-3">Código del sorteo para compartir con todos:</p><p className="mt-2 break-all select-all text-cian">{sorteo}</p>{accesos.length ? <><p className="mt-5 text-sm text-slate-300">Guarda estas contraseñas ahora: solo se muestran una vez. Envía a cada persona únicamente su propia contraseña y el código del sorteo.</p><ul className="mt-4 space-y-3">{accesos.map(a => <li key={a.nombre} className="rounded-xl bg-black/30 p-3"><strong>{a.nombre}</strong><p className="break-all select-all text-cian">{a.contrasena}</p></li>)}</ul></> : <p className="mt-4 text-sm text-slate-300">Las contraseñas personales solo se mostraron al crear el sorteo.</p>}</div>}
      <button className="mt-6 text-sm text-slate-400 underline" disabled={ocupado} onClick={() => enviar("salir")}>Cerrar sesión</button>
    </>}
    {error && <p role="alert" className="mt-4 text-rose-300">{error}</p>}<p className="mt-6 text-center"><Link className="text-sm text-slate-400 underline" href="/">Volver a participantes</Link></p>
  </section></main>;
}
