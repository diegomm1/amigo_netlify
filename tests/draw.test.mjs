import test from "node:test";
import assert from "node:assert/strict";
import { sattolo } from "../netlify/lib/draw.mjs";
import { createDraw, reveal } from "../netlify/lib/handlers.mjs";

test("Sattolo: un solo ciclo, sin autoasignaciones ni repetidos", () => {
  for (let n = 2; n <= 30; n++) for (let r = 0; r < 100; r++) {
    const to = sattolo(n);
    let i = 0, steps = 0;
    do { assert.notEqual(to[i], i); i = to[i]; steps++; } while (i !== 0);
    assert.equal(steps, n);
    assert.equal(new Set(to).size, n);
  }
});

function memory() {
  let value = null, etag = 0;
  return {
    get: async () => value && structuredClone(value),
    getWithMetadata: async () => value && { data: structuredClone(value), etag: String(etag) },
    setJSON: async (_, v, o) => {
      if ((o.onlyIfNew && value) || (o.onlyIfMatch && o.onlyIfMatch !== String(etag))) return { modified: false };
      value = v; etag++; return { modified: true };
    },
  };
}
const secret = "clave-de-pruebas-muy-larga";
const req = (body, key) => new Request("http://x", { method: "POST", headers: { "content-type": "application/json", ...(key && { "x-admin-secret": key }) }, body: JSON.stringify(body) });
const names = ["Ana", "Luis", "Eva", "Juan"];
let n = 0;
const create = (store, key = secret) => createDraw(req({ participants: names, requestId: String(++n) }, key), { store, secret });

test("solo el organizador crea el sorteo", async () => {
  const store = memory();
  assert.equal((await create(store, "mala")).status, 401);
  assert.equal((await create(store)).status, 201);
  assert.equal((await createDraw(req({}), { store, secret })).status, 401);
});

test("flujo completo, privacidad e invalidación", async () => {
  const store = memory();
  const res = await create(store);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const first = await res.json();
  assert.deepEqual(Object.keys(first), ["credentials"]);
  const got = [];
  for (const c of first.credentials) {
    const out = await (await reveal(req({ name: ` ${c.name.toUpperCase()} `, password: c.password }), { store })).json();
    assert.deepEqual(Object.keys(out), ["assignment"]);
    assert.notEqual(out.assignment, c.name);
    got.push(out.assignment);
  }
  assert.equal(new Set(got).size, names.length);
  const stored = JSON.stringify(await store.get());
  for (const c of first.credentials) assert.ok(!stored.includes(c.password));
  const second = await (await create(store)).json();
  assert.ok(second.credentials.every((c, i) => c.password !== first.credentials[i].password));
  assert.equal((await reveal(req({ name: "Ana", password: first.credentials[0].password }), { store })).status, 401);
});

test("petición repetida rechazada", async () => {
  const store = memory();
  const send = () => createDraw(req({ participants: ["A", "B"], requestId: "igual" }, secret), { store, secret });
  assert.equal((await send()).status, 201);
  assert.equal((await send()).status, 409);
});
