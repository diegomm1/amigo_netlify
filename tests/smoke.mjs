// HTTP smoke test with a Redis REST test double; run after npm run build.
import http from 'node:http';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
const db = new Map(), attempts = new Map();
const mock = http.createServer(async (req, res) => {
  let body = ''; for await (const chunk of req) body += chunk;
  const [cmd, ...a] = JSON.parse(body); let result;
  if (cmd === 'GET') result = db.get(a[0]) ?? null;
  else if (cmd === 'SET') { result = 'OK'; db.set(a[0], a[1]); }
  else if (cmd === 'EVAL' && a[0].includes("~= 'nuevo'")) { const [, , host, event, records, id] = a; result = db.get(host) === 'nuevo' ? 1 : 0; if (result) { db.set(event, records); db.set(host, id); } }
  else if (cmd === 'EVAL') { const [, , event, key, name, pass] = a; const count = (attempts.get(key) || 0) + 1; attempts.set(key, count); const p = JSON.parse(db.get(event) || '[]').find(p => p.nombre === name && p.hash === pass); if (count > 10) result = ['limite']; else if (p) { attempts.delete(key); result = ['ok', p.amigo]; } else result = ['incorrecto']; }
  else throw new Error(cmd);
  res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ result }));
});
await new Promise(r => mock.listen(3457, '127.0.0.1', r));
const server = spawn('node_modules/.bin/next', ['start', '-p', '3458', '-H', '127.0.0.1'], { env: { ...process.env, KV_REST_API_URL: 'http://127.0.0.1:3457', KV_REST_API_TOKEN: 'test' }, stdio: 'inherit' });
const base = 'http://127.0.0.1:3458';
async function post(path, body, cookie, origin = base) { const r = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json', origin, ...(cookie ? { cookie } : {}) }, body: JSON.stringify(body) }); return { status: r.status, data: await r.json(), cookie: r.headers.get('set-cookie')?.split(';')[0] }; }
try {
  for (let i=0; i<100; i++) { try { if ((await fetch(base)).ok) break; } catch {} await new Promise(r => setTimeout(r, 100)); }
  assert.equal((await post('/api/anfitrion', { accion: 'sortear', nombres: ['A', 'B'] })).status, 401);
  assert.equal((await post('/api/anfitrion', { accion: 'crear' }, null, 'https://otro.example')).status, 403);
  const host = await post('/api/anfitrion', { accion: 'crear' }); assert.equal(host.status, 200); assert.equal(host.data.codigo.length, 32);
  assert.equal((await post('/api/anfitrion', { accion: 'entrar', codigo: 'incorrecto' })).status, 401);
  const login = await post('/api/anfitrion', { accion: 'entrar', codigo: host.data.codigo }); assert.equal(login.status, 200);
  assert.equal((await post('/api/anfitrion', { accion: 'sortear', nombres: ['Ana', 'ana'] }, host.cookie)).status, 400);
  const draw = await post('/api/anfitrion', { accion: 'sortear', nombres: ['Ana', 'Luis', 'Eva'] }, host.cookie); assert.equal(draw.status, 200);
  assert.equal((await post('/api/anfitrion', { accion: 'sortear', nombres: ['A', 'B'] }, host.cookie)).status, 409);
  const code = draw.data.codigoSorteo;
  const list = await post('/api/participantes', { accion: 'listar', codigoSorteo: code }); assert.deepEqual(list.data.nombres, ['Ana', 'Luis', 'Eva']); assert.equal(JSON.stringify(list.data).includes('contrasena'), false);
  const results = [];
  for (const p of draw.data.accesos) { const r = await post('/api/participantes', { accion: 'consultar', codigoSorteo: code, nombre: p.nombre, contrasena: p.contrasena }); assert.equal(r.status, 200); assert.notEqual(r.data.amigoInvisible, p.nombre); results.push(r.data.amigoInvisible); }
  assert.equal(new Set(results).size, 3);
  const target = draw.data.accesos[0]; for (let i=0; i<10; i++) assert.equal((await post('/api/participantes', { accion:'consultar', codigoSorteo:code, nombre:target.nombre, contrasena:'x'.repeat(32) })).status, 401);
  assert.equal((await post('/api/participantes', { accion:'consultar', codigoSorteo:code, nombre:target.nombre, contrasena:'x'.repeat(32) })).status, 429);
  assert.equal((await post('/api/sorteo', {})).status, 410);
  console.log('Smoke tests passed (Redis REST test double).');
} finally { server.kill(); mock.close(); }
