/* =========================================================
   MyInterest — Worker de sincronización (sintaxis service worker)
   Guarda en R2:
     sys/state.json   → carpetas, datos de cada foto, borrados, ajustes
     sys/usage.json   → cuenta de bytes guardados y escrituras del mes
     b/t/<id>         → miniatura
     b/o/<id>         → original
   Límites para no salir NUNCA del plan gratis de R2
   (10 GB-mes y 1 millón de operaciones de clase A al mes):
   ========================================================= */
const LIMIT_BYTES = 9 * 1024 ** 3;   // 9 GB: deja 1 GB de margen
const LIMIT_WRITES = 900000;          // escrituras al mes (gratis: 1.000.000)
const RECOUNT_DAYS = 7;               // recontar el espacio real cada 7 días
const ALLOWED_ORIGINS = ['https://carladsilva.github.io'];
const VERSION = 'worker-1';

addEventListener('fetch', event => { event.respondWith(handle(event.request)); });

/* ---------- utilidades ---------- */
function cors(req) {
  const o = req.headers.get('Origin') || '';
  const ok = ALLOWED_ORIGINS.includes(o) || /^http:\/\/localhost(:\d+)?$/.test(o);
  return {
    'Access-Control-Allow-Origin': ok ? o : ALLOWED_ORIGINS[0],
    'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}
function json(req, data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(req) } });
}
function sameKey(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
const monthKey = () => new Date().toISOString().slice(0, 7);
const validId = id => /^[a-z0-9]{6,40}$/i.test(id || '');

async function readJSON(key, def) {
  const o = await BUCKET.get(key);
  if (!o) return def;
  try { return await o.json(); } catch (e) { return def; }
}
async function getUsage() {
  const u = await readJSON('sys/usage.json', { bytes: 0, month: monthKey(), writes: 0, checkedAt: 0 });
  if (u.month !== monthKey()) { u.month = monthKey(); u.writes = 0; }
  return u;
}
async function saveUsage(u) { u.writes++; await BUCKET.put('sys/usage.json', JSON.stringify(u)); }

/* Recuento real del espacio (por si la cuenta se desvía) */
async function recount(u) {
  let bytes = 0, cursor;
  do {
    const r = await BUCKET.list({ prefix: 'b/', cursor, limit: 1000 });
    r.objects.forEach(o => { bytes += o.size; });
    u.writes++;                      // un listado cuenta como operación de clase A
    cursor = r.truncated ? r.cursor : undefined;
  } while (cursor);
  u.bytes = bytes; u.checkedAt = Date.now();
}

/* ---------- unión de estados (gana el cambio más reciente) ---------- */
const EMPTY = () => ({ rev: 0, photos: {}, folders: {}, tombP: {}, tombF: {}, deleted: [], forgetAt: 0, settings: { u: 0 } });

function merge(st, inc) {
  const gone = [];
  for (const [id, ts] of Object.entries(inc.tombP || {})) st.tombP[id] = Math.max(st.tombP[id] || 0, ts);
  for (const [id, ts] of Object.entries(inc.tombF || {})) st.tombF[id] = Math.max(st.tombF[id] || 0, ts);
  for (const r of inc.photos || []) {
    if (!r || !validId(r.i)) continue;
    const cur = st.photos[r.i];
    if (!cur || (r.u || 0) > (cur.u || 0)) st.photos[r.i] = { ...r, b: (cur && cur.b) || r.b || 0 };
    else if (r.b && !cur.b) cur.b = 1;
  }
  // Fotos cuyo archivo ya se ha subido (no cambia la fecha del último cambio)
  for (const id of inc.uploaded || []) if (st.photos[id]) st.photos[id].b = 1;
  for (const r of inc.folders || []) {
    if (!r || !validId(r.id)) continue;
    const cur = st.folders[r.id];
    if (!cur || (r.u || 0) > (cur.u || 0)) st.folders[r.id] = r;
  }
  // Aplicar borrados: si el borrado es posterior al último cambio, la foto se va
  for (const [id, ts] of Object.entries(st.tombP)) {
    const p = st.photos[id];
    if (p && (p.u || 0) <= ts) { delete st.photos[id]; gone.push(id); }
    else if (p) delete st.tombP[id];          // se deshizo el borrado
  }
  for (const [id, ts] of Object.entries(st.tombF)) {
    const f = st.folders[id];
    if (f && (f.u || 0) <= ts) delete st.folders[id];
    else if (f) delete st.tombF[id];
  }
  // Fotos borradas recordadas (para no volver a importarlas)
  if ((inc.forgetAt || 0) > (st.forgetAt || 0)) { st.deleted = [...new Set(inc.deleted || [])]; st.forgetAt = inc.forgetAt; }
  else st.deleted = [...new Set([...(st.deleted || []), ...(inc.deleted || [])])];
  if (inc.settings && (inc.settings.u || 0) > (st.settings.u || 0)) st.settings = inc.settings;
  // Limpiar marcas de borrado de más de 90 días
  const old = Date.now() - 90 * 864e5;
  for (const [id, ts] of Object.entries(st.tombP)) if (ts < old) delete st.tombP[id];
  for (const [id, ts] of Object.entries(st.tombF)) if (ts < old) delete st.tombF[id];
  return gone;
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
    // Uso actual
    if (path === '/usage' && req.method === 'GET') {
      const u = await getUsage();
      return json(req, { bytes: u.bytes, limit: LIMIT_BYTES, writes: u.writes, writesLimit: LIMIT_WRITES });
    }

    // Estado: el cliente manda sus cambios y recibe el estado unido
    if (path === '/sync' && req.method === 'POST') {
      const u = await getUsage();
      if (u.writes >= LIMIT_WRITES) return json(req, { error: 'limite-mes' }, 429);
      const inc = await req.json();
      const st = await readJSON('sys/state.json', EMPTY());
      const gone = merge(st, inc);
      st.rev = (st.rev || 0) + 1;
      await BUCKET.put('sys/state.json', JSON.stringify(st));
      u.writes++;
      // Borrar del almacenamiento las fotos eliminadas
      for (const id of gone) {
        for (const k of ['b/t/' + id, 'b/o/' + id]) {
          const h = await BUCKET.head(k);
          if (h) { await BUCKET.delete(k); u.bytes = Math.max(0, u.bytes - h.size); u.writes++; }
        }
      }
      if (Date.now() - (u.checkedAt || 0) > RECOUNT_DAYS * 864e5) await recount(u);
      await saveUsage(u);
      return json(req, { state: st, usage: { bytes: u.bytes, limit: LIMIT_BYTES } });
    }

    // Archivos: /b/t/<id> (miniatura) o /b/o/<id> (original)
    const m = path.match(/^\/b\/([to])\/([a-z0-9]{6,40})$/i);
    if (m) {
      const key = `b/${m[1]}/${m[2]}`;
      if (req.method === 'GET') {
        const o = await BUCKET.get(key);
        if (!o) return json(req, { error: 'no existe' }, 404);
        return new Response(o.body, { headers: {
          'Content-Type': o.httpMetadata && o.httpMetadata.contentType || 'application/octet-stream',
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
    return json(req, { error: String(e && e.message || e) }, 500);
  }
}
