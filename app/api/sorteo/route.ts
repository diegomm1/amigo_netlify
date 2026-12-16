import { NextResponse } from "next/server";
// Se retira el sorteo anterior: una semilla de 32 bits no protege las asignaciones.
export async function POST() {
  return NextResponse.json({ error: "Este sorteo ya no está disponible. Pide al anfitrión un nuevo código de sorteo." }, { status: 410, headers: { "Cache-Control": "no-store" } });
}
