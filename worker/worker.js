/* =========================================================
   MyInterest — Worker de sincronización v2 (sintaxis service worker)
   El Worker NO lee ni une la lista de fotos (eso gastaría demasiado
   procesador con miles de fotos). Solo guarda y entrega trozos:
     sys/d/<hora>-<azar>  → "cambios": lo que manda cada dispositivo
     sys/snap.json        → "foto fija": el estado completo, que sube
                            un dispositivo de vez en cuando para que
                            no se acumulen cambios
     sys/usage.json       → bytes guardados y escrituras del mes
     b/t/<id>, b/o/<id>   → miniatura y original
   Toda la unión (gana el cambio más reciente) la hace la app.
   Límites para no salir NUNCA del plan gratis de R2:
   ========================================================= */
const LIMIT_BYTES = 9 * 1024 ** 3;   // 9 GB (gratis: 10 GB)
const LIMIT_WRITES = 900000;          // escrituras al mes (gratis: 1.000.000)
const MAX_PUSH = 6 * 1024 * 1024;     // tamaño máximo de un envío de cambios
const PULL_BATCH = 40;                // cambios entregados por petición
const RECOUNT_DAYS = 7;
const ALLOWED_ORIGINS = ['https://carladsilva.github.io'];
const VERSION = 'worker-2';

addEventListener('fetch', event => { event.respondWith(handle(event.request)); });

/* ---------- utilidades ---------- */
function cors(req) {
  const o = req.headers.get('Origin') || '';
  const ok = ALLOWED_ORIGINS.includes(o) || /^http:\/\/localhost(:\d+)?$/.test(o);
  return {
    'Access-Control-Allow-Origin': ok ? o : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Expose-Headers': 'X-Cursor',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
function json(req, data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });
}
function raw(req, text, status = 200) {
  return new Response(text, { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });
}
function sameKey(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
const monthKey = () => new Date().toISOString().slice(0, 7);
const validCursor = c => /^\d{15}-[a-z0-9]{6}$/.test(c || '');

async function getUsage() {
  const o = await BUCKET.get('sys/usage.json');
  let u = { bytes: 0, month: monthKey(), writes: 0, checkedAt: 0 };
  if (o) { try { u = await o.json(); } catch (e) {} }
  if (u.month !== monthKey()) { u.month = monthKey(); u.writes = 0; }
  return u;
}
async function saveUsage(u) { u.writes++; await BUCKET.put('sys/usage.json', JSON.stringify(u)); }
async function recount(u) {
  let bytes = 0, cursor;
  do {
    const r = await BUCKET.list({ prefix: 'b/', cursor, limit: 1000 });
    r.objects.forEach(o => { bytes += o.size; });
    u.writes++;
    cursor = r.truncated ? r.cursor : undefined;
  } while (cursor);
  u.bytes = bytes; u.checkedAt = Date.now();
}
async function snapCursor() {
  const h = await BUCKET.head('sys/snap.json');
  return (h && h.customMetadata && h.customMetadata.cursor) || '';
}

/* ---------- rutas ---------- */
async function handle(req) {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(req) });
  const url = new URL(req.url);
  const path = url.pathname;

  if (path === '/' && req.method === 'GET') return json(req, { app: 'MyInterest', version: VERSION });

  if (typeof SYNC_KEY === 'undefined' || !SYNC_KEY) return json(req, { error: 'falta SYNC_KEY en el Worker' }, 500);
  if (typeof BUCKET === 'undefined') return json(req, { error: 'falta el bucket R2' }, 500);
  const auth = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!sameKey(auth, SYNC_KEY)) return json(req, { error: 'contraseña incorrecta' }, 401);

  try {
    if (path === '/usage' && req.method === 'GET') {
      const u = await getUsage();
      return json(req, { bytes: u.bytes, limit: LIMIT_BYTES, writes: u.writes, writesLimit: LIMIT_WRITES });
    }

    // Enviar cambios: se guardan tal cual, sin leerlos
    if (path === '/push' && req.method === 'POST') {
      const len = parseInt(req.headers.get('Content-Length') || '0', 10);
      if (!len) return json(req, { error: 'falta Content-Length' }, 411);
      if (len > MAX_PUSH) return json(req, { error: 'demasiado grande' }, 413);
      const u = await getUsage();
      if (u.writes >= LIMIT_WRITES) return json(req, { error: 'limite-mes' }, 429);
      const cursor = String(Date.now()).padStart(15, '0') + '-' + Math.random().toString(36).slice(2, 8).padEnd(6, '0');
      await BUCKET.put('sys/d/' + cursor, req.body);
      u.writes++;
      if (Date.now() - (u.checkedAt || 0) > RECOUNT_DAYS * 864e5) await recount(u);
      await saveUsage(u);
      return json(req, { cursor, usage: { bytes: u.bytes, limit: LIMIT_BYTES } });
    }

    // Recibir los cambios posteriores a "after"
    if (path === '/pull' && req.method === 'GET') {
      const after = url.searchParams.get('after') || '';
      const snap = await snapCursor();
      const list = await BUCKET.list({ prefix: 'sys/d/', limit: 1000 });
      const keys = list.objects.map(o => o.key.slice(6)).filter(validCursor).sort();
      const pending = keys.filter(k => k > after);
      const batch = pending.slice(0, PULL_BATCH);
      const texts = [];
      for (const k of batch) { const o = await BUCKET.get('sys/d/' + k); if (o) texts.push(await o.text()); }
      const u = await getUsage();
      const meta = JSON.stringify({ last: batch.length ? batch[batch.length - 1] : after, more: pending.length > batch.length,
        total: keys.length, snap, usage: { bytes: u.bytes, limit: LIMIT_BYTES } });
      // La respuesta se monta pegando los textos, sin interpretarlos
      return raw(req, '{"meta":' + meta + ',"deltas":[' + texts.join(',') + ']}');
    }

    // Foto fija del estado completo
    if (path === '/snap' && req.method === 'GET') {
      const o = await BUCKET.get('sys/snap.json');
      if (!o) return json(req, { error: 'no existe' }, 404);
      return new Response(o.body, { headers: { 'Content-Type': 'application/json; charset=utf-8',
        'X-Cursor': (o.customMetadata && o.customMetadata.cursor) || '', ...cors(req) } });
    }
    if (path === '/snap' && req.method === 'PUT') {
      const cursor = url.searchParams.get('cursor') || '';
      if (!validCursor(cursor)) return json(req, { error: 'cursor no válido' }, 400);
      const len = parseInt(req.headers.get('Content-Length') || '0', 10);
      if (!len || len > 40 * 1024 * 1024) return json(req, { error: 'tamaño no válido' }, 413);
      const u = await getUsage();
      if (u.writes >= LIMIT_WRITES) return json(req, { error: 'limite-mes' }, 429);
      const prev = await snapCursor();
      if (prev && cursor < prev) return json(req, { error: 'foto fija más antigua que la actual' }, 409);
      await BUCKET.put('sys/snap.json', req.body, { customMetadata: { cursor } });
      u.writes++;
      // Borrar los cambios que ya están dentro de la foto fija
      const list = await BUCKET.list({ prefix: 'sys/d/', limit: 1000 });
      const old = list.objects.map(o => o.key).filter(k => k.slice(6) <= cursor);
      if (old.length) { await BUCKET.delete(old); u.writes++; }
      await saveUsage(u);
      return json(req, { ok: true, removed: old.length });
    }

    // Estado guardado por la versión 1 del Worker (para pasar los datos a la v2)
    if (path === '/legacy' && req.method === 'GET') {
      const o = await BUCKET.get('sys/state.json');
      if (!o) return json(req, { error: 'no existe' }, 404);
      return new Response(o.body, { headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });
    }

    // Borrar los archivos de una foto: DELETE /b/<id>
    const md = path.match(/^\/b\/([a-z0-9]{6,40})$/i);
    if (md && req.method === 'DELETE') {
      const u = await getUsage();
      for (const k of ['b/t/' + md[1], 'b/o/' + md[1]]) {
        const h = await BUCKET.head(k);
        if (h) { await BUCKET.delete(k); u.bytes = Math.max(0, u.bytes - h.size); }
      }
      await saveUsage(u);
      return json(req, { ok: true, bytes: u.bytes, limit: LIMIT_BYTES });
    }

    // Archivos: /b/t/<id> (miniatura) o /b/o/<id> (original)
    const m = path.match(/^\/b\/([to])\/([a-z0-9]{6,40})$/i);
    if (m) {
      const key = `b/${m[1]}/${m[2]}`;
      if (req.method === 'GET') {
        const o = await BUCKET.get(key);
        if (!o) return json(req, { error: 'no existe' }, 404);
        return new Response(o.body, { headers: {
          'Content-Type': (o.httpMetadata && o.httpMetadata.contentType) || 'application/octet-stream',
          'Cache-Control': 'private, max-age=31536000, immutable', ...cors(req) } });
      }
      if (req.method === 'PUT') {
        const len = parseInt(req.headers.get('Content-Length') || '0', 10);
        if (!len) return json(req, { error: 'falta Content-Length' }, 411);
        const u = await getUsage();
        if (u.writes >= LIMIT_WRITES) return json(req, { error: 'limite-mes' }, 429);
        const prev = await BUCKET.head(key);
        const after = u.bytes - (prev ? prev.size : 0) + len;
        if (after > LIMIT_BYTES) return json(req, { error: 'nube-llena', bytes: u.bytes, limit: LIMIT_BYTES }, 507);
        await BUCKET.put(key, req.body, { httpMetadata: { contentType: req.headers.get('Content-Type') || 'application/octet-stream' } });
        u.bytes = after; u.writes++;
        await saveUsage(u);
        return json(req, { ok: true, bytes: u.bytes, limit: LIMIT_BYTES });
      }
    }
    return json(req, { error: 'ruta desconocida' }, 404);
  } catch (e) {
    return json(req, { error: String((e && e.message) || e) }, 500);
  }
}
