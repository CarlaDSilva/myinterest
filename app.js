'use strict';
/* =========================================================
   MyInterest — feed finito para decidir y hacer proyectos
   Todo se guarda en IndexedDB, solo en este dispositivo.
   ========================================================= */

const VERSION = '4.2 · Helado de frutos rojos';
const DEFAULT_LIMIT = 3;         // máximo de carpetas activas por defecto (editable en Ajustes)
const REMINDER_DAYS = 14;        // aviso si no exportas en 2 semanas
const CHUNK = 40;                // fotos que se pintan de cada vez
const THUMB_W = 420;             // ancho de las miniaturas (px)
const LONG_PRESS_MS = 500;
const MONTH_MAX = 30;            // máximo de fotos en "Este mes"
const PCT_MIN = 5;               // borradas mínimas para que una carpeta cuente en el porcentaje

const COLORS = [
  { n: 'Bordeaux', c: '#7b2140' }, { n: 'Ciruela', c: '#7a3e6e' }, { n: 'Lavanda', c: '#8b7fc7' },
  { n: 'Azul', c: '#3d6bb3' }, { n: 'Petróleo', c: '#1f6f78' }, { n: 'Bosque', c: '#2f6343' },
  { n: 'Oliva', c: '#76843b' }, { n: 'Mostaza', c: '#c99a2e' }, { n: 'Teja', c: '#b8643a' },
  { n: 'Chocolate', c: '#6e4a33' }, { n: 'Rosa', c: '#c97fa0' }, { n: 'Grafito', c: '#6c6c78' }
];

const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  shuffle: '<path d="M3 7h3.5c2 0 3.3 1 4.4 2.7l2.2 3.6c1.1 1.7 2.4 2.7 4.4 2.7H21M3 17h3.5c1.6 0 2.7-.6 3.6-1.7M14 8.7c.9-1.1 2-1.7 3.6-1.7H21M18 4l3 3-3 3M18 14l3 3-3 3"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  carousel: '<rect x="7.5" y="3.5" width="13" height="13" rx="2.5"/><path d="M16.5 20.5H6a2.5 2.5 0 0 1-2.5-2.5V7.5"/>',
  star: '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1-5.4-3-5.4 3 1.1-6.1-4.5-4.2 6.1-.8z"/>',
  // estrella encendida: cuerpo dorado, centro casi blanco y destellos (el halo va en styles.css)
  starLit: '<path d="M12 4.6l2.3 4.9 5.3.7-3.9 3.6 1 5.3-4.7-2.6-4.7 2.6 1-5.3-3.9-3.6 5.3-.7z" fill="#ffd27a" stroke="#ffd27a" stroke-width="1.6"/><path d="M12 8.6l1.2 2.5 2.7.4-2 1.9.5 2.7-2.4-1.3-2.4 1.3.5-2.7-2-1.9 2.7-.4z" fill="#fffbea" stroke="#fffbea" stroke-width=".8"/><path d="M12 .9v.9M2.6 5.2l.8.6M21.4 5.2l-.8.6M3.6 20.6l.6-.7M20.4 20.6l-.6-.7" stroke="#ffe3a6" stroke-width="1.5"/>',
  check: '<path d="M5 12l5 5L20 7"/>',
  done: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  grid: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>',
  share: '<path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  pin: '<path d="M9 3h6l-1 6 3.5 3.5h-11L10 9z"/><path d="M12 12.5V21"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10h14V9M10 13h4"/>',
  folderOut: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 16v-6M9 12.5l3-3 3 3"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  minus: '<path d="M5 12h14"/>',
  play: '<path d="M8 5.5v13l11-6.5z"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 9.5 4.3 4.3 0 0 0 7 18z"/>',
  sync: '<path d="M20 12a8 8 0 0 1-14.3 4.9M4 12a8 8 0 0 1 14.3-4.9"/><path d="M18.5 3v4.2h-4.2M5.5 21v-4.2h4.2"/>',
  file: '<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'
};

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;
const fmtDate = ts => new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const fmtDay = ts => new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
function fmtBytes(b) {
  if (b == null || isNaN(b)) return '—';
  const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0;
  while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
  return b.toFixed(i >= 3 ? 2 : i === 2 ? 1 : 0).replace('.', ',') + ' ' + u[i];
}
const plural = (n, one, many) => `${n.toLocaleString('es-ES')} ${n === 1 ? one : many}`;

/* =========================================================
   BASE DE DATOS (IndexedDB)
   photos    → datos de cada foto (sin imagen)
   thumbs    → miniatura de cada foto
   originals → imagen original
   folders   → carpetas
   meta      → ajustes sueltos
   ========================================================= */
const DB_NAME = 'myinterest';
const DB_VER = 1;
let db;

function openDB() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VER);
    r.onupgradeneeded = () => {
      const d = r.result;
      if (!d.objectStoreNames.contains('photos')) d.createObjectStore('photos', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('thumbs')) d.createObjectStore('thumbs');
      if (!d.objectStoreNames.contains('originals')) d.createObjectStore('originals');
      if (!d.objectStoreNames.contains('folders')) d.createObjectStore('folders', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.onblocked = () => rej(new Error('blocked'));
  });
}
const tx = (stores, mode = 'readonly') => db.transaction(stores, mode);
const reqP = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
const txDone = t => new Promise((res, rej) => {
  t.oncomplete = () => res();
  t.onerror = () => rej(t.error);
  t.onabort = () => rej(t.error || new Error('abort'));
});
const getAll = store => reqP(tx(store).objectStore(store).getAll());
async function metaGet(k, def) { const v = await reqP(tx('meta').objectStore('meta').get(k)); return v === undefined ? def : v; }
async function metaSet(k, v) { const t = tx('meta', 'readwrite'); t.objectStore('meta').put(v, k); return txDone(t); }
/* touch = true → es un cambio de la usuaria: se apunta la hora (u) y se avisa a la nube */
async function putPhotos(list, touch = true) {
  if (!list.length) return;
  if (touch) { const now = Date.now(); list.forEach(p => { p.u = now; }); }
  const t = tx('photos', 'readwrite'); const s = t.objectStore('photos');
  list.forEach(p => s.put(p)); await txDone(t);
  if (touch) scheduleSync();
}
async function putFolders(list, touch = true) {
  if (!list.length) return;
  if (touch) { const now = Date.now(); list.forEach(f => { f.u = now; delete S.tombF[f.id]; }); }
  const t = tx('folders', 'readwrite'); const s = t.objectStore('folders');
  list.forEach(f => s.put(f)); await txDone(t);
  if (touch) { saveTombs(); scheduleSync(); }
}
async function delFolderDB(id, touch = true) {
  const t = tx('folders', 'readwrite'); t.objectStore('folders').delete(id); await txDone(t);
  if (touch) { S.tombF[id] = Date.now(); saveTombs(); scheduleSync(); }
}
async function idbPut(store, val, key) { const t = tx(store, 'readwrite'); t.objectStore(store).put(val, key); return txDone(t); }
async function getThumbs(ids) { const s = tx('thumbs').objectStore('thumbs'); return Promise.all(ids.map(id => reqP(s.get(id)))); }
const getThumb = id => reqP(tx('thumbs').objectStore('thumbs').get(id));
const getOriginal = id => reqP(tx('originals').objectStore('originals').get(id));

/* =========================================================
   ESTADO
   ========================================================= */
const S = {
  photos: [], byId: new Map(), keys: new Set(),
  folders: [], folderById: new Map(),
  filters: { pending: true, show: [] },
  deletedKeys: new Set(),
  pendingRestore: {},
  lastExport: 0, firstUse: 0, snoozeUntil: 0,
  view: 'feed', curFolder: null,
  scroll: {}, dirty: { feed: true, folder: true, month: true, done: true },
  importing: false, reloadPending: false,
  size: 0,                 // + = fotos más grandes (menos columnas)
  activeLimit: DEFAULT_LIMIT,
  par: new Map(), kids: new Map(), desc: new Map(), vdesc: new Map(), privIn: new Set(),
  delO: {}, delOu: 0,
  tombP: {}, tombF: {},    // borrados con su hora (para sincronizar)
  forgetAt: 0, settingsU: 0,
  dayLimit: 50, hiddenOrigins: new Set(), day: null, daySet: null
};
const saveTombs = () => Promise.all([metaSet('tombP', S.tombP), metaSet('tombF', S.tombF)]).catch(() => {});

/* "Este mes": p.mes = cuándo se envió. La foto sale del feed hasta el mismo día del mes siguiente.
   No hay que "devolverla": al pasar la fecha deja de cumplirse isMonth y vuelve a contar como
   Por decidir, así que entra al azar en los lotes como cualquier otra. */
function monthEnd(ts) {
  const d = new Date(ts), y = d.getFullYear(), m = d.getMonth() + 1;
  return new Date(y, m, Math.min(d.getDate(), new Date(y, m + 1, 0).getDate())).getTime();   // 31 ene → 28 feb
}
const isMonth = p => !!p.mes && !p.folderId && !p.doneAt && !p.arch && Date.now() < monthEnd(p.mes);
const monthCount = () => S.photos.reduce((n, p) => n + (isMonth(p) ? 1 : 0), 0);
const isPending = p => !p.folderId && !p.doneAt && !p.arch && !isMonth(p);
const isArchived = p => !!p.arch && !p.folderId && !p.doneAt;
const archiveCount = () => S.photos.reduce((n, p) => n + (isArchived(p) && !isHidden(p) && isAvail(p) ? 1 : 0), 0);
const pendingCount = () => S.photos.reduce((n, p) => n + (isPending(p) ? 1 : 0), 0);
const MAX_DEPTH = 3;                                   // Comida > Salada > Fácil
// vdesc: lo que se ve al abrir una carpeta (sin entrar en subtableros marcados como "solo aquí dentro")
const inFolder = (fid, p) => { const d = S.vdesc && S.vdesc.get(fid); return !!(d && p.folderId && d.has(p.folderId)); };
const isPrivF = id => !!(S.privIn && S.privIn.has(id));      // la carpeta es privada o está dentro de una privada
const folderPhotos = (fid, done = false) => S.photos.filter(p => inFolder(fid, p) && (!!p.doneAt === done));
const topOfId = id => { let x = id, n = 0; while (parentOf(x) && n++ < 9) x = parentOf(x); return x; };
const parentOf = id => (S.par && S.par.get(id)) || null;
const isTop = f => !parentOf(f.id);
const activeFolders = () => S.folders.filter(f => f.state === 'active' && isTop(f));
const byName = (a, b) => a.name.localeCompare(b.name, 'es');
const sortedFolders = () => treeList().map(x => x.f);
const kidsOf = id => (S.kids.get(id) || []).map(k => S.folderById.get(k)).filter(Boolean).sort(byName);
const depthOf = id => { let d = 1, x = parentOf(id); while (x && d < 9) { d++; x = parentOf(x); } return d; };
const heightOf = id => 1 + Math.max(0, ...kidsOf(id).map(k => heightOf(k.id)));
const ancestors = id => { const a = []; let x = parentOf(id); while (x && a.length < 9) { const f = S.folderById.get(x); if (!f) break; a.unshift(f); x = parentOf(x); } return a; };
const pathName = f => [...ancestors(f.id), f].map(x => x.name).join(' › ');
/* Lista en orden de árbol: principales (activas primero) y debajo sus subtableros */
function treeList() {
  const out = [];
  const walk = (f, d) => { out.push({ f, d }); kidsOf(f.id).forEach(k => walk(k, d + 1)); };
  S.folders.filter(isTop).sort((a, b) => (a.state === b.state ? 0 : a.state === 'active' ? -1 : 1) || byName(a, b)).forEach(f => walk(f, 0));
  return out;
}
function indexFolders() {
  S.folderById = new Map(S.folders.map(f => [f.id, f]));
  // padre válido: existe, sin bucles y sin pasar de MAX_DEPTH niveles
  S.par = new Map();
  for (const f of S.folders) {
    let ok = !!(f.parentId && f.parentId !== f.id && S.folderById.has(f.parentId));
    if (ok) { const seen = new Set([f.id]); let x = f.parentId, d = 1; while (x) { if (seen.has(x) || ++d > MAX_DEPTH) { ok = false; break; } seen.add(x); const px = S.folderById.get(x); x = px && px.parentId && S.folderById.has(px.parentId) ? px.parentId : null; } }
    if (ok) S.par.set(f.id, f.parentId);
  }
  S.kids = new Map();
  for (const [id, pid] of S.par) { if (!S.kids.has(pid)) S.kids.set(pid, []); S.kids.get(pid).push(id); }
  S.desc = new Map();
  const collect = (id, set) => { set.add(id); (S.kids.get(id) || []).forEach(k => collect(k, set)); return set; };
  for (const f of S.folders) S.desc.set(f.id, collect(f.id, new Set()));
  S.vdesc = new Map();
  const vcollect = (id, set) => { set.add(id); (S.kids.get(id) || []).forEach(k => { const kf = S.folderById.get(k); if (!(kf && kf.priv)) vcollect(k, set); }); return set; };
  for (const f of S.folders) S.vdesc.set(f.id, vcollect(f.id, new Set()));
  S.privIn = new Set();
  for (const f of S.folders) if (f.priv && parentOf(f.id)) S.desc.get(f.id).forEach(x => S.privIn.add(x));
}
function sortPhotos() { S.photos.sort((a, b) => (a.addedAt - b.addedAt) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)); }
const saveFilters = () => metaSet('filters', S.filters);
const saveDeleted = () => metaSet('deletedKeys', [...S.deletedKeys]);

/* ---------- Carruseles ----------
   gallery-dl nombra así: pinterest_<pin>.jpg (suelta) y pinterest_<pin>_<foto>.jpg (carrusel).
   Dos o más fotos con el mismo número de pin = un carrusel. */
const PIN_RE = /^(?:pinterest[_-](\d+)|(\d{12,}))(?:[_-][^.]*)?\.[a-z0-9]+$/i;
const pinOf = p => { const m = PIN_RE.exec(p.name || ''); return m ? m[1] || m[2] : ''; };
const carIx = { ref: null, n: -1, by: new Map(), of: new Map() };
function carIndex() {
  if (carIx.ref === S.photos && carIx.n === S.photos.length) return carIx;
  const by = new Map(), of = new Map();
  for (const p of S.photos) { const k = pinOf(p); if (!k) continue; const a = by.get(k); if (a) a.push(p); else by.set(k, [p]); }
  for (const [k, a] of by) {
    if (a.length < 2) { by.delete(k); continue; }
    a.sort((x, y) => x.name.localeCompare(y.name, 'es', { numeric: true }));
    a.forEach(p => of.set(p.id, k));
  }
  Object.assign(carIx, { ref: S.photos, n: S.photos.length, by, of });
  return carIx;
}
const carKey = id => carIndex().of.get(id) || null;
const carPhotos = k => (k && carIndex().by.get(k)) || [];
const canShowInCar = p => !(p.folderId && isPrivF(p.folderId));     // también las que aún no se han subido (salen en gris, con aviso)
const carAll = id => carPhotos(carKey(id)).filter(canShowInCar);
const carReady = id => carPhotos(carKey(id)).every(isAvail);          // ¿están ya todas sus fotos en este dispositivo o en la nube?
/* Las del mismo carrusel que están igual que esta (todas por decidir, o todas en el archivo) */
function carMates(id) {
  const p = S.byId.get(id), k = carKey(id); if (!p || !k) return [id];
  const same = isPending(p) ? isPending : isArchived(p) ? isArchived : null;
  return same ? carPhotos(k).filter(x => same(x) && isAvail(x) && !isHidden(x)).map(x => x.id) : [id];
}
/* En el lote del día un carrusel cuenta como una. Se apunta en day.unit para que siga
   contando igual aunque luego borres sus fotos. */
const unitOf = id => (S.day && S.day.unit && S.day.unit[id]) || carKey(id) || id;
const unitCount = ids => new Set(ids.map(unitOf)).size;

/* Tablero de origen de las fotos borradas (para saber de cuál borras más): nombre|tamaño → tablero */
function noteDeleted(list) {
  let ch = false;
  for (const p of list) if (p.origin && S.delO[p.key] !== p.origin) { S.delO[p.key] = p.origin; ch = true; }
  if (ch) metaSet('delO', S.delO).catch(() => {});
  return ch;
}
function touchDelO() { S.delOu = Date.now(); metaSet('delOu', S.delOu).catch(() => {}); }

/* Qué fotos entran en cada vista */
/* Tableros ocultos y lote diario
   - Tablero oculto: sus fotos no salen en el feed (siguen en la app y en sus carpetas).
   - Lote diario: el primer día que entras se apartan N fotos por decidir. Ese día solo ves
     esas; al gestionarlas, se acaba. Al día siguiente sale un lote nuevo. */
const isHidden = p => !!(p.origin && S.hiddenOrigins.has(p.origin));
/* ¿Se puede ver aquí? Sí si está en este dispositivo o ya está subida a la nube.
   Las que otro dispositivo aún no ha subido no salen en el feed (se verían en gris). */
const localIds = new Set();
const isAvail = p => !!(p.b || localIds.has(p.id) || !C.key);
const todayStr2 = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function refreshBatch() {
  const today = todayStr2();
  if (!S.day || S.day.date !== today) {
    if (S.day && S.day.handled && S.day.handled.length) {
      S.lastDay = { date: S.day.date, handled: S.day.handled.length, shown: false };
      metaSet('lastDay', S.lastDay).catch(() => {});
    }
    S.day = { date: today, ids: [], doneShown: false, unlimited: false, handled: [], algo: 2 };
  }
  // Lote elegido con la versión antigua (en orden de importación): se rehace al azar,
  // conservando las fotos que ya gestionaste hoy
  if (S.day.algo !== 2) {
    S.day.ids = S.day.ids.filter(id => { const p = S.byId.get(id); return p && !isPending(p); });
    S.day.algo = 2;
  }
  if (!S.day.handled) S.day.handled = [];
  if (!S.dayLimit || S.day.unlimited) { S.daySet = null; metaSet('dayBatch', S.day).catch(() => {}); return; }
  // Fuera del lote: las que se han ocultado (si siguen por decidir) y las borradas
  // Las borradas hoy siguen contando como gestionadas dentro del lote (no se rellenan con otras)
  const handledSet = new Set(S.day.handled || []);
  S.day.ids = S.day.ids.filter(id => { const p = S.byId.get(id); if (!p) return handledSet.has(id); return !(isPending(p) && (isHidden(p) || !isAvail(p))); });
  // Carruseles: entran siempre con todas sus fotos por decidir
  if (!S.day.unit) S.day.unit = {};
  const addUnit = id => { for (const x of carMates(id)) { if (!inB.has(x)) { S.day.ids.push(x); inB.add(x); } const k = carKey(x); if (k) S.day.unit[x] = k; } };
  // Un carrusel a medio subir se deja para otro día: así sale siempre entero
  S.day.ids = S.day.ids.filter(id => { const p = S.byId.get(id); return !(p && isPending(p) && carKey(id) && !carReady(id)); });
  const inB = new Set(S.day.ids);
  for (const id of [...S.day.ids]) { const p = S.byId.get(id); if (p && carKey(id)) { if (isPending(p)) addUnit(id); else S.day.unit[id] = carKey(id); } }
  // Si sobran (bajaste el límite), se quitan primero las aún sin decidir del final
  const cap = S.dayLimit + unitCount((S.day.extra || []).filter(id => S.day.ids.includes(id)));   // las sacadas del archivo no quitan sitio
  while (unitCount(S.day.ids) > cap) {
    const k = [...S.day.ids].reverse().findIndex(id => { const p = S.byId.get(id); return p && isPending(p); });
    if (k < 0) break;
    const u = unitOf(S.day.ids[S.day.ids.length - 1 - k]);
    S.day.ids = S.day.ids.filter(id => { const p = S.byId.get(id); return !(p && isPending(p) && unitOf(id) === u); });
    S.day.ids.forEach(id => inB.add(id));
  }
  // Rellenar hasta el límite con fotos por decidir que no estén ocultas
  let units = unitCount(S.day.ids);
  if (units < cap) {
    const mix = shuffled(S.photos);
    for (const pass of [1, 2]) for (const p of mix) {              // 2.ª vuelta: solo si no hay bastantes completas
      if (units >= cap) break;
      if (isPending(p) && !isHidden(p) && isAvail(p) && !inB.has(p.id) && (pass === 2 || carReady(p.id))) { addUnit(p.id); units++; }
    }
  }
  S.daySet = new Set(S.day.ids);
  metaSet('dayBatch', S.day).catch(() => {});
}
const todayLeft = () => (S.dayLimit && !S.day.unlimited) ? unitCount(S.day.ids.filter(id => { const p = S.byId.get(id); return p && isPending(p) && !isHidden(p); })) : null;

const VIEWS = {
  feed: { pred: p => {
    if (p.doneAt || isHidden(p) || !isAvail(p)) return false;
    if (S.carMode) return isPending(p) && !!carKey(p.id);            // Ajustes → Carruseles → Ver
    if (S.day && S.day.archiveMode) return isArchived(p);            // repaso del archivo tras el lote
    if (p.folderId && isPrivF(p.folderId)) return false;           // subtablero "solo aquí dentro"
    if (p.folderId) { let x = p.folderId, n = 0; while (x && n++ < 9) { if (S.filters.show.includes(x)) return true; x = parentOf(x); } return false; }
    if (p.arch) return !!S.filters.archive;
    if (isMonth(p)) return false;                                   // solo se ven en su pestaña
    return S.filters.pending && (!S.daySet || S.daySet.has(p.id));
  } },
  folder: { pred: p => (!p.doneAt || isPrivF(S.curFolder)) && inFolder(S.curFolder, p) },   // en una privada también se ven sus hechas
  car: { pred: p => !!S.curCar && carKey(p.id) === S.curCar && canShowInCar(p) },
  month: { pred: p => isMonth(p) },
  done: { pred: p => !!p.doneAt && !(p.folderId && isPrivF(p.folderId)) }
};

/* =========================================================
   MOSAICO (masonry) con carga por tandas
   ========================================================= */
class Masonry {
  constructor(el, ctx, opt = {}) {
    this.el = el; this.ctx = ctx; this.opt = opt;
    this.items = []; this.idx = 0; this.n = 0;
    this.urls = new Map(); this.tiles = new Map();
    this.heights = []; this.cols = []; this.busy = false;
    this.sentinel = document.createElement('div'); this.sentinel.className = 'sentinel';
    this.io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) this.more(); }, { rootMargin: '1500px 0px' });
    attachPress(el, id => { if (this.ctx === 'feed' && carAll(id).length > 1) openCar(carKey(id)); else openViewer(this.ctx, id); },
      (id, x, y, t) => openRadial(id, x, y, { tile: t, held: true, group: this.ctx === 'feed' }));
  }
  colCount() {
    return colsFor(this.el.clientWidth || document.documentElement.clientWidth);
  }
  layoutNow() { return layoutFor(this.el.clientWidth || document.documentElement.clientWidth); }
  newRow() {
    const row = document.createElement('div'); row.className = 'mrow';
    this.cols = []; this.heights = new Array(this.n).fill(0); this.segCount = 0;
    for (let i = 0; i < this.n; i++) { const c = document.createElement('div'); c.className = 'mcol'; row.appendChild(c); this.cols.push(c); }
    this.el.insertBefore(row, this.sentinel);
  }
  clear() {
    this.io.disconnect();
    this.urls.forEach(u => URL.revokeObjectURL(u));
    this.urls.clear(); this.tiles.clear();
    this.el.innerHTML = '';
    this.idx = 0;
  }
  set(items, minCount = 0) {
    this.clear();
    this.items = items.slice();
    this.layout = this.layoutNow();
    this.mix = this.layout === 'mix';
    this.n = this.colCount();
    this.el.appendChild(this.sentinel);
    this.newRow();
    this.add(Math.max(CHUNK, minCount));
    this.io.observe(this.sentinel);
  }
  add(count) {
    const slice = this.items.slice(this.idx, this.idx + count);
    this.idx += slice.length;
    const need = [];
    for (const id of slice) {
      const p = S.byId.get(id); if (!p) continue;
      const t = this.makeTile(p);
      if (this.mix && this.segCount >= 4) {
        t.classList.add('full');
        this.el.insertBefore(t, this.sentinel);
        this.newRow();
      } else {
        let k = 0; for (let i = 1; i < this.n; i++) if (this.heights[i] < this.heights[k]) k = i;
        this.cols[k].appendChild(t);
        this.heights[k] += (p.h && p.w ? p.h / p.w : 1) + 0.05;
        this.segCount++;
      }
      this.tiles.set(id, t); need.push(id);
    }
    this.loadThumbs(need);
  }
  more() {
    if (this.busy || this.idx >= this.items.length) return;
    this.busy = true; this.add(CHUNK); this.busy = false;
    requestAnimationFrame(() => {
      if (this.idx < this.items.length && this.el.offsetParent !== null &&
          this.sentinel.getBoundingClientRect().top < innerHeight + 1500) this.more();
    });
  }
  makeTile(p) {
    const t = document.createElement('div');
    t.className = 'tile'; t.dataset.id = p.id;
    t.style.aspectRatio = `${p.w || 1} / ${p.h || 1}`;
    t.innerHTML = `<img alt="" draggable="false"><span class="nb">${icon('pencil')}</span>${p.kind === 'video' ? `<span class="vb">${icon('play')}</span>` : ''}<span class="cb"></span><span class="orig"></span>` + (this.opt.caption ? `<span class="cap">${esc(this.opt.caption(p))}</span>` : '');
    this.paint(t, p);
    return t;
  }
  paint(t, p) {
    const f = p.folderId ? S.folderById.get(p.folderId) : null;
    if (f && this.opt.border !== false) { t.classList.add('inf'); t.style.setProperty('--fc', f.color); }
    else { t.classList.remove('inf'); t.style.removeProperty('--fc'); }
    t.classList.toggle('has-note', !!p.note);
    const cb = t.querySelector('.cb');
    if (cb) { const k = this.ctx !== 'car' && carKey(p.id), n = k ? carAll(p.id).length : 0; cb.innerHTML = n > 1 ? `${icon('carousel')}<b>${n}</b>` : ''; }
    if (this.ctx === 'car') t.classList.toggle('decided', !isPending(p) && !isArchived(p));
    const og = t.querySelector('.orig'); if (og) og.textContent = p.origin || '';
    if (this.opt.caption) { const c = t.querySelector('.cap'); if (c) c.textContent = this.opt.caption(p); }
  }
  async loadThumbs(ids) {
    if (!ids.length) return;
    try {
      const blobs = await getThumbs(ids);
      const show = (id, b) => {
        const t = this.tiles.get(id);
        if (!t || !b || this.urls.has(id)) return;
        const u = URL.createObjectURL(b); this.urls.set(id, u);
        const img = t.querySelector('img');
        img.onload = () => t.classList.add('ready');
        img.src = u;
      };
      ids.forEach((id, i) => {
        if (blobs[i]) show(id, blobs[i]);
        else { const p = S.byId.get(id); if (p && p.b && cloudOn()) cloudThumb(id).then(b => show(id, b)); }
      });
    } catch (e) { console.warn('miniaturas', e); }
  }
  has(id) { return this.items.includes(id); }
  remove(id) {
    const t = this.tiles.get(id); if (t) { t.remove(); this.tiles.delete(id); }
    const u = this.urls.get(id); if (u) { URL.revokeObjectURL(u); this.urls.delete(id); }
    const i = this.items.indexOf(id);
    if (i >= 0) { this.items.splice(i, 1); if (i < this.idx) this.idx--; }
    this.relayoutSoon();
    this.more();
  }
  /* Volver a repartir las fotos ya pintadas en las columnas (sin recargar las miniaturas) */
  relayoutSoon() { cancelAnimationFrame(this.rlT); this.rlT = requestAnimationFrame(() => this.relayout()); }
  relayout() {
    const shown = this.items.slice(0, this.idx).filter(id => this.tiles.has(id));
    [...this.el.children].forEach(c => { if (c !== this.sentinel) c.remove(); });
    this.newRow();
    for (const id of shown) {
      const t = this.tiles.get(id), p = S.byId.get(id); if (!p) continue;
      t.classList.remove('full');
      if (this.mix && this.segCount >= 4) { t.classList.add('full'); this.el.insertBefore(t, this.sentinel); this.newRow(); }
      else {
        let k = 0; for (let n = 1; n < this.n; n++) if (this.heights[n] < this.heights[k]) k = n;
        this.cols[k].appendChild(t);
        this.heights[k] += (p.h && p.w ? p.h / p.w : 1) + 0.05;
        this.segCount++;
      }
    }
  }
  update(id) { const t = this.tiles.get(id), p = S.byId.get(id); if (t && p) this.paint(t, p); }
}

/* Pulsación corta (abrir) y larga (menú) sobre las fotos */
function attachPress(el, onTap, onLong) {
  let timer = null, holdT = null, sx = 0, sy = 0, target = null, fired = false;
  const reset = () => {
    clearTimeout(timer); clearTimeout(holdT); timer = holdT = null;
    if (target) target.classList.remove('holding');
  };
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const t = e.target.closest('.tile'); if (!t) return;
    reset(); target = t; fired = false; sx = e.clientX; sy = e.clientY;
    holdT = setTimeout(() => t.classList.add('holding'), 140);
    timer = setTimeout(() => {
      fired = true; timer = null;
      t.classList.remove('holding'); t.classList.remove('pressed'); void t.offsetWidth; t.classList.add('pressed');
      setTimeout(() => t.classList.remove('pressed'), 400);
      lastLongPress = Date.now();
      onLong(t.dataset.id, sx, sy, t);
    }, LONG_PRESS_MS);
  });
  el.addEventListener('pointermove', e => {
    if (timer && (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10)) { reset(); target = null; }
  });
  el.addEventListener('pointerup', () => {
    if (fired) lastLongPress = Date.now();   // el aviso cuenta desde que se suelta el dedo
    const t = target, wasTimer = !!timer;
    reset(); target = null;
    if (t && wasTimer && !fired) onTap(t.dataset.id);
  });
  el.addEventListener('pointercancel', () => { reset(); target = null; });
  el.addEventListener('contextmenu', e => {
    e.preventDefault();
    const t = e.target.closest('.tile');                       // clic derecho en el ordenador
    if (t && e.pointerType !== 'touch' && !radial) { reset(); target = null; openRadial(t.dataset.id, e.clientX, e.clientY, { tile: t, held: false, group: el.id === 'feed' }); }
  });
}

function baseCols(w) { return w < 600 ? 2 : w < 900 ? 3 : w < 1250 ? 4 : 5; }
/* Tamaños de menor a mayor. 'mix' = bloques de 4 fotos en 2 columnas + 1 foto a todo el ancho */
const SIZE_SEQ = [8, 7, 6, 5, 4, 3, 2, 'mix', 1];
function layoutFor(w, size = S.size) {
  const i0 = SIZE_SEQ.indexOf(baseCols(w));
  return SIZE_SEQ[clamp(i0 + size, 0, SIZE_SEQ.length - 1)];
}
function colsFor(w) { const l = layoutFor(w); return l === 'mix' ? 2 : l; }
function layoutLabel(l) { return l === 'mix' ? '2 columnas + 1 grande' : l === 1 ? '1 columna' : `${l} columnas`; }

let MF, MD, MC, MM, MH;
const masonryOf = v => v === 'feed' ? MF : v === 'folder' ? MD : v === 'car' ? MC : v === 'month' ? MM : v === 'done' ? MH : null;

/* =========================================================
   VISTAS
   ========================================================= */
function updateCounter() {
  updateArchiveExit();
  const total = pendingCount(), left = todayLeft();
  const waiting = C.key ? S.photos.reduce((n, p) => n + (!p.b && !localIds.has(p.id) ? 1 : 0), 0) : 0;
  const wEl = $('#waiting');
  if (wEl) { wEl.hidden = !waiting; wEl.textContent = waiting ? `${waiting.toLocaleString('es-ES')} fotos aún no se han subido desde el dispositivo donde las importaste. Irán apareciendo mientras ese dispositivo tenga la app abierta.` : ''; }
  const done = S.day && S.day.handled ? S.day.handled.length : 0;
  if (S.carMode) {
    const ks = new Set(S.photos.filter(VIEWS.feed.pred).map(p => carKey(p.id)));
    $('#counter').innerHTML = `Carruseles: <b id="count-n">${ks.size.toLocaleString('es-ES')}</b><span class="count-total">por decidir</span>`;
  } else if (S.day && S.day.archiveMode) {
    $('#counter').innerHTML = `Archivo: <b id="count-n">${archiveCount().toLocaleString('es-ES')}</b><span class="count-total">${total.toLocaleString('es-ES')} por decidir · ${plural(done, 'gestionada', 'gestionadas')} hoy</span>`;
  } else if (left === null) {
    $('#counter').innerHTML = `Quedan <b id="count-n">${total.toLocaleString('es-ES')}</b> por decidir` +
      (S.dayLimit && S.day && S.day.unlimited ? `<span class="count-total">Hoy de más (tandas de 1.000) · ${plural(done, 'gestionada', 'gestionadas')}</span>` : '');
  } else {
    $('#counter').innerHTML = `Quedan <b id="count-n">${left.toLocaleString('es-ES')}</b> hoy<span class="count-total">${total.toLocaleString('es-ES')} por decidir en total</span>`;
    // Aviso al terminar el lote del día (una vez al día)
    if (left === 0 && total > 0 && S.day && S.day.ids.length && !S.day.doneShown && S.photos.length) {
      S.day.doneShown = true; metaSet('dayBatch', S.day).catch(() => {});
      setTimeout(() => dayDonePopup('Fotos de hoy gestionadas'), 400);
    }
  }
  const def = S.filters.pending && !S.filters.archive && S.filters.show.length === 0;
  $('#filter-dot').hidden = def;
}

/* Ventana "ya has gestionado las de hoy" con opción de seguir sin límite */
async function dayDonePopup(title) {
  const total = pendingCount();
  const v = await ask(title,
    `Has gestionado las fotos diarias. Te quedan por gestionar <b>${total.toLocaleString('es-ES')}</b> fotos en total.` +
    (S.hiddenOrigins.size ? `<br>${plural(hiddenPendingCount(), 'está', 'están')} en tableros ocultos.` : ''),
    [{ label: 'Hasta mañana', kind: 'primary', v: 'stop' }, ...dayNextButton()]);
  await dayNext(v);
}
/* Después del lote: el archivo, en orden aleatorio. Si está vacío, seguir sin límite */
function dayNextButton() {
  const n = archiveCount();
  return n ? [{ label: `Ver archivo (${n.toLocaleString('es-ES')})`, v: 'archive' }] : [{ label: 'Seguir hoy (hasta 1.000)', v: 'more' }];
}
async function dayNext(v) {
  if (v === 'archive') { S.day.archiveMode = true; S.archAsked = false; }
  else if (v === 'more') { S.day.unlimited = true; S.day.archiveMode = false; S.day.seed = ((S.day.seed || 0) + 1) % 1e9; }
  else return;
  await metaSet('dayBatch', S.day); markAllDirty(); renderFeed(); scrollTo(0, 0);
}
/* Al entrar: resumen de ayer (una vez) o aviso si hoy ya está todo gestionado */
let dayPopupAt = 0;
async function enterDayCheck() {
  if (Date.now() - dayPopupAt < 60000 || !$('#sheet').hidden || !$('#tour').hidden || !S.photos.length) return;
  refreshBatch();
  if (S.lastDay && !S.lastDay.shown) {
    dayPopupAt = Date.now();
    S.lastDay.shown = true; await metaSet('lastDay', S.lastDay);
    await ask('Resumen de ayer', `Has gestionado <b>${S.lastDay.handled.toLocaleString('es-ES')}</b> ${S.lastDay.handled === 1 ? 'foto' : 'fotos'}. Te quedan <b>${pendingCount().toLocaleString('es-ES')}</b>.`,
      [{ label: 'Vamos', kind: 'primary' }]);
    return;
  }
  if (S.dayLimit && !S.day.unlimited && !S.day.archiveMode && todayLeft() === 0 && pendingCount() > 0 && S.day.ids.length) {
    dayPopupAt = Date.now();
    await dayDonePopup('Ya has gestionado las de hoy');
  }
}
/* Apuntar cada foto que deja de estar "por decidir" hoy (también las extra) */
function trackHandled(prev, now) {
  if (!S.day) return;
  if (!S.day.handled) S.day.handled = [];
  const wasP = prev && (isPending(prev) || isArchived(prev)), isP = now && (isPending(now) || isArchived(now));
  if (prev && now && isPending(prev) && isArchived(now)) { const id0 = now.id; if (!S.day.handled.includes(id0)) S.day.handled.push(id0); metaSet('dayBatch', S.day).catch(() => {}); return; }
  if (prev && now && isArchived(prev) && isPending(now)) { const k = S.day.handled.indexOf(now.id); if (k >= 0) S.day.handled.splice(k, 1); metaSet('dayBatch', S.day).catch(() => {}); return; }
  const id = (prev || now).id, i = S.day.handled.indexOf(id);
  if (wasP && !isP && i < 0) S.day.handled.push(id);
  else if (!wasP && isP && i >= 0) S.day.handled.splice(i, 1);
  metaSet('dayBatch', S.day).catch(() => {});
}

const hiddenPendingCount = () => S.photos.reduce((n, p) => n + (isPending(p) && isHidden(p) ? 1 : 0), 0);
/* Orden aleatorio del feed: mezcla distinta cada día, pero estable durante el día */
const rankCache = { day: '', map: new Map() };
function rankOf(id) {
  const day = todayStr2() + '|' + ((S.day && S.day.seed) || 0);   // la semilla cambia con el botón de aleatorizar
  if (rankCache.day !== day) { rankCache.day = day; rankCache.map.clear(); }
  let r = rankCache.map.get(id);
  if (r === undefined) {
    let h = 2166136261; const s = day + '|' + id;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    r = h >>> 0; rankCache.map.set(id, r);
  }
  return r;
}
const shuffled = list => list.slice().sort((a, b) => rankOf(a.id) - rankOf(b.id));
const FEED_MAX = 1000;                                 // el feed nunca es infinito: como mucho 1.000 a la vez
/* Cada carrusel ocupa un solo sitio del feed (su primera foto), en una posición al azar */
function feedItems() {
  refreshBatch();
  const out = [], seen = new Set(), base = S.photos.filter(VIEWS.feed.pred);
  const list = S.carMode ? base.sort((a, b) => (a.origin || '').localeCompare(b.origin || '', 'es') || carKey(a.id).localeCompare(carKey(b.id))) : shuffled(base);
  for (const p of list) {
    if (out.length >= FEED_MAX) break;
    if (seen.has(p.id)) continue;
    const m = carMates(p.id); m.forEach(x => seen.add(x));
    out.push(m[0]);
  }
  return out;
}
/* Botón aleatorizar: nuevo orden (y, sin límite o en el archivo, otra tanda de hasta 1.000) */
async function reshuffle(msg = true) {
  if (!S.day) refreshBatch();
  S.day.seed = ((S.day.seed || 0) + 1) % 1e9;
  await metaSet('dayBatch', S.day);
  markAllDirty(); renderFeed(); scrollTo(0, 0);
  if (msg) toast('Orden nuevo');
}

function renderFeed(keep = false) {
  const y = scrollY;
  MF.set(feedItems(), keep ? MF.idx : 0);
  S.dirty.feed = false;
  updateCounter(); updateFeedEmpty();
  if (keep) scrollTo(0, y);
}
function updateFeedEmpty() {
  const el = $('#feed-empty');
  if (MF.items.length) { el.hidden = true; return; }
  el.hidden = false;
  if (S.carMode) { el.innerHTML = `<div class="big-ic">${icon('carousel')}</div>No hay carruseles por decidir.`; return; }
  if (S.day && S.day.archiveMode && archiveCount() > 0) {
    el.innerHTML = `<div class="big-ic">${icon('archive')}</div>Has terminado esta tanda del archivo.<br>Quedan <b>${archiveCount().toLocaleString('es-ES')}</b> archivadas.<br><button class="btn" data-act="next-batch">Otra tanda</button> <button class="btn" data-act="more-today">Seguir hoy (hasta 1.000)</button>`;
    return;
  }
  if (S.day && S.day.unlimited && S.dayLimit && pendingCount() > 0 && S.filters.pending && !S.filters.show.length && !S.day.archiveMode) {
    el.innerHTML = `<div class="big-ic">${icon('done')}</div>Has terminado esta tanda.<br>Te quedan por gestionar <b>${pendingCount().toLocaleString('es-ES')}</b> fotos.<br><button class="btn" data-act="next-batch">Otra tanda (hasta 1.000)</button>`;
    return;
  }
  if (S.day && S.day.archiveMode) {
    el.innerHTML = `<div class="big-ic">${icon('archive')}</div>Has repasado todo el archivo.<br>Te quedan por gestionar <b>${pendingCount().toLocaleString('es-ES')}</b> fotos.<br>${todayLeft() ? `<button class="btn primary" data-act="exit-archive">Volver a home</button> ` : ''}<button class="btn" data-act="more-today">Seguir hoy (hasta 1.000)</button>`;
    return;
  }
  if (!S.photos.length) {
    el.innerHTML = `<div class="big-ic">${icon('image')}</div>Aún no hay fotos.<br>Empieza con unas 20 para probar.<br><button class="btn primary" data-act="import">${icon('plus')} Importar fotos</button>`;
  } else if (S.dayLimit && todayLeft() === 0 && pendingCount() > 0 && S.filters.pending && !S.filters.show.length) {
    el.innerHTML = `<div class="big-ic">${icon('done')}</div>Has gestionado las fotos diarias.<br>Te quedan por gestionar <b>${pendingCount().toLocaleString('es-ES')}</b> fotos en total.<br><span class="muted small-text">Mañana tendrás ${S.dayLimit} nuevas.</span><br>${archiveCount() ? `<button class="btn" data-act="archive-today">Ver archivo (${archiveCount().toLocaleString('es-ES')})</button>` : `<button class="btn" data-act="more-today">Seguir hoy (hasta 1.000)</button>`}`;
  } else if (pendingCount() === 0 && S.filters.pending && !S.filters.show.length) {
    el.innerHTML = `<div class="big-ic">${icon('done')}</div>No queda nada por decidir.<br>Ahora toca hacer.`;
  } else {
    el.innerHTML = `Los filtros actuales no muestran ninguna foto.<br><button class="btn" data-act="reset-filters">Ver Por decidir</button>`;
  }
}

function renderFolders() {
  const el = $('#folders-list');
  (renderFolders.urls || []).forEach(u => URL.revokeObjectURL(u));
  renderFolders.urls = [];
  if (!S.folders.length) {
    el.innerHTML = `<div class="empty"><div class="big-ic">${icon('folder')}</div>Aún no tienes carpetas.<br>Crea una con el botón +, o mantén pulsada una foto del feed.</div>`;
    return;
  }
  const card = f => {
    const ph = folderPhotos(f.id), dn = folderPhotos(f.id, true).length;
    const cover = ph[0] || folderPhotos(f.id, true)[0];
    return `<button class="fcard" data-f="${f.id}" style="--fc:${f.color}">
      <div class="fcover" ${cover ? `data-cover="${cover.id}"` : ''}></div>
      <div class="fbody">
        <div class="fname-l">${esc(f.name)}</div>
        <div class="fmeta">${plural(ph.length, 'foto', 'fotos')}${dn ? ` · ${dn} ${dn === 1 ? 'hecha' : 'hechas'}` : ''}${kidsOf(f.id).length ? ` · ${plural(S.desc.get(f.id).size - 1, 'subtablero', 'subtableros')}` : ''}</div>
        ${f.next ? `<div class="fnext"><b>Lo próximo:</b> ${esc(f.next)}</div>` : ''}
      </div></button>`;
  };
  const act = S.folders.filter(f => isTop(f) && f.state === 'active').sort(byName);
  const some = S.folders.filter(f => isTop(f) && f.state !== 'active').sort(byName);
  el.innerHTML =
    `<h2 class="sec">Activas <span class="muted">${act.length}/${S.activeLimit}</span></h2>` +
    (act.length ? `<div class="fgrid">${act.map(card).join('')}</div>` : `<p class="muted">Ninguna carpeta activa.</p>`) +
    `<h2 class="sec">Algún día <span class="muted">${some.length}</span></h2>` +
    (some.length ? `<div class="fgrid">${some.map(card).join('')}</div>` : `<p class="muted">Ninguna.</p>`);
  const covers = $$('[data-cover]', el);
  getThumbs(covers.map(c => c.dataset.cover)).then(bs => bs.forEach((b, i) => {
    if (!b) return;
    const u = URL.createObjectURL(b); renderFolders.urls.push(u);
    covers[i].innerHTML = `<img alt="" src="${u}">`;
  })).catch(() => {});
}

function renderFolder(keep = false) {
  const f = S.folderById.get(S.curFolder);
  if (!f) { showTab('folders'); return; }
  const y = scrollY;
  $('#fd-name').value = f.name;
  $('#fd-color').style.setProperty('--fc', f.color);
  $('#fd-next').value = f.next || '';
  $('#fd-note').value = f.note || '';
  autoGrow($('#fd-note'));
  $$('#fd-state button').forEach(b => b.classList.toggle('on', b.dataset.s === f.state));
  $('#fd-state').hidden = !isTop(f);
  $('#fd-priv-row').hidden = isTop(f);
  $('#fd-priv').checked = !!f.priv;
  const anc = ancestors(f.id);
  $('#fd-crumbs').hidden = !anc.length;
  $('#fd-crumbs').innerHTML = anc.map(a => `<button data-go="${a.id}">${esc(a.name)}</button><span class="sep">›</span>`).join('') + `<span class="here">${esc(f.name)}</span>`;
  renderSubs(f);
  const items = S.photos.filter(VIEWS.folder.pred).map(p => p.id);
  MD.set(items, keep ? MD.idx : 0);
  S.dirty.folder = false;
  updateFolderCount();
  if (keep) scrollTo(0, y);
}
/* Deslizar hacia la derecha para volver (la pantalla sigue al dedo) */
function setupSwipeBack(el, onBack) {
  let x0 = 0, y0 = 0, t0 = 0, mode = null, dx = 0;
  const set = (v, anim) => { el.style.transition = anim ? 'transform .22s ease-out, opacity .22s' : 'none'; el.style.transform = v ? `translateX(${v}px)` : ''; el.style.opacity = v ? String(Math.max(.5, 1 - v / innerWidth)) : ''; };
  el.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || radial || $('#sheet:not([hidden])') || !$('#viewer').hidden) { mode = 'no'; return; }
    const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); mode = null; dx = 0;
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (mode === 'no' || radial) { if (mode === 'h') set(0, true); mode = 'no'; return; }
    const t = e.touches[0], ddx = t.clientX - x0, ddy = t.clientY - y0;
    if (!mode) {
      if (Math.abs(ddx) < 12 && Math.abs(ddy) < 12) return;
      mode = (ddx > 0 && Math.abs(ddx) > 1.5 * Math.abs(ddy) && !(e.target === document.activeElement && e.target.matches('input, textarea'))) ? 'h' : 'no';
      if (mode === 'no') return;
    }
    e.preventDefault();
    dx = Math.max(0, ddx); set(dx, false);
  }, { passive: false });
  const end = () => {
    if (mode !== 'h') { mode = null; return; }
    mode = null;
    const fast = dx > 40 && dx / Math.max(1, Date.now() - t0) > 0.5;
    if (dx > innerWidth * 0.3 || fast) {
      set(innerWidth, true);
      setTimeout(() => { onBack(); el.style.transition = 'none'; set(0, false); }, 200);
    } else set(0, true);
  };
  el.addEventListener('touchend', end);
  el.addEventListener('touchcancel', end);
}
function renderSubs(f) {
  const kids = kidsOf(f.id), d = depthOf(f.id);
  const canAdd = d < MAX_DEPTH;
  $('#fd-subs').innerHTML =
    (kids.length || canAdd ? `<div class="field-label">Subtableros</div>` : '') +
    `<div class="subs">` +
    kids.map(k => `<button class="subchip" data-sub="${k.id}" style="--fc:${k.color}"><span class="sw"></span><span>${esc(k.name)}</span>${k.priv ? '<span class="muted">· solo dentro</span>' : ''}<span class="muted">${folderPhotos(k.id).length}</span></button>`).join('') +
    (canAdd ? `<button class="subchip add" data-sub="__new">${icon('plus')}<span>Subtablero</span></button>` : '') +
    `<button class="subchip add" data-sub="__move">${icon('folder')}<span>Mover</span></button>` +
    `</div>`;
}
function updateFolderCount() {
  const f = S.folderById.get(S.curFolder); if (!f) return;
  const n = MD.items.length, dn = folderPhotos(f.id, true).length;
  $('#fd-count').textContent = `${plural(n, 'foto', 'fotos')}${dn ? ` · ${dn} en Hechos` : ''}`;
  const em = $('#fd-empty');
  em.hidden = n > 0;
  if (!n) em.innerHTML = 'Sin fotos todavía.<br>Mantén pulsada una foto del feed y elige esta carpeta.';
}

/* ---------- pantalla de un carrusel: todas sus fotos, en orden fijo ---------- */
function openCar(k) {
  if (!k) return;
  if (S.view !== 'car') { S.carFrom = S.view; S.scroll[S.view] = scrollY; }
  S.curCar = k; showTab('car');
}
function closeCar() { showTab(S.carFrom && S.carFrom !== 'car' ? S.carFrom : 'feed'); }
const carUndecided = () => carPhotos(S.curCar).filter(p => canShowInCar(p) && isAvail(p) && (isPending(p) || isArchived(p)));
function renderCar(keep = false) {
  const y = scrollY;
  const items = carPhotos(S.curCar).filter(canShowInCar).map(p => p.id);
  if (!items.length) { if (S.view === 'car') closeCar(); return; }
  MC.set(items, keep ? MC.idx : 0);
  updateCarHead();
  if (keep) scrollTo(0, y);
}
function updateCarHead() {
  const n = MC.items.length, u = carUndecided();
  $('#car-count').textContent = plural(n, 'foto', 'fotos');
  const el = $('#car-actions'); el.hidden = !u.length;
  if (!u.length) return;
  const all = u.length === n, pend = carPhotos(S.curCar).some(p => !isAvail(p));
  const acts = [['done', 'check', 'Hecho'], ['save', 'pin', 'Guardar'], ['month', 'star', 'Este mes'], ...(u.some(isPending) ? [['archive', 'archive', 'Archivo']] : []), ['delete', 'trash', 'Borrar']];
  el.innerHTML = `<div class="field-label">${all ? (n > 1 ? `Las ${n} a la vez` : 'Esta foto') : u.length === 1 ? 'La que queda por decidir' : `Las ${u.length} que quedan por decidir`}${pend ? '. Faltan fotos por subir a la nube.' : ''}</div>` +
    `<div class="act-grid" style="--n:${acts.length}">${acts.map(([a, i, l]) => `<button class="act-btn${a === 'delete' ? ' danger' : ''}" data-car="${a}" aria-label="${l}">${icon(i)}</button>`).join('')}</div>`;
}
function stateText(p) {
  if (!isAvail(p)) return 'Aún sin subir';
  if (p.doneAt) return 'Hecho';
  const f = p.folderId && S.folderById.get(p.folderId);
  return f ? f.name : isMonth(p) ? 'Este mes' : isArchived(p) ? 'Archivo' : '';
}

function renderMonth(keep = false) {
  const y = scrollY;
  const items = S.photos.filter(isMonth).sort((a, b) => b.mes - a.mes).map(p => p.id);
  MM.set(items, keep ? MM.idx : 0);
  S.dirty.month = false;
  updateMonthCount();
  if (keep) scrollTo(0, y);
}
function updateMonthCount() {
  const n = MM.items.length;
  $('#month-count').textContent = n ? `${n} de ${MONTH_MAX}` : '';
  const em = $('#month-empty');
  em.hidden = n > 0;
  if (!n) em.innerHTML = `<div class="big-ic lit">${icon('starLit')}</div>Fotos para tener presentes durante un mes.<br>Mantén pulsada una foto del inicio y elige la estrella.`;
}

function renderDone(keep = false) {
  const y = scrollY;
  const items = S.photos.filter(p => p.doneAt).sort((a, b) => b.doneAt - a.doneAt).map(p => p.id);
  MH.set(items, keep ? MH.idx : 0);
  S.dirty.done = false;
  updateDoneCount();
  if (keep) scrollTo(0, y);
}
function updateDoneCount() {
  const n = MH.items.length;
  $('#done-count').textContent = n ? plural(n, 'hecho', 'hechos') : '';
  const em = $('#done-empty');
  em.hidden = n > 0;
  if (!n) em.innerHTML = `<div class="big-ic">${icon('done')}</div>Aquí verás lo que completes, con su fecha.<br>Mantén pulsada una foto y toca Hecho.`;
}

function renderSizeLimit() {
  const di = $('#day-input'); if (di) di.value = S.dayLimit;
  const dl = $('#day-label'); if (dl) dl.textContent = S.dayLimit ? `${S.dayLimit} fotos por decidir cada día. Un carrusel cuenta como una.` : 'Sin límite: tandas de 1.000 al azar';
  const hl = $('#hidden-label');
  if (hl) hl.textContent = S.hiddenOrigins.size ? `${plural(S.hiddenOrigins.size, 'tablero oculto', 'tableros ocultos')} (${plural(hiddenPendingCount(), 'foto', 'fotos')} por decidir)` : 'Ninguno oculto';
  const so = $('#set-origin'); if (so) so.checked = S.showOrigin !== false;
  $('#size-val').textContent = layoutLabel(layoutFor(document.documentElement.clientWidth));
  $('#lim-input').value = S.activeLimit;
}
async function changeLimit(n) {
  n = clamp(isNaN(n) ? S.activeLimit : n, 1, 20);
  let act = activeFolders();
  while (act.length > n) {
    const choice = await ask('Demasiadas carpetas activas',
      `Tienes ${act.length} activas y el nuevo máximo es ${n}. Pasa una a Algún día:`,
      [...act.map(a => ({ label: `Pasar «${a.name}» a Algún día`, v: a.id })), { label: 'Cancelar', v: null }]);
    if (!choice) { renderSizeLimit(); return; }
    const f = S.folderById.get(choice); f.state = 'someday'; await putFolders([f]);
    act = activeFolders();
  }
  S.activeLimit = n; await metaSet('activeLimit', n);
  S.settingsU = Date.now(); await metaSet('settingsU', S.settingsU); scheduleSync();
  renderSizeLimit();
  toast(n === 1 ? 'Máximo: 1 carpeta activa' : `Máximo: ${n} carpetas activas`);
}
/* Previsión: gestionadas (en carpetas + hechas + borradas) entre los días desde la primera importación */
function humanSpan(days) {
  if (days < 1.5) return 'un día';
  if (days < 13) return `${Math.round(days)} días`;
  if (days < 26) return `${Math.round(days / 7)} semanas`;
  const halves = Math.round(days / 30.44 * 2), m = Math.floor(halves / 2), half = halves % 2;
  if (m === 0) return 'medio mes';
  if (m >= 24) { const y = Math.floor(m / 12), r = m % 12; return `${plural(y, 'año', 'años')}${r ? ` y ${plural(r, 'mes', 'meses')}` : ''}`; }
  return `${m === 1 ? '1 mes' : `${m} meses`}${half ? ' y medio' : ''}`;
}
function renderForecast(handled) {
  const el = $('#set-forecast'); if (!el) return;
  const left = S.photos.reduce((n, p) => n + ((isPending(p) || isArchived(p) || isMonth(p)) && !isHidden(p) ? 1 : 0), 0);
  const start = S.photos.reduce((m, p) => Math.min(m, p.addedAt || Infinity), Infinity);
  if (!left) { el.innerHTML = handled ? '<b>¡Has terminado!</b> No te queda ninguna foto por decidir.' : ''; return; }
  if (!handled || !isFinite(start)) { el.textContent = 'Cuando empieces a gestionar fotos, aquí verás cuándo se prevé que termines.'; return; }
  const days = Math.max(1, (Date.now() - start) / 86400000);
  const rate = handled / days, need = left / rate;
  const end = new Date(Date.now() + need * 86400000);
  const when = end.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
  el.innerHTML = `Llevas <b>${handled.toLocaleString('es-ES')}</b> gestionadas en ${humanSpan(days)} (unas <b>${rate < 10 ? rate.toLocaleString('es-ES', { maximumFractionDigits: 1 }) : Math.round(rate).toLocaleString('es-ES')}</b> al día). ` +
    `Te quedan <b>${left.toLocaleString('es-ES')}</b> (por decidir + archivo + este mes).<br>` +
    `Se prevé que termines en <b>${humanSpan(need)}</b>, hacia ${when}.` +
    (days < 7 ? '<br><span class="muted small-text">Con pocos días de datos la previsión todavía cambia mucho.</span>' : '');
}
/* Tablero del que más borras + comprobación de carruseles */
function renderInsights() {
  const del = new Map(), tot = new Map();
  for (const [k, o] of Object.entries(S.delO)) if (!S.keys.has(k)) { del.set(o, (del.get(o) || 0) + 1); }
  for (const p of S.photos) if (p.origin) tot.set(p.origin, (tot.get(p.origin) || 0) + 1);
  const top = [...del].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es'))[0];
  let h = '';
  if (top) { const all = top[1] + (tot.get(top[0]) || 0); h = `Se borran más fotos de la carpeta <b>${esc(top[0])}</b>: ${top[1].toLocaleString('es-ES')} de ${all.toLocaleString('es-ES')} (${Math.round(top[1] / all * 100)} %).`; }
  const pct = [...del].filter(([, n]) => n >= PCT_MIN).map(([o, n]) => ({ o, n, all: n + (tot.get(o) || 0) })).sort((a, b) => b.n / b.all - a.n / a.all || b.n - a.n)[0];
  if (pct) h += `<br><br>La carpeta con mayor porcentaje de borradas es <b>${esc(pct.o)}</b>: ${Math.round(pct.n / pct.all * 100)} % (${pct.n.toLocaleString('es-ES')} de ${pct.all.toLocaleString('es-ES')}).`;
  if (!top) h = 'Cuando borres fotos, aquí verás de qué carpeta borras más.';
  $('#set-topdel').innerHTML = h;
  const { by } = carIndex(); let n = 0; for (const a of by.values()) n += a.length;
  const ex = by.size ? by.values().next().value.slice(0, 2) : S.photos.slice(0, 2);
  $('#set-car-see').hidden = !by.size;
  $('#set-car').innerHTML = !S.photos.length ? 'Aún no hay fotos.' :
    (by.size ? `<b>${plural(by.size, 'carrusel', 'carruseles')}</b> con ${n.toLocaleString('es-ES')} fotos en total.` : '<b>Ninguno detectado.</b>') +
    `<br><span class="muted small-text fn">${by.size ? 'Ejemplo:' : 'Tus archivos se llaman así:'}<br>${ex.map(p => esc(p.name)).join('<br>')}</span>`;
}
async function renderSettings() {
  renderSizeLimit();
  updateCloudUI();
  $('#set-version').textContent = VERSION;
  const total = S.photos.length, pend = pendingCount();
  const inF = S.photos.filter(p => p.folderId && !p.doneAt).length;
  const dn = S.photos.filter(p => p.doneAt).length;
  $('#set-stats').innerHTML =
    `<span>Total</span><b>${total.toLocaleString('es-ES')}</b>` +
    `<span>Por decidir</span><b>${pend.toLocaleString('es-ES')}</b>` +
    `<span>Este mes</span><b>${monthCount().toLocaleString('es-ES')}</b>` +
    `<span>En carpetas</span><b>${inF.toLocaleString('es-ES')}</b>` +
    `<span>Hechos</span><b>${dn.toLocaleString('es-ES')}</b>` +
    `<span>Carpetas</span><b>${S.folders.length}</b>` +
    `<span>Borradas</span><b>${S.deletedKeys.size.toLocaleString('es-ES')}</b>`;
  renderInsights();
  renderForecast(inF + dn + S.deletedKeys.size);
  $('#set-last-export').textContent = S.lastExport
    ? `Última copia: ${fmtDate(S.lastExport)}.`
    : 'Todavía no has exportado ninguna copia.';
  const nd = S.deletedKeys.size;
  $('#set-deleted').textContent = nd
    ? `La app recuerda ${plural(nd, 'foto borrada', 'fotos borradas')} para no volver a importarlas. Si quieres poder importarlas otra vez, toca Olvidar.`
    : 'No hay fotos borradas recordadas.';
  $('#set-forget').disabled = !nd;
  const st = $('#set-storage');
  st.innerHTML = '<span>Calculando…</span><b></b>';
  let html = '';
  try {
    const e = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
    if (e) {
      html += `<span>Ocupa la app</span><b>${fmtBytes(e.usage)}</b>`;
      if (e.quota) html += `<span>Disponible aprox.</span><b>${fmtBytes(Math.max(0, e.quota - e.usage))}</b>`;
    }
    const per = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted() : null;
    html += `<span>Protegido contra borrado</span><b>${per === null ? '—' : per ? 'Sí' : 'No'}</b>`;
  } catch (e) { html = '<span>No disponible</span><b></b>'; }
  st.innerHTML = html;
}

function rerenderCurrent(keep = true) {
  if (S.view === 'feed') renderFeed(keep);
  else if (S.view === 'folder') renderFolder(keep);
  else if (S.view === 'car') renderCar(keep);
  else if (S.view === 'month') renderMonth(keep);
  else if (S.view === 'done') renderDone(keep);
  else if (S.view === 'folders') renderFolders();
  else if (S.view === 'settings') renderSettings();
  updateCounter();
}
function markAllDirty() { S.dirty = { feed: true, folder: true, month: true, done: true }; }

function showTab(name) {
  S.scroll[S.view] = scrollY;
  const prev = S.view;
  S.view = name;
  $$('.screen').forEach(s => { s.hidden = s.id !== 'scr-' + name; });
  const tn = name === 'car' ? S.carFrom || 'feed' : name, tabName = tn === 'folder' ? 'folders' : tn;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tabName));
  if (name === 'feed' && S.dirty.feed) { if (prev === 'car') MF.set(feedItems(), MF.idx), S.dirty.feed = false, updateCounter(), updateFeedEmpty(); else renderFeed(); }
  if (name === 'car') renderCar();
  if (name === 'folder') renderFolder();
  if (name === 'month') renderMonth();                             // siempre: alguna puede haber terminado su mes
  if (name === 'done' && (S.dirty.done || prev !== 'done')) renderDone();
  if (name === 'folders') renderFolders();
  if (name === 'settings') renderSettings();
  if (name === 'feed') updateReminder();
  const y = name === 'folder' || name === 'car' ? 0 : (S.scroll[name] || 0);
  requestAnimationFrame(() => scrollTo(0, y));
}

function openFolder(id) {
  if (S.view !== 'folder') S.scroll[S.view] = scrollY;
  S.curFolder = id;
  showTab('folder');
}

/* Tras cada cambio: quitar o repintar solo lo necesario */
function afterChange(ids, { deleted = false } = {}) {
  updateCounter();
  for (const [k, v] of Object.entries(VIEWS)) {
    const m = masonryOf(k);
    for (const id of ids) {
      const p = S.byId.get(id);
      const has = m.has(id);
      const ok = !deleted && p && v.pred(p);
      if (has && !ok) m.remove(id);
      else if (has) m.update(id);
      else if (ok) S.dirty[k] = true;
    }
  }
  // La portada o el número del carrusel pueden haber cambiado
  if (S.view !== 'feed') { if (deleted || ids.some(carKey)) S.dirty.feed = true; }
  else if (ids.some(id => { const k = carKey(id); return k && carPhotos(k).some(x => VIEWS.feed.pred(x)); })) renderFeed(true);
  if (S.view === 'car') { if (!MC.items.length || (ids.length > 1 && !carUndecided().length)) closeCar(); else updateCarHead(); }
  if (S.view === 'feed') updateFeedEmpty();
  if (S.view === 'folder') updateFolderCount();
  if (S.view === 'month') updateMonthCount();
  if (S.view === 'done') updateDoneCount();
  if (S.view === 'folders') renderFolders();
  viewerAfterChange(ids, deleted);
}

/* =========================================================
   AVISO CON DESHACER
   ========================================================= */
let toastT = null;
function hideToast() { const el = $('#toast'); el.classList.remove('show'); setTimeout(() => { if (!el.classList.contains('show')) el.hidden = true; }, 220); }
function toast(msg, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(msg)}</span>` + (undo ? `<button type="button" aria-label="Deshacer">${icon('undo')}</button>` : '');
  el.hidden = false; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  clearTimeout(toastT);
  if (undo) el.querySelector('button').onclick = async () => {
    clearTimeout(toastT); hideToast();
    try { await undo(); toast('Deshecho'); } catch (e) { toast('No se pudo deshacer'); console.error(e); }
  };
  toastT = setTimeout(hideToast, undo ? 6000 : 2500);
}

/* =========================================================
   HOJA INFERIOR Y DIÁLOGOS
   ========================================================= */
let sheetToken = 0, sheetOpenedAt = 0, sheetOnClose = null, lastLongPress = 0;
/* Solo justo después de una pulsación larga: el dedo que abre el menú no debe pulsar nada al soltarse */
const justLongPressed = () => Date.now() - lastLongPress < 400;
function openSheet(html, { onClose } = {}) {
  const sh = $('#sheet'), panel = sh.querySelector('.sheet-panel');
  if (!sh.hidden && sheetOnClose) { const f = sheetOnClose; sheetOnClose = null; f(); }
  const token = ++sheetToken;
  panel.innerHTML = '<div class="grab"></div>' + html;
  sh.hidden = false; sheetOpenedAt = Date.now();
  panel.scrollTop = 0;                                    // después de mostrarla: oculta, el navegador ignora el scroll y recupera el anterior
  requestAnimationFrame(() => { panel.scrollTop = 0; sh.classList.add('open'); });
  document.body.classList.add('locked');
  sheetOnClose = onClose || null;
  const close = () => {
    if (token !== sheetToken) return;
    sheetToken++;
    sh.classList.remove('open');
    if ($('#viewer').hidden) document.body.classList.remove('locked');
    const cb = sheetOnClose; sheetOnClose = null;
    setTimeout(() => { if (!sh.classList.contains('open')) { sh.hidden = true; } }, 230);
    if (cb) cb();
  };
  sh.querySelector('.sheet-backdrop').onclick = () => { if (!justLongPressed()) close(); };
  return { panel, close };
}
/* Teclado de iOS: subir la hoja por encima y limitar su altura a la zona visible */
function fitSheetToKeyboard() {
  const vv = window.visualViewport; if (!vv) return;
  const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
  const root = document.documentElement.style;
  root.setProperty('--kb', kb + 'px');
  root.setProperty('--vvh', vv.height + 'px');
  document.body.classList.toggle('kb-open', kb > 80);
}
if (window.visualViewport) {
  visualViewport.addEventListener('resize', fitSheetToKeyboard);
  visualViewport.addEventListener('scroll', fitSheetToKeyboard);
}

/* Evita que el dedo que abrió el menú pulse un botón sin querer */
document.addEventListener('click', e => {
  if (e.target.closest && e.target.closest('#sheet') && justLongPressed()) { e.stopPropagation(); e.preventDefault(); }
}, true);

function ask(title, text, buttons) {
  return new Promise(res => {
    let done = false;
    const finish = v => { if (!done) { done = true; res(v); } };
    const { panel, close } = openSheet(
      `<h3 class="sh-title">${esc(title)}</h3>${text ? `<p class="sh-text">${text}</p>` : ''}` +
      `<div class="sh-btns">${buttons.map((b, i) => `<button class="btn ${b.kind || ''}" data-b="${i}">${esc(b.label)}</button>`).join('')}</div>`,
      { onClose: () => finish(null) });
    panel.onclick = e => {
      const b = e.target.closest('[data-b]'); if (!b) return;
      finish(buttons[+b.dataset.b].v ?? null); close();
    };
  });
}

/* =========================================================
   MENÚ DE PULSACIÓN LARGA
   ========================================================= */
function photoActions(p) {
  return [
    p.doneAt ? ['undone', 'undo', 'Devolver al feed'] : ['done', 'check', 'Hecho'],
    ['save', 'pin', 'Guardar'],
    ...(isPending(p) || isArchived(p) ? [['month', 'star', 'Este mes']] : []),
    ...(isMonth(p) ? [['unmonth', 'undo', 'Sacar de este mes']] : []),
    ...(isPending(p) ? [['archive', 'archive', 'Archivo']] : []),
    ...(isArchived(p) ? [['unarchive', 'undo', 'Sacar del archivo']] : []),
    ...(p.folderId ? [['unfolder', 'folderOut', 'Sacar de la carpeta']] : []),
    ['delete', 'trash', 'Borrar']
  ];
}
async function runAction(id, a) {
  if (a === 'delete' && Array.isArray(id) && id.length > 1) {
    const ok = await ask('Borrar carrusel', `Se borran de la app sus ${id.length} fotos.`, [{ label: `Borrar las ${id.length}`, kind: 'danger', v: true }, { label: 'Cancelar', v: false }]);
    if (!ok) return;
  }
  if (a === 'done') await doDone(id);
  else if (a === 'undone') await doUndone(id);
  else if (a === 'delete') await doDelete(id);
  else if (a === 'unfolder') await doUnfolder(id);
  else if (a === 'save') openSaveSheet(id);
  else if (a === 'archive') await doArchive(id);
  else if (a === 'unarchive') await doUnarchive(id);
  else if (a === 'month') await doMonth(id);
  else if (a === 'unmonth') await doUnmonth(id);
}

/* ---------- menú de bolitas (tipo Pinterest) ----------
   Mantener pulsado: salen bolitas alrededor del dedo; deslizar hasta una y soltar la ejecuta.
   Si se suelta sin elegir, el menú se queda abierto para tocar una bolita (o fuera para cerrar). */
let radial = null;
function openRadial(id, x, y, { tile = null, held = true, group = false } = {}) {
  const p = S.byId.get(id); if (!p) return;
  closeRadial(true);
  const acts = photoActions(p);
  const mates = group ? carMates(id) : [id];                    // en el inicio, el menú actúa sobre todo el carrusel
  const W = innerWidth, H = innerHeight, M = 36;
  let R = 100;
  // dirección: hacia el centro de la pantalla (por defecto, hacia arriba)
  let base = Math.atan2(H / 2 - y, W / 2 - x);
  if (Math.hypot(W / 2 - x, H / 2 - y) < 60) base = -Math.PI / 2;
  const gap = acts.length > 4 ? 72 : 80;                        // separación entre bolitas (px)
  let step = gap / R;
  // girar el abanico hasta que todas las bolitas quepan en pantalla (lo más cerca posible de la dirección ideal)
  const fits = bs => { for (let k = 0; k < acts.length; k++) { const an = bs + (k - (acts.length - 1) / 2) * step, px = x + Math.cos(an) * R, py = y + Math.sin(an) * R; if (px < M || px > W - M || py < M + 20 || py > H - M) return false; } return true; };
  // en las esquinas no cabe con el radio normal: se aleja del dedo hasta que quepan sin montarse
  let placed = false;
  for (const r of [100, 125, 150, 180, 215, 250]) {
    R = r; step = gap / R;
    for (let d = 0; d <= Math.PI; d += 0.1) { if (fits(base + d)) { base += d; placed = true; break; } if (fits(base - d)) { base -= d; placed = true; break; } }
    if (placed) break;
  }
  if (!placed) { R = 100; step = gap / R; }
  const ov = document.createElement('div');
  ov.id = 'radial';
  let html = '';
  if (tile) {
    const r = tile.getBoundingClientRect(), im = tile.querySelector('img');
    if (im && im.src) html += `<img class="rd-lift" src="${im.src}" alt="" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px">`;
  }
  html += `<div class="rd-origin" style="left:${x}px;top:${y}px"></div>`;
  const pos = acts.map(([a, i, l], k) => {
    const ang = base + (k - (acts.length - 1) / 2) * step;
    const bx = clamp(x + Math.cos(ang) * R, M, W - M), by = clamp(y + Math.sin(ang) * R, M + 20, H - M);
    html += `<button class="rd-b${a === 'delete' ? ' danger' : ''}" data-a="${a}" aria-label="${l}" style="left:${bx}px;top:${by}px;--dx:${x - bx}px;--dy:${y - by}px;--k:${k}">${icon(i)}<span class="rd-l">${mates.length > 1 ? `${l} · ${mates.length}` : l}</span></button>`;
    return { a, x: bx, y: by };
  });
  ov.innerHTML = html;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add('on'));
  const st = { id, ov, pos, x, y, held, hot: null, openedAt: Date.now() };
  radial = st;

  const setHot = a => {
    if (st.hot === a) return; st.hot = a;
    ov.querySelectorAll('.rd-b').forEach(b => b.classList.toggle('hot', b.dataset.a === a));
  };
  const pick = (cx, cy) => {
    if (Math.hypot(cx - x, cy - y) < 34) return null;            // aún junto al dedo
    let best = null, bd = 1e9;
    for (const q of pos) { const d = Math.hypot(cx - q.x, cy - q.y); if (d < bd) { bd = d; best = q; } }
    return bd < 64 ? best.a : null;
  };
  const fire = a => { closeRadial(); lastLongPress = Date.now(); runAction(mates.length > 1 ? mates : id, a); };

  // dedo todavía apoyado: seguir el movimiento a nivel de documento
  const onTM = e => { if (!st.held) return; e.preventDefault(); const t = e.touches[0]; if (t) setHot(pick(t.clientX, t.clientY)); };
  const onPM = e => { if (!st.held || e.pointerType === 'touch') return; setHot(pick(e.clientX, e.clientY)); };
  const release = () => {
    if (!st.held) return; st.held = false;
    lastLongPress = Date.now();
    if (st.hot) fire(st.hot); else setHot(null);               // sin elegir: queda abierto
  };
  const onTE = e => { if (!e.touches.length) release(); };
  const onPU = e => { if (e.pointerType !== 'touch') release(); };
  document.addEventListener('touchmove', onTM, { passive: false });
  document.addEventListener('pointermove', onPM);
  document.addEventListener('touchend', onTE);
  document.addEventListener('touchcancel', onTE);
  document.addEventListener('pointerup', onPU);
  st.off = () => {
    document.removeEventListener('touchmove', onTM);
    document.removeEventListener('pointermove', onPM);
    document.removeEventListener('touchend', onTE);
    document.removeEventListener('touchcancel', onTE);
    document.removeEventListener('pointerup', onPU);
  };

  // modo toque (dedo ya levantado): tocar una bolita o fuera
  let downOn = null;
  ov.addEventListener('pointerdown', e => { if (st.held) return; e.preventDefault(); const b = e.target.closest('.rd-b'); downOn = b ? b.dataset.a : '__bg'; if (b) setHot(b.dataset.a); });
  ov.addEventListener('pointerup', e => {
    if (st.held || downOn === null) return;
    const b = e.target.closest('.rd-b'), a = b ? b.dataset.a : '__bg', was = downOn; downOn = null;
    if (a === '__bg') { if (was === '__bg') closeRadial(); else setHot(null); }
    else if (a === was) fire(a);
  });
  ov.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
  ov.addEventListener('contextmenu', e => e.preventDefault());
}
function closeRadial(now = false) {
  const st = radial; if (!st) return; radial = null;
  st.off();
  if (now) { st.ov.remove(); return; }
  st.ov.classList.remove('on'); st.ov.classList.add('closing');
  setTimeout(() => st.ov.remove(), 320);                        // traga el clic fantasma de iOS
}
addEventListener('keydown', e => { if (e.key === 'Escape' && radial) closeRadial(); });

function openActions(id) {
  const p = S.byId.get(id); if (!p) return;
  const cf = p.folderId ? S.folderById.get(p.folderId) : null;
  const info = (cf ? `<span class="chipc"><span class="sw" style="--fc:${cf.color}"></span>${esc(cf.name)}</span>` : 'Por decidir') +
    (p.doneAt ? ` · Hecho el ${fmtDate(p.doneAt)}` : '') + (isMonth(p) ? ` · Este mes, hasta el ${fmtDay(monthEnd(p.mes))}` : '');
  const btns = photoActions(p);
  const html =
    `<div class="act-head"><img class="act-thumb" id="act-thumb" alt=""><div class="act-info">${info}</div></div>` +
    `<div class="act-grid" style="--n:${btns.length}">` +
    btns.map(([a, i, l]) => `<button class="act-btn ${a === 'delete' ? 'danger' : a === 'save' ? 'save' : ''}" data-a="${a}" aria-label="${l}">${icon(i)}</button>`).join('') +
    `</div>`;
  let thumbUrl = null;
  const { panel, close } = openSheet(html, { onClose: () => { if (thumbUrl) URL.revokeObjectURL(thumbUrl); } });
  getThumb(id).then(b => { if (b) { thumbUrl = URL.createObjectURL(b); const im = $('#act-thumb', panel); if (im) im.src = thumbUrl; } });
  panel.onclick = async e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a; close(); await runAction(id, a);
  };
}

/* ---------- acciones sobre fotos ---------- */
async function restorePhotos(prevs) {
  const list = prevs.filter(pr => S.byId.has(pr.id)).map(pr => { const cur = { ...S.byId.get(pr.id) }; const p = Object.assign(S.byId.get(pr.id), { arch: null, mes: null }, pr); trackHandled(cur, p); return p; });
  await putPhotos(list);
  markAllDirty(); rerenderCurrent(true);
  viewerAfterChange(list.map(p => p.id), false);
}
/* Cambiar una foto o varias a la vez (un carrusel): un solo aviso y un solo Deshacer para todas */
async function changePhotos(id, fn, msg) {
  const ids = [].concat(id).filter(x => S.byId.has(x)); if (!ids.length) return;
  const prevs = [], list = [];
  for (const x of ids) { const p = S.byId.get(x), prev = { ...p }; fn(p); trackHandled(prev, p); prevs.push(prev); list.push(p); }
  await putPhotos(list); afterChange(ids);
  const text = typeof msg === 'function' ? msg(list[0]) : msg;
  toast(ids.length > 1 ? `${text} · ${ids.length} fotos` : text, () => restorePhotos(prevs));
}
const doMove = (id, folderId) => changePhotos(id, p => { p.folderId = folderId; p.arch = null; p.mes = null; }, () => { const f = S.folderById.get(folderId); return `A ${f ? f.name : 'la carpeta'}`; });
const doUnfolder = id => changePhotos(id, p => { p.folderId = null; }, p => p.doneAt ? 'Quitada de la carpeta' : 'Vuelve a Por decidir');
const doArchive = id => changePhotos(id, p => { p.arch = Date.now(); p.mes = null; }, 'Al archivo');
/* Al sacarla del archivo entra en las fotos de hoy (aunque el lote esté completo), para que se vea ya en el inicio */
async function doUnarchive(id) {
  const ids = [].concat(id);
  if (S.day && S.dayLimit) { S.day.extra = [...new Set([...(S.day.extra || []), ...ids.filter(x => !S.day.ids.includes(x))])]; ids.forEach(x => { if (!S.day.ids.includes(x)) S.day.ids.push(x); if (S.daySet) S.daySet.add(x); }); }
  await changePhotos(id, p => { p.arch = null; }, 'Vuelve a Por decidir');
  if (!(S.day && S.day.archiveMode)) return;
  updateArchiveExit();
  if (S.archAsked) return;                                       // una vez por visita al archivo; después queda el botón de arriba
  S.archAsked = true;
  hideToast();                                                    // si no, taparía el botón
  if (!$('#viewer').hidden) closeViewer();
  const v = await ask('Ya hay fotos en home', 'Lo que saques del archivo te espera allí.', [{ label: 'Volver a home', kind: 'primary', v: true }, { label: 'Seguir en el archivo', v: false }]);
  if (v) await exitArchive();
}
async function exitArchive() {
  S.day.archiveMode = false; S.day.doneShown = false;
  await metaSet('dayBatch', S.day);
  markAllDirty(); S.scroll.feed = 0;
  if (S.view !== 'feed') showTab('feed'); else { renderFeed(); scrollTo(0, 0); }
}
const updateArchiveExit = () => { $('#arch-exit').hidden = !(S.day && S.day.archiveMode && !S.carMode); };
async function doMonth(id) {
  const n = [].concat(id).length, have = monthCount();
  if (have + n > MONTH_MAX) {
    const v = await ask('Este mes está lleno', `Hay ${have} de ${MONTH_MAX} fotos${n > 1 ? ` y quieres añadir ${n}` : ''}. Saca alguna para hacer sitio.`,
      [{ label: 'Ver Este mes', kind: 'primary', v: true }, { label: 'Cancelar', v: false }]);
    if (v) { if (!$('#viewer').hidden) closeViewer(); showTab('month'); }
    return;
  }
  return sendMonth(id);
}
const sendMonth = id => changePhotos(id, p => { p.mes = Date.now(); p.arch = null; }, p => `Este mes, hasta el ${fmtDay(monthEnd(p.mes))}`);
const doUnmonth = id => changePhotos(id, p => { p.mes = null; }, 'Vuelve a Por decidir');
const doDone = id => changePhotos(id, p => { p.doneAt = Date.now(); p.arch = null; p.mes = null; }, 'Hecho');
const doUndone = id => changePhotos(id, p => { p.doneAt = null; }, 'Devuelta');
async function deletePhotos(ids) {
  const t = tx(['photos', 'thumbs', 'originals'], 'readwrite');
  ids.forEach(id => { t.objectStore('photos').delete(id); t.objectStore('thumbs').delete(id); t.objectStore('originals').delete(id); });
  await txDone(t);
  const set = new Set(ids);
  if (noteDeleted(ids.map(id => S.byId.get(id)).filter(Boolean))) touchDelO();
  ids.forEach(id => { const p = S.byId.get(id); if (p) { S.keys.delete(p.key); S.deletedKeys.add(p.key); } });
  S.photos = S.photos.filter(p => !set.has(p.id));
  const now = Date.now(); ids.forEach(id => { S.tombP[id] = now; });
  if (typeof C !== 'undefined') { ids.forEach(id => C.blobMine.add(id)); metaSet('cloudBlobMine', [...C.blobMine]).catch(() => {}); }
  await saveDeleted(); saveTombs(); scheduleSync();
}
async function doDelete(id) {
  const ps = [].concat(id).map(x => S.byId.get(x)).filter(Boolean); if (!ps.length) return;
  const copy = async b => b ? new Blob([await b.arrayBuffer()], { type: b.type }) : null;
  const saved = [];
  for (const p of ps) {
    let thumb = null, orig = null;
    try { [thumb, orig] = await Promise.all([getThumbAny(p.id).then(copy), getOriginal(p.id).then(copy)]); } catch (e) { thumb = orig = null; }
    saved.push({ p, thumb, orig });
  }
  for (const p of ps) { trackHandled(p, null); if (C.cache[p.id]) { delete C.cache[p.id]; saveCache(); } }
  const ids = ps.map(p => p.id), wasCar = ids.some(carKey);
  await deletePhotos(ids);
  ids.forEach(x => S.byId.delete(x));      // antes de recalcular, para que el contador ya no las cuente
  afterChange(ids, { deleted: true });
  if (wasCar && S.view === 'feed') renderFeed(true);
  const canUndo = saved.every(s => s.thumb && (s.orig || s.p.b));
  toast(ids.length > 1 ? `Borradas de la app · ${ids.length} fotos` : 'Borrada de la app', !canUndo ? null : async () => {
    const now = Date.now();
    for (const { p, orig } of saved) {
      p.u = now; delete S.tombP[p.id];
      p.b = orig ? false : !!p.b;            // si tenemos el original, se vuelve a subir
    }
    saveTombs();
    const t = tx(['photos', 'thumbs', 'originals'], 'readwrite');
    for (const { p, thumb, orig } of saved) {
      t.objectStore('photos').put(p);
      if (thumb) t.objectStore('thumbs').put(thumb, p.id);
      if (orig) t.objectStore('originals').put(orig, p.id);
    }
    await txDone(t);
    for (const { p } of saved) { S.byId.set(p.id, p); S.photos.push(p); S.keys.add(p.key); S.deletedKeys.delete(p.key); }
    sortPhotos(); await saveDeleted();
    for (const { p } of saved) trackHandled(null, p);
    markAllDirty(); rerenderCurrent(true); scheduleSync();
  });
}

/* =========================================================
   CARPETAS
   ========================================================= */
function refreshSuggestions() {
  const freq = new Map();
  const add = s => String(s || '').toLowerCase().split(/[^a-záéíóúüñ0-9]+/i)
    .forEach(w => { if (w.length >= 3) freq.set(w, (freq.get(w) || 0) + 1); });
  S.folders.forEach(f => { add(f.name); add(f.next); add(f.note); });
  const words = [...freq].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([w]) => w);
  $('#sug-words').innerHTML = words.map(w => `<option value="${esc(w.charAt(0).toUpperCase() + w.slice(1))}">`).join('');
}

/* Activar respetando el máximo de 3 */
async function setActive(f) {
  if (f.state === 'active') return true;
  const act = activeFolders().filter(x => x.id !== f.id);
  if (act.length >= S.activeLimit) {
    const choice = await ask(S.activeLimit === 1 ? 'Ya tienes 1 carpeta activa' : `Ya tienes ${S.activeLimit} carpetas activas`,
      `Para activar «${esc(f.name)}», pasa otra a Algún día:`,
      [...act.map(a => ({ label: `Pasar «${a.name}» a Algún día`, v: a.id })), { label: 'Cancelar', v: null }]);
    if (!choice) return false;
    const other = S.folderById.get(choice);
    other.state = 'someday';
    f.state = 'active';
    await putFolders([other, f]);
    toast(`«${other.name}» pasa a Algún día`);
  } else {
    f.state = 'active';
    await putFolders([f]);
  }
  return true;
}

async function createFolder(name, color, wantActive, parentId = null) {
  const f = { id: uid(), name, color, note: '', next: '', state: 'someday', createdAt: Date.now(), parentId: parentId || null };
  S.folders.push(f); indexFolders();
  await putFolders([f]);
  if (wantActive && !parentId) await setActive(f);
  refreshSuggestions();
  return f;
}

function newFolderDialog(parentId = null) {
  return new Promise(res => {
    let done = false;
    const finish = v => { if (!done) { done = true; res(v); } };
    const parent = parentId ? S.folderById.get(parentId) : null;
    let color = parent ? parent.color : nextColor();
    let state = activeFolders().length < S.activeLimit ? 'active' : 'someday';
    refreshSuggestions();
    const { panel, close } = openSheet(
      `<h3 class="sh-title">${parent ? `Nuevo subtablero en «${esc(parent.name)}»` : 'Nueva carpeta'}</h3>
       <input class="inp" id="nf-name" placeholder="Nombre" list="sug-words" autocomplete="off" maxlength="40">
       <div class="swatches">${COLORS.map(c => `<button class="swb" data-c="${c.c}" style="--fc:${c.c}" aria-label="${c.n}"></button>`).join('')}</div>
       ${parent ? '' : `<div class="seg" id="nf-state"><button data-s="active">Activa</button><button data-s="someday">Algún día</button></div>`}
       <div class="sh-btns"><button class="btn primary" data-b="ok">Crear</button><button class="btn" data-b="cancel">Cancelar</button></div>`,
      { onClose: () => finish(null) });
    const paint = () => {
      $$('.swb', panel).forEach(b => b.classList.toggle('on', b.dataset.c === color));
      $$('#nf-state button', panel).forEach(b => b.classList.toggle('on', b.dataset.s === state));
    };
    paint();
    setTimeout(() => $('#nf-name', panel).focus(), 300);
    panel.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.c) { color = b.dataset.c; paint(); }
      else if (b.dataset.s) { state = b.dataset.s; paint(); }
      else if (b.dataset.b === 'cancel') close();
      else if (b.dataset.b === 'ok') {
        const name = $('#nf-name', panel).value.trim();
        if (!name) { $('#nf-name', panel).focus(); return; }
        done = true;          // que cerrar la hoja no devuelva "nada"
        close();
        const f = await createFolder(name, color, state === 'active', parentId);
        res(f);
      }
    };
  });
}

function colorDialog(f) {
  const { panel, close } = openSheet(
    `<h3 class="sh-title">Color de la carpeta</h3><div class="swatches">${COLORS.map(c => `<button class="swb ${c.c === f.color ? 'on' : ''}" data-c="${c.c}" style="--fc:${c.c}" aria-label="${c.n}"></button>`).join('')}</div>`);
  panel.onclick = async e => {
    const b = e.target.closest('[data-c]'); if (!b) return;
    f.color = b.dataset.c; await putFolders([f]); close();
    renderFolder(true); markAllDirty(); S.dirty.folder = false;
  };
}

async function deleteFolder(f) {
  const sub = [...S.desc.get(f.id)], subSet = new Set(sub);
  const parent = S.folderById.get(parentOf(f.id));
  const ids = S.photos.filter(p => p.folderId && subSet.has(p.folderId));
  const nSub = sub.length - 1;
  const dest = parent ? `a «${esc(parent.name)}»` : 'a Por decidir';
  const ok = await ask(`Borrar «${f.name}»`,
    `${nSub ? `Se borran también sus ${plural(nSub, 'subtablero', 'subtableros')}. ` : ''}La carpeta y su nota desaparecen. ${ids.length ? `${ids.length === 1 ? 'Su foto pasa' : `Sus ${ids.length.toLocaleString('es-ES')} fotos pasan`} ${dest} (las de Hechos siguen en Hechos).` : ''} Las fotos no se borran.`,
    [{ label: nSub ? 'Borrar todo' : 'Borrar carpeta', kind: 'danger', v: true }, { label: 'Cancelar', v: false }]);
  if (!ok) return;
  const prevF = sub.map(id => ({ ...S.folderById.get(id) })), prevP = ids.map(p => ({ ...p }));
  ids.forEach(p => { p.folderId = parent ? parent.id : null; });
  await putPhotos(ids);
  for (const id of sub) await delFolderDB(id);
  S.folders = S.folders.filter(x => !subSet.has(x.id)); indexFolders();
  const wasShown = S.filters.show.filter(x => subSet.has(x));
  S.filters.show = S.filters.show.filter(x => !subSet.has(x)); await saveFilters();
  markAllDirty(); if (parent) openFolder(parent.id); else showTab('folders'); updateCounter();
  toast(nSub ? 'Carpeta y subtableros borrados' : 'Carpeta borrada', async () => {
    prevF.forEach(x => { delete S.tombF[x.id]; S.folders.push(x); }); indexFolders(); await putFolders(prevF);
    if (wasShown.length) { S.filters.show.push(...wasShown); await saveFilters(); }
    await restorePhotos(prevP);
  });
}

/* Mover una carpeta dentro de otra (o sacarla a principal) */
function moveFolderDialog(f) {
  const own = S.desc.get(f.id), h = heightOf(f.id), cur = parentOf(f.id);
  const opts = treeList().filter(({ f: t }) => !own.has(t.id) && depthOf(t.id) + h <= MAX_DEPTH);
  const { panel, close } = openSheet(
    `<h3 class="sh-title">Mover «${esc(f.name)}» a</h3>
     <div class="folder-list">
       <button class="frow ${!cur ? 'cur' : ''}" data-t="__top">${icon('grid')}<span class="fname">Carpeta principal</span></button>
       ${opts.map(({ f: t, d }) => `<button class="frow ${t.id === cur ? 'cur' : ''}" data-t="${t.id}" style="--ind:${d}"><span class="sw" style="--fc:${t.color}"></span><span class="fname">${esc(t.name)}</span></button>`).join('')}
     </div>
     ${h > 1 ? `<p class="muted small-text">Solo salen los sitios donde cabe con sus subtableros (máximo ${MAX_DEPTH} niveles).</p>` : ''}`);
  panel.onclick = async e => {
    const b = e.target.closest('[data-t]'); if (!b) return;
    const to = b.dataset.t === '__top' ? null : b.dataset.t;
    close();
    if (to === cur) return;
    const wasTop = !cur;
    f.parentId = to; f.state = 'someday';
    await putFolders([f]); indexFolders();
    markAllDirty(); renderFolder(true); updateCounter();
    toast(to ? `Movida a «${S.folderById.get(to).name}»` : (wasTop ? 'Movida' : 'Ahora es carpeta principal (Algún día)'));
  };
}

/* Guardado automático de los campos de la carpeta */
const saveTimers = {};
function debounceSave(key, fn, ms = 450) { clearTimeout(saveTimers[key]); saveTimers[key] = setTimeout(fn, ms); }
function autoGrow(t) { t.style.height = 'auto'; t.style.height = Math.max(140, t.scrollHeight + 2) + 'px'; }

/* =========================================================
   FILTROS
   ========================================================= */
function openFilters() {
  const { panel } = openSheet('');
  const draw = () => {
    const f = S.filters;
    const rows = [{ id: '__pending', name: 'Por decidir', color: null, count: pendingCount(), on: f.pending },
      { id: '__archive', name: 'Archivo', color: null, count: archiveCount(), on: !!f.archive },
      ...treeList().filter(({ f: x }) => !isPrivF(x.id)).map(({ f: x, d }) => ({ id: x.id, name: x.name, d, color: x.color, count: folderPhotos(x.id).length, on: f.show.includes(x.id) }))];
    panel.innerHTML = '<div class="grab"></div>' +
      `<h3 class="sh-title">Qué ver en el feed</h3>
       <div class="sh-btns two"><button class="btn" data-b="all">Seleccionar todo</button><button class="btn" data-b="none">Deseleccionar todo</button></div>
       <div class="checks">${rows.map(r => `<div class="crow" style="--ind:${r.d || 0}">
         <label class="chk"><input type="checkbox" data-r="${r.id}" ${r.on ? 'checked' : ''}>
         <span class="sw ${r.color ? '' : 'pending'}" ${r.color ? `style="--fc:${r.color}"` : ''}></span>
         <span class="fname">${esc(r.name)}</span><span class="muted">${r.count.toLocaleString('es-ES')}</span></label>
         <button class="solo" data-solo="${r.id}" aria-label="Ver solo esta">Solo</button></div>`).join('')}</div>`;
  };
  const apply = async () => { await saveFilters(); renderFeed(false); scrollTo(0, 0); draw(); };
  draw();
  panel.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.b === 'all') { S.filters.pending = true; S.filters.archive = true; S.filters.show = S.folders.map(f => f.id); await apply(); }
    else if (b.dataset.b === 'none') { S.filters.pending = false; S.filters.archive = false; S.filters.show = []; await apply(); }
    else if (b.dataset.solo) {
      const id = b.dataset.solo;
      S.filters.pending = id === '__pending';
      S.filters.archive = id === '__archive';
      S.filters.show = (id === '__pending' || id === '__archive') ? [] : [id];
      await apply();
    }
  };
  panel.onchange = async e => {
    const c = e.target.closest('input[data-r]'); if (!c) return;
    const id = c.dataset.r;
    if (id === '__pending') S.filters.pending = c.checked;
    else if (id === '__archive') S.filters.archive = c.checked;
    else S.filters.show = c.checked ? [...new Set([...S.filters.show, id])] : S.filters.show.filter(x => x !== id);
    await apply();
  };
}

/* =========================================================
   IMPORTAR FOTOS
   ========================================================= */
async function decode(blob) {
  if (window.createImageBitmap) {
    try { const b = await createImageBitmap(blob); return { src: b, w: b.width, h: b.height, close: () => b.close && b.close() }; }
    catch (e) { /* se intenta con <img> */ }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('decode')); i.src = url; });
    if (img.decode) { try { await img.decode(); } catch (e) {} }
    return { src: img, w: img.naturalWidth, h: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (e) { URL.revokeObjectURL(url); throw e; }
}
async function makeThumb(blob) {
  const d = await decode(blob);
  try {
    if (!d.w || !d.h) throw new Error('size');
    const sc = Math.min(1, THUMB_W / d.w);
    const cw = Math.max(1, Math.round(d.w * sc)), ch = Math.max(1, Math.round(d.h * sc));
    const c = document.createElement('canvas'); c.width = cw; c.height = ch;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, cw, ch);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(d.src, 0, 0, cw, ch);
    const thumb = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
    c.width = c.height = 0;
    if (!thumb) throw new Error('thumb');
    return { thumb, w: d.w, h: d.h };
  } finally { d.close(); }
}
const isQuota = e => e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message || ''));
/* Subcarpeta de origen: la carpeta que contiene el archivo (solo al importar una carpeta entera) */
function originOf(f) {
  const parts = String(f.webkitRelativePath || '').split('/').filter(Boolean);
  return parts.length >= 2 ? parts[parts.length - 2].slice(0, 60) : '';
}
const VIDEO_RE = /\.(mp4|mov|m4v|webm|3gp)$/i;
const isVideoFile = f => (f.type && f.type.startsWith('video/')) || VIDEO_RE.test(f.name);
const isImageFile = f => isVideoFile(f) || (f.type && f.type.startsWith('image/')) || /\.(jpe?g|png|gif|webp|heic|heif|avif|bmp)$/i.test(f.name);

/* Miniatura de un vídeo: un fotograma de cerca del principio */
async function videoThumb(blob) {
  const url = URL.createObjectURL(blob);
  const v = document.createElement('video');
  try {
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url;
    await new Promise((res, rej) => {
      v.onloadeddata = res; v.onerror = () => rej(new Error('video'));
      setTimeout(() => rej(new Error('timeout')), 20000);
    });
    const at = Math.min(1, (v.duration || 3) / 3);
    await new Promise(res => { v.onseeked = res; try { v.currentTime = at; } catch (e) { res(); } setTimeout(res, 4000); });
    const w = v.videoWidth, h = v.videoHeight;
    if (!w || !h) throw new Error('size');
    const sc = Math.min(1, THUMB_W / w);
    const c = document.createElement('canvas'); c.width = Math.round(w * sc); c.height = Math.round(h * sc);
    c.getContext('2d').drawImage(v, 0, 0, c.width, c.height);
    const thumb = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
    c.width = c.height = 0;
    if (!thumb) throw new Error('thumb');
    return { thumb, w, h };
  } catch (e) {
    // Si el navegador no puede leer el vídeo, se usa una miniatura lisa
    const c = document.createElement('canvas'); c.width = 320; c.height = 180;
    const x = c.getContext('2d'); x.fillStyle = '#26323a'; x.fillRect(0, 0, 320, 180);
    x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(140, 60); x.lineTo(140, 120); x.lineTo(190, 90); x.fill();
    const thumb = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
    return { thumb, w: 16, h: 9 };
  } finally { v.removeAttribute('src'); v.load && v.load(); URL.revokeObjectURL(url); }
}

function takeRestore(p) {
  const pr = S.pendingRestore || {};
  let k = p.key, e = pr[k];
  if (!e) {
    const cand = Object.keys(pr).filter(x => x.slice(0, x.lastIndexOf('|')) === p.name);
    if (cand.length === 1) { k = cand[0]; e = pr[k]; }
  }
  if (!e) return false;
  p.folderId = e.folder && S.folderById.has(e.folder) ? e.folder : null;
  p.doneAt = e.doneAt || null;
  p.arch = e.arch || null; p.mes = e.mes || null;
  if (e.note) p.note = e.note;
  delete pr[k];
  return true;
}

async function importFiles(fileList) {
  const files = [...fileList].sort((a, b) => (a.webkitRelativePath || a.name).localeCompare(b.webkitRelativePath || b.name, 'es'));
  if (cloudOn()) { try { await runSync(); } catch (e) {} }   // así se detectan las que ya subió otro dispositivo
  const seen = new Set();
  const todo = [], fixOrigin = []; let dup = 0, wasDeleted = 0, notImg = 0;
  for (const f of files) {
    if (!isImageFile(f)) { notImg++; continue; }
    const key = f.name + '|' + f.size;
    if (S.keys.has(key) || seen.has(key)) {
      dup++;
      // Repetida: si le falta la carpeta de origen, se le pone ahora
      const o = originOf(f);
      if (o) { const ex = S.photos.find(p => p.key === key && !p.origin); if (ex) { ex.origin = o; fixOrigin.push(ex); } }
      continue;
    }
    if (S.deletedKeys.has(key)) { wasDeleted++; continue; }
    seen.add(key); todo.push(f);
  }
  if (fixOrigin.length) { await putPhotos(fixOrigin); fixOrigin.forEach(p => { [MF, MD, MC, MM, MH].forEach(m => m && m.update(p.id)); }); }
  if (!todo.length) {
    if (fixOrigin.length) { await ask('Nada nuevo que importar', summaryText(0, dup, wasDeleted, notImg, 0) + `<br>${plural(fixOrigin.length, 'foto recibió', 'fotos recibieron')} el nombre de su carpeta de origen.`, [{ label: 'Vale', kind: 'primary' }]); return; }
    await ask('Nada nuevo que importar', summaryText(0, dup, wasDeleted, notImg, 0), [{ label: 'Vale', kind: 'primary' }]);
    return;
  }
  // ¿Cabe?
  try {
    const est = navigator.storage && navigator.storage.estimate ? await navigator.storage.estimate() : null;
    const need = todo.reduce((n, f) => n + f.size, 0) + todo.length * 60000;
    if (est && est.quota && need > est.quota - est.usage) {
      const go = await ask('Puede que no quepa',
        `Esta tanda necesita unos ${fmtBytes(need)} y la app tiene disponibles unos ${fmtBytes(est.quota - est.usage)}. Si se llena, la importación se para y lo ya importado se queda guardado.`,
        [{ label: 'Importar igualmente', kind: 'primary', v: true }, { label: 'Cancelar', v: false }]);
      if (!go) return;
    }
  } catch (e) {}
  // Pedir almacenamiento persistente
  try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}

  S.importing = true;
  let wake = null;
  try { if (navigator.wakeLock) wake = await navigator.wakeLock.request('screen'); } catch (e) {}
  const prog = $('#progress'); prog.hidden = false;
  let stop = false; $('#prog-cancel').onclick = () => { stop = true; $('#prog-cancel').textContent = 'Parando…'; };
  $('#prog-cancel').textContent = 'Parar';
  let ok = 0, err = 0, full = false, restored = 0;
  const setProg = i => {
    $('#prog-fill').style.width = (i / todo.length * 100).toFixed(1) + '%';
    $('#prog-text').textContent = `${i.toLocaleString('es-ES')} de ${todo.length.toLocaleString('es-ES')}`;
  };
  setProg(0);
  let base = Date.now();
  for (let i = 0; i < todo.length; i++) {
    if (stop) break;
    const f = todo[i];
    try {
      const video = isVideoFile(f);
      // Los vídeos se guardan sin copiarlos a memoria (pueden pesar cientos de MB)
      const blob = video ? f : new Blob([await f.arrayBuffer()], { type: f.type || 'image/jpeg' });
      const { thumb, w, h } = video ? await videoThumb(blob) : await makeThumb(blob);
      const p = { id: uid(), key: f.name + '|' + f.size, name: f.name, size: f.size, type: f.type || (video ? 'video/mp4' : 'image/jpeg'), w, h, folderId: null, doneAt: null, note: '', addedAt: base + i, u: Date.now(), b: false, origin: originOf(f) };
      if (video) p.kind = 'video';
      if (takeRestore(p)) restored++;
      const t = tx(['photos', 'thumbs', 'originals'], 'readwrite');
      t.objectStore('photos').put(p);
      t.objectStore('thumbs').put(thumb, p.id);
      t.objectStore('originals').put(blob, p.id);
      await txDone(t);
      S.photos.push(p); S.byId.set(p.id, p); S.keys.add(p.key); localIds.add(p.id);
      ok++;
    } catch (e) {
      if (isQuota(e)) { full = true; break; }
      err++; console.warn('No se pudo importar', f.name, e);
    }
    setProg(i + 1);
    if (i % 8 === 7) await sleep(0);
  }
  try { await metaSet('pendingRestore', S.pendingRestore); } catch (e) {}
  prog.hidden = true;
  try { if (wake) await wake.release(); } catch (e) {}
  S.importing = false;
  markAllDirty(); rerenderCurrent(false);
  let text = summaryText(ok, dup, wasDeleted, notImg, err);
  if (restored) text += `<br>${plural(restored, 'foto recuperó', 'fotos recuperaron')} su carpeta de la copia.`;
  if (stop) text += '<br>Has parado la importación: puedes seguir eligiendo las mismas fotos, las ya importadas se ignoran.';
  if (full) text = '<b>El almacenamiento se ha llenado.</b> Lo importado hasta ahora está guardado.<br>' + text;
  await ask(full ? 'Sin espacio' : 'Importación terminada', text, [{ label: 'Vale', kind: 'primary' }]);
  scheduleSync(800);
  if (S.reloadPending) location.reload();
}
function summaryText(ok, dup, del, notImg, err) {
  const parts = [`Importadas: <b>${ok.toLocaleString('es-ES')}</b>`];
  if (dup) parts.push(`Repetidas ignoradas: ${dup.toLocaleString('es-ES')}`);
  if (del) parts.push(`Ignoradas porque las borraste antes: ${del.toLocaleString('es-ES')}`);
  if (notImg) parts.push(`No eran fotos ni vídeos: ${notImg}`);
  if (err) parts.push(`No se pudieron leer: ${err}`);
  return parts.join('<br>');
}

/* =========================================================
   COPIA DE SEGURIDAD
   ========================================================= */
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function downloadBlob(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function exportBackup() {
  const photos = S.photos.filter(p => p.folderId || p.doneAt || p.note || p.arch || isMonth(p)).map(p => ({ name: p.name, size: p.size, folder: p.folderId || null, doneAt: p.doneAt || null, note: p.note || '', arch: p.arch || null, mes: p.mes || null }));
  for (const [k, e] of Object.entries(S.pendingRestore || {})) {
    const cut = k.lastIndexOf('|');
    photos.push({ name: k.slice(0, cut), size: +k.slice(cut + 1), folder: e.folder || null, doneAt: e.doneAt || null, note: e.note || '', arch: e.arch || null, mes: e.mes || null });
  }
  const data = {
    app: 'MyInterest', format: 1, version: VERSION, exportedAt: new Date().toISOString(),
    folders: S.folders.map(f => ({ id: f.id, name: f.name, color: f.color, note: f.note, next: f.next, state: f.state, createdAt: f.createdAt, parentId: parentOf(f.id), priv: !!f.priv })),
    photos, deleted: [...S.deletedKeys], deletedFrom: S.delO, settings: { activeLimit: S.activeLimit }
  };
  const name = `myinterest-copia-${todayStr()}.json`;
  const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
  let saved = false;
  try {
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file] });
      saved = true;
    }
  } catch (e) {
    if (e && e.name === 'AbortError') { toast('Copia cancelada'); return; }
  }
  if (!saved) { downloadBlob(blob, name); saved = true; }
  S.lastExport = Date.now(); await metaSet('lastExport', S.lastExport);
  updateReminder();
  if (S.view === 'settings') renderSettings();
  toast('Copia exportada');
}

async function importBackup(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch (e) { data = null; }
  if (!data || data.app !== 'MyInterest' || !Array.isArray(data.folders)) {
    await ask('Archivo no válido', 'Este archivo no es una copia de MyInterest.', [{ label: 'Vale', kind: 'primary' }]);
    return;
  }
  const go = await ask('Importar copia',
    `Copia del ${fmtDate(data.exportedAt)} con ${plural(data.folders.length, 'carpeta', 'carpetas')}. Se combina con lo que ya tienes: las carpetas con el mismo nombre se actualizan con los datos de la copia.`,
    [{ label: 'Importar copia', kind: 'primary', v: true }, { label: 'Cancelar', v: false }]);
  if (!go) return;

  if (data.settings && data.settings.activeLimit) { S.activeLimit = clamp(parseInt(data.settings.activeLimit, 10) || DEFAULT_LIMIT, 1, 20); await metaSet('activeLimit', S.activeLimit); }
  // Carpetas
  const idMap = new Map(); const touched = [];
  for (const bf of data.folders) {
    let f = S.folderById.get(bf.id) || (!bf.parentId ? S.folders.find(x => !x.parentId && x.name.toLowerCase() === String(bf.name || '').toLowerCase()) : null);
    if (!f) { f = { id: bf.id || uid(), createdAt: bf.createdAt || Date.now() }; S.folders.push(f); }
    Object.assign(f, {
      name: String(bf.name || 'Sin nombre').slice(0, 40),
      color: bf.color || COLORS[0].c, note: bf.note || '', next: bf.next || '',
      state: bf.state === 'active' ? 'active' : 'someday'
    });
    idMap.set(bf.id, f.id); touched.push(f);
  }
  for (const bf of data.folders) { const f = S.folderById.get(idMap.get(bf.id)) || S.folders.find(x => x.id === idMap.get(bf.id)); if (f) { f.parentId = (bf.parentId && idMap.get(bf.parentId)) || null; f.priv = !!bf.priv; } }
  indexFolders();
  let demoted = 0;
  const act = activeFolders();
  if (act.length > S.activeLimit) act.slice(S.activeLimit).forEach(f => { f.state = 'someday'; demoted++; });
  indexFolders();
  await putFolders(S.folders);

  // Fotos
  const byKey = new Map(), byName = new Map();
  for (const x of data.photos || []) {
    if (!x || !x.name) continue;
    const e = { folder: x.folder ? (idMap.get(x.folder) || null) : null, doneAt: x.doneAt || null, note: x.note || '', arch: x.arch || null, mes: x.mes || null };
    byKey.set(x.name + '|' + x.size, e);
    byName.set(x.name, byName.has(x.name) ? 'dup' : e);
  }
  const changed = [], matchedNames = new Set();
  for (const p of S.photos) {
    let e = byKey.get(p.key);
    if (!e) { const n = byName.get(p.name); if (n && n !== 'dup') e = n; }
    if (e) { p.folderId = e.folder; p.doneAt = e.doneAt; p.arch = e.arch || null; p.mes = e.mes || null; if (e.note) p.note = e.note; changed.push(p); matchedNames.add(p.name); }
  }
  await putPhotos(changed);
  const rest = { ...(S.pendingRestore || {}) };
  for (const [k, e] of byKey) {
    const name = k.slice(0, k.lastIndexOf('|'));
    if (!S.keys.has(k) && !matchedNames.has(name)) rest[k] = e;
  }
  S.pendingRestore = rest; await metaSet('pendingRestore', rest);

  // Borradas
  const del = (data.deleted || []).filter(k => typeof k === 'string');
  del.forEach(k => S.deletedKeys.add(k)); await saveDeleted();
  if (data.deletedFrom && noteDeleted(Object.entries(data.deletedFrom).map(([key, origin]) => ({ key, origin: String(origin) })))) touchDelO();
  const again = S.photos.filter(p => del.includes(p.key)).map(p => p.id);
  if (again.length) {
    const yes = await ask('Fotos que habías borrado',
      `Hay ${plural(again.length, 'foto', 'fotos')} en la app que estaban borradas en la copia. ¿Las borro otra vez?`,
      [{ label: 'Borrarlas', kind: 'danger', v: true }, { label: 'Dejarlas', v: false }]);
    if (yes) { await deletePhotos(again); again.forEach(id => S.byId.delete(id)); }
  }

  markAllDirty(); rerenderCurrent(false); refreshSuggestions();
  const pend = Object.keys(rest).length;
  await ask('Copia importada',
    `Carpetas: ${data.folders.length}<br>Fotos colocadas ya: ${changed.length.toLocaleString('es-ES')}` +
    (pend ? `<br>Pendientes de colocar: ${pend.toLocaleString('es-ES')}. Se colocarán solas cuando importes esas fotos.` : '') +
    (demoted ? `<br>${plural(demoted, 'carpeta pasó', 'carpetas pasaron')} a Algún día por el máximo de ${S.activeLimit} activas.` : ''),
    [{ label: 'Vale', kind: 'primary' }]);
}

/* Recordatorio de exportar */
function updateReminder() {
  const el = $('#reminder');
  const ref = S.lastExport || S.firstUse;
  const days = Math.floor((Date.now() - ref) / 864e5);
  const show = S.photos.length > 0 && days >= REMINDER_DAYS && Date.now() > S.snoozeUntil;
  el.hidden = !show;
  if (show) $('.rem-text', el).textContent = S.lastExport ? `Hace ${days} días que no exportas tu copia.` : 'Aún no has exportado ninguna copia.';
}

/* =========================================================
   VISOR A PANTALLA COMPLETA (zoom y deslizar)
   ========================================================= */
const V = { list: [], i: 0, ctx: 'feed', s: 1, tx: 0, ty: 0, url: null, token: 0 };
const vImg = () => $('#v-img');

function openViewer(ctx, id) {
  const m = masonryOf(ctx); if (!m) return;
  V.ctx = ctx; V.list = ctx === 'feed' ? m.items.flatMap(x => carMates(x)) : m.items.slice(); V.i = Math.max(0, V.list.indexOf(id));
  $('#viewer').hidden = false; $('#viewer').classList.remove('hide-ui');
  document.body.classList.add('locked');
  vLoad();
}
function closeViewer() {
  const vid = $('#v-vid'); vid.pause(); vid.removeAttribute('src'); vid.hidden = true;
  if (V.vurl) { URL.revokeObjectURL(V.vurl); V.vurl = null; }
  $('#viewer').hidden = true;
  if ($('#sheet').hidden) document.body.classList.remove('locked');
  V.token++;
  if (V.url) { URL.revokeObjectURL(V.url); V.url = null; }
  vImg().removeAttribute('src');
}
function vApply(anim = false) {
  const img = vImg();
  img.classList.toggle('anim', anim);
  img.style.transform = `translate(${V.tx}px, ${V.ty}px) scale(${V.s})`;
  $('#viewer').classList.toggle('zoomed', V.s > 1.01);           // con zoom se ocultan los iconos de abajo
}
function vReset(anim = false) { V.s = 1; V.tx = 0; V.ty = 0; vApply(anim); $('#viewer').style.background = '#000'; }
function vClamp() {
  const img = vImg(), st = $('#v-stage');
  const mx = Math.max(0, (img.offsetWidth * V.s - st.clientWidth) / 2);
  const my = Math.max(0, (img.offsetHeight * V.s - st.clientHeight) / 2);
  V.tx = clamp(V.tx, -mx, mx); V.ty = clamp(V.ty, -my, my);
}
async function vLoad() {
  const id = V.list[V.i]; if (!id) { closeViewer(); return; }
  const token = ++V.token;
  vReset();
  $('#v-count').textContent = `${(V.i + 1).toLocaleString('es-ES')} / ${V.list.length.toLocaleString('es-ES')}`;
  vShowNote();
  vShowOrigin(id);
  const img = vImg(), vid = $('#v-vid');
  const p = S.byId.get(id);
  V.isVideo = !!(p && p.kind === 'video');
  vid.pause(); vid.removeAttribute('src'); vid.removeAttribute('poster'); vid.hidden = true; img.hidden = false;
  const th = await getThumbAny(id);
  if (token !== V.token) return;
  if (V.url) { URL.revokeObjectURL(V.url); V.url = null; }
  if (th) { V.url = URL.createObjectURL(th); img.src = V.url; }
  if (V.isVideo) $('#v-loading').hidden = false;
  const o = await getOriginalAny(id);
  $('#v-loading').hidden = true;
  if (token !== V.token) return;
  if (!o) {
    if (V.isVideo) { $('#v-loading').hidden = false; $('#v-loading').textContent = p && p.nov ? 'Este vídeo solo está en el dispositivo donde lo importaste' : 'No se pudo cargar el vídeo'; }
    return;
  }
  $('#v-loading').textContent = 'Cargando vídeo…';
  if (V.isVideo) {
    const u = URL.createObjectURL(o);
    if (V.url) vid.poster = V.url;
    vid.src = u; vid.hidden = false; img.hidden = true;
    V.vurl && URL.revokeObjectURL(V.vurl); V.vurl = u;
    return;
  }
  const u = URL.createObjectURL(o);
  const pre = new Image();
  pre.onload = () => {
    if (token !== V.token) { URL.revokeObjectURL(u); return; }
    const old = V.url; V.url = u; img.src = u;
    if (old) setTimeout(() => URL.revokeObjectURL(old), 500);
  };
  pre.onerror = () => URL.revokeObjectURL(u);
  pre.src = u;
}
function vGo(d) {
  const n = V.i + d;
  if (n < 0 || n >= V.list.length) { vReset(true); return; }
  V.i = n; vLoad();
}
function viewerAfterChange(ids, deleted) {
  if ($('#viewer').hidden) return;
  const cur = V.list[V.i];
  let changed = false;
  for (const id of ids) {
    const p = S.byId.get(id);
    const ok = !deleted && p && VIEWS[V.ctx].pred(p);
    const at = V.list.indexOf(id);
    if (at >= 0 && !ok) { V.list.splice(at, 1); if (at < V.i) V.i--; changed = true; }
  }
  if (!changed) { if (cur && ids.includes(cur)) vShowOrigin(cur); return; }
  if (!V.list.length) { closeViewer(); return; }
  if (V.list[V.i] !== cur || !V.list.includes(cur)) { V.i = clamp(V.i, 0, V.list.length - 1); vLoad(); }
  else $('#v-count').textContent = `${V.i + 1} / ${V.list.length}`;
}
/* Carpeta de origen (tablero de Pinterest) y, si está guardada, dónde */
function vShowOrigin(id) {
  const p = S.byId.get(id), el = $('#v-origin');
  const parts = [];
  if (p && p.origin) parts.push(esc(p.origin));
  const ck = carKey(id);
  if (ck) { const cs = carPhotos(ck).filter(canShowInCar), n = cs.findIndex(x => x.id === id) + 1; if (cs.length > 1 && n) parts.unshift(`<button class="v-car" data-k="${ck}" aria-label="Ver el carrusel">${icon('carousel')}${n} de ${cs.length}</button>`); }
  const f = p && p.folderId && S.folderById.get(p.folderId);
  if (f) parts.push(`<span class="v-saved">${icon('pin')}${esc(pathName(f))}</span>`);
  el.innerHTML = parts.join(' · '); el.hidden = !parts.length;
}
function vShowNote() {
  const p = S.byId.get(V.list[V.i]); const el = $('#v-note');
  const txt = p && p.note ? p.note.trim() : '';
  el.hidden = !txt; el.textContent = txt;
}

/* Guardar en carpeta (como en Pinterest): lista + buscador */
const normTxt = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
function nextColor() {
  const used = new Set(S.folders.map(f => f.color));
  return (COLORS.find(c => !used.has(c.c)) || COLORS[S.folders.length % COLORS.length]).c;
}
/* Sugerencias tipo Pinterest: dónde guardaste antes las fotos del mismo tablero de origen.
   Pesan más los guardados recientes (la mitad cada 30 días). Si no hay datos, las carpetas usadas últimamente. */
function suggestFolders(p, n = 3) {
  const now = Date.now(), byOrigin = new Map(), recent = new Map();
  for (const q of S.photos) {
    if (!q.folderId || q.id === p.id || !S.folderById.has(q.folderId)) continue;
    const w = Math.pow(0.5, Math.max(0, now - (q.u || q.addedAt || 0)) / (30 * 86400000));
    if (p.origin && q.origin === p.origin) byOrigin.set(q.folderId, (byOrigin.get(q.folderId) || 0) + w);
    recent.set(q.folderId, Math.max(recent.get(q.folderId) || 0, q.u || 0));
  }
  const out = [];
  const add = id => { if (id !== p.folderId && !out.includes(id) && out.length < n) out.push(id); };
  [...byOrigin].sort((a, b) => b[1] - a[1]).forEach(([id]) => add(id));
  [...recent].sort((a, b) => b[1] - a[1]).forEach(([id]) => add(id));
  if (out.length < n) S.folders.filter(f => f.state === 'active' && isTop(f)).sort((a, b) => (b.u || 0) - (a.u || 0)).forEach(f => add(f.id));
  return out.map(id => S.folderById.get(id));
}
function openSaveSheet(id) {                              // id: una foto o una lista (carrusel)
  const p = S.byId.get([].concat(id)[0]); if (!p) return;
  const { panel, close } = openSheet(
    `<h3 class="sh-title">Guardar ${Array.isArray(id) && id.length > 1 ? `${id.length} fotos ` : ''}en</h3>
     <div class="search-box">${icon('search')}<input class="inp" id="sv-q" type="search" placeholder="Buscar carpeta" autocomplete="off" enterkeyhint="done"></div>
     <div class="folder-list" id="sv-list"></div>`);
  const q = $('#sv-q', panel), list = $('#sv-list', panel);
  const sug = suggestFolders(p);
  let open = null, lpT = null, lpFired = 0, lx = 0, ly = 0;
  list.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-f]'); if (!b || b.dataset.f.startsWith('__')) return;
    const top = topOfId(b.dataset.f);
    if (!top || S.desc.get(top).size < 2) return;
    lx = e.clientX; ly = e.clientY; clearTimeout(lpT);
    lpT = setTimeout(() => { lpT = null; lpFired = Date.now(); open = open === top ? null : top; draw(); }, LONG_PRESS_MS);
  });
  list.addEventListener('pointermove', e => { if (lpT && Math.hypot(e.clientX - lx, e.clientY - ly) > 10) { clearTimeout(lpT); lpT = null; } });
  ['pointerup', 'pointercancel'].forEach(n => list.addEventListener(n, () => { clearTimeout(lpT); lpT = null; }));
  list.addEventListener('contextmenu', e => e.preventDefault());
  const draw = () => {
    const raw = q.value.trim(), nq = normTxt(raw);
    // sin buscar: solo carpetas principales; mantener pulsada una abre todos sus subtableros (solo los de ella)
    const fs = treeList().filter(({ f, d }) => nq ? normTxt(pathName(f)).includes(nq) : (d === 0 || (open && S.desc.get(open).has(f.id))));
    let h = (p.folderId && (!nq || normTxt('por decidir inicio home').includes(nq)))
      ? `<button class="frow home" data-f="__home">${icon('grid')}<span class="fname">Por decidir (inicio)</span></button>` : '';
    h += fs.map(({ f, d }) => { const nk = S.desc.get(f.id).size - 1, isOpen = open === f.id; return `<button class="frow ${f.id === p.folderId ? 'cur' : ''} ${isOpen ? 'open' : ''}" data-f="${f.id}" style="--ind:${nq ? 0 : d}"><span class="sw" style="--fc:${f.color}"></span><span class="fname">${esc(nq && d ? pathName(f) : f.name)}</span>${f.state === 'active' && !d ? '<span class="chip">Activa</span>' : ''}${!nq && !d && nk ? `<span class="subn">${isOpen ? '▾' : '▸'} ${nk}</span>` : ''}</button>`; }).join('');
    if (!nq && S.folders.some(f => !isTop(f))) h = `<p class="muted small-text">Mantén pulsada una carpeta para ver sus subtableros.</p>` + h;
    if (!nq && sug.length) h = `<div class="field-label">Sugeridas</div><div class="sug">${sug.map(f => `<button class="sugb" data-f="${f.id}" style="--fc:${f.color}"><span class="sw"></span><span class="sugn">${esc(f.name)}</span>${isTop(f) ? '' : `<span class="sugp">${esc(ancestors(f.id).map(a => a.name).join(' › '))}</span>`}</button>`).join('')}</div><div class="field-label">Todas</div>` + h;
    if (raw && !S.folders.some(f => isTop(f) && normTxt(f.name) === nq)) h += `<button class="frow" data-f="__create">${icon('plus')}<span class="fname">Crear «${esc(raw)}»</span></button>`;
    if (raw && S.folders.some(f => depthOf(f.id) < MAX_DEPTH)) h += `<button class="frow" data-f="__createIn">${icon('folder')}<span class="fname">Crear «${esc(raw)}» como subtablero de…</span></button>`;
    if (!raw) h += `<button class="frow" data-f="__new">${icon('plus')}<span class="fname">Nueva carpeta</span></button>`;
    if (raw && !fs.length && !h) h = '<p class="muted">Sin resultados.</p>';
    list.innerHTML = h;
  };
  draw();
  q.addEventListener('input', draw);
  q.addEventListener('keyup', draw);          // algunos teclados de iOS no lanzan "input" al predecir
  q.addEventListener('focus', () => setTimeout(fitSheetToKeyboard, 350));
  panel.onclick = async e => {
    const b = e.target.closest('[data-f]'); if (!b) return;
    if (Date.now() - lpFired < 600) return;              // fue una pulsación larga: solo abre/cierra
    const f = b.dataset.f;
    if (f === '__home') { close(); await doUnfolder(id); }
    else if (f === '__create') {
      const name = q.value.trim().slice(0, 40); close();
      const nf = await createFolder(name, nextColor(), false);
      await doMove(id, nf.id);
    } else if (f === '__createIn') {
      const name = q.value.trim().slice(0, 40); close();
      const par = await pickParentDialog(name); if (!par) return;
      const nf = await createFolder(name, par.color, false, par.id);
      await doMove(id, nf.id);
    } else if (f === '__new') {
      close(); const nf = await newFolderDialog(); if (nf) await doMove(id, nf.id);
    } else { close(); if (f !== p.folderId) await doMove(id, f); }
  };
}

/* Elegir dentro de qué carpeta va un subtablero nuevo (solo donde cabe un nivel más) */
function pickParentDialog(name) {
  return new Promise(res => {
    let done = false;
    const opts = treeList().filter(({ f }) => depthOf(f.id) < MAX_DEPTH);
    const { panel, close } = openSheet(
      `<h3 class="sh-title">«${esc(name)}» dentro de</h3>
       <div class="search-box">${icon('search')}<input class="inp" id="pp-q" type="search" placeholder="Buscar carpeta" autocomplete="off" enterkeyhint="done"></div>
       <div class="folder-list" id="pp-list"></div>`, { onClose: () => { if (!done) { done = true; res(null); } } });
    const q = $('#pp-q', panel), list = $('#pp-list', panel);
    const draw = () => {
      const nq = normTxt(q.value);
      const fs = opts.filter(({ f }) => !nq || normTxt(pathName(f)).includes(nq));
      list.innerHTML = fs.map(({ f, d }) => `<button class="frow" data-p="${f.id}" style="--ind:${nq ? 0 : d}"><span class="sw" style="--fc:${f.color}"></span><span class="fname">${esc(nq && d ? pathName(f) : f.name)}</span></button>`).join('') || '<p class="muted">Sin resultados.</p>';
    };
    draw();
    q.addEventListener('input', draw); q.addEventListener('keyup', draw);
    q.addEventListener('focus', () => setTimeout(fitSheetToKeyboard, 350));
    panel.onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; done = true; close(); res(S.folderById.get(b.dataset.p)); };
  });
}

/* Nota de una foto concreta */
function openNoteSheet(id) {
  const p = S.byId.get(id); if (!p) return;
  const { panel } = openSheet(`<h3 class="sh-title">Nota de esta foto</h3>
    <textarea class="inp note" id="pn-text" placeholder="Qué te gusta, qué quieres copiar, materiales…">${esc(p.note || '')}</textarea>
    <p class="muted small-text">Se guarda sola mientras escribes.</p>`);
  const ta = $('#pn-text', panel);
  autoGrow(ta);
  setTimeout(() => ta.focus(), 300);
  ta.addEventListener('input', () => {
    autoGrow(ta);
    const val = ta.value;
    debounceSave('pnote', async () => {
      p.note = val; await putPhotos([p]);
      afterChange([id]); vShowNote();
    });
  });
}

/* Guardar la imagen en el iPhone (Fotos o Archivos) */
async function shareOriginal(id) {
  const p = S.byId.get(id); if (!p) return;
  const o = await getOriginalAny(id); if (!o) { toast('No se pudo descargar'); return; }
  try {
    const file = new File([o], p.name, { type: o.type || p.type || 'image/jpeg' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  downloadBlob(o, p.name);
}

function setupViewerGestures() {
  const st = $('#v-stage');
  const g = { mode: 'none', lastTap: 0 };
  const dist = (a, b) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  const mid = (a, b) => ({ x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 });
  const center = () => { const r = st.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  st.addEventListener('touchstart', e => {
    if (V.isVideo) {
      const t = e.touches[0]; g.mode = 'vswipe'; g.x0 = t.clientX; g.y0 = t.clientY; g.dx = 0; g.dy = 0;
      return;                                   // sin preventDefault: los controles del vídeo funcionan
    }
    e.preventDefault();
    if (e.touches.length === 2) {
      const [a, b] = e.touches;
      g.mode = 'pinch'; g.d0 = dist(a, b) || 1; g.s0 = V.s; g.tx0 = V.tx; g.ty0 = V.ty;
      const m = mid(a, b), c = center(); g.p0 = { x: m.x - c.x, y: m.y - c.y };
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      g.mode = V.s > 1.01 ? 'pan' : 'swipe';
      g.x0 = t.clientX; g.y0 = t.clientY; g.tx0 = V.tx; g.ty0 = V.ty; g.dx = 0; g.dy = 0; g.moved = false;
      clearTimeout(g.lpT);
      g.lpT = setTimeout(() => {
        if (g.moved || (g.mode !== 'swipe' && g.mode !== 'pan')) return;
        const id = V.list[V.i]; if (!id) return;
        g.mode = 'radial'; clearTimeout(g.tapT); g.lastTap = 0;
        if (V.s <= 1.01) vReset(true);
        openRadial(id, g.x0, g.y0, { held: true });
      }, LONG_PRESS_MS);
    }
    if (e.touches.length !== 1) clearTimeout(g.lpT);
  }, { passive: false });

  st.addEventListener('touchmove', e => {
    if (g.mode === 'radial') { e.preventDefault(); return; }
    if (g.mode === 'vswipe') { const t = e.touches[0]; g.dx = t.clientX - g.x0; g.dy = t.clientY - g.y0; return; }
    e.preventDefault();
    if (g.mode === 'pinch' && e.touches.length === 2) {
      const [a, b] = e.touches;
      const s = clamp(g.s0 * dist(a, b) / g.d0, 1, 6);
      const m = mid(a, b), c = center(); const p = { x: m.x - c.x, y: m.y - c.y };
      V.tx = p.x - (g.p0.x - g.tx0) * (s / g.s0);
      V.ty = p.y - (g.p0.y - g.ty0) * (s / g.s0);
      V.s = s; vClamp(); vApply();
    } else if (e.touches.length === 1) {
      const t = e.touches[0];
      const dx = t.clientX - g.x0, dy = t.clientY - g.y0;
      if (Math.abs(dx) > 10 || Math.abs(dy) > 10) { g.moved = true; clearTimeout(g.lpT); }
      if (g.mode === 'pan') { V.tx = g.tx0 + dx; V.ty = g.ty0 + dy; vClamp(); vApply(); }
      else if (g.mode === 'swipe') {
        g.dx = dx; g.dy = dy;
        if (Math.abs(dx) >= Math.abs(dy)) { V.tx = dx; V.ty = 0; }
        else if (dy > 0) { V.tx = 0; V.ty = dy; $('#viewer').style.background = `rgba(0,0,0,${clamp(1 - dy / 500, .3, 1)})`; }
        vApply();
      }
    }
  }, { passive: false });

  st.addEventListener('touchend', e => {
    clearTimeout(g.lpT);
    if (g.mode === 'radial') { e.preventDefault(); if (!e.touches.length) g.mode = 'none'; return; }
    if (g.mode === 'vswipe') {
      g.mode = 'none';
      if (Math.abs(g.dx) > 80 && Math.abs(g.dx) > 2 * Math.abs(g.dy)) vGo(g.dx < 0 ? 1 : -1);
      else if (g.dy > 140 && g.dy > 2 * Math.abs(g.dx)) closeViewer();
      return;
    }
    e.preventDefault();
    if (e.touches.length === 1 && g.mode === 'pinch') {
      const t = e.touches[0];
      g.mode = V.s > 1.01 ? 'pan' : 'none';
      g.x0 = t.clientX; g.y0 = t.clientY; g.tx0 = V.tx; g.ty0 = V.ty; g.moved = true;
      return;
    }
    if (e.touches.length) return;
    if (g.mode === 'pan' && !g.moved) g.mode = 'swipe';      // toque sin arrastrar con la foto ampliada: cuenta como toque (doble toque = alejar)
    if (g.mode === 'pinch' || g.mode === 'pan') {
      if (V.s < 1.05) vReset(true); else { vClamp(); vApply(true); }
    } else if (g.mode === 'swipe') {
      if (!g.moved) {
        const now = Date.now();
        if (now - g.lastTap < 300) {
          g.lastTap = 0; clearTimeout(g.tapT);
          if (V.s > 1.01) vReset(true);
          else {
            const t = e.changedTouches[0], c = center();
            V.s = 2.5; V.tx = -(t.clientX - c.x) * 1.5; V.ty = -(t.clientY - c.y) * 1.5; vClamp(); vApply(true);
          }
        } else {
          g.lastTap = now;
          g.tapT = setTimeout(() => $('#viewer').classList.toggle('hide-ui'), 300);
        }
      } else if (g.dx < -60 && Math.abs(g.dx) > Math.abs(g.dy)) vGo(1);
      else if (g.dx > 60 && Math.abs(g.dx) > Math.abs(g.dy)) vGo(-1);
      else if (g.dy > 120 && Math.abs(g.dy) > Math.abs(g.dx)) closeViewer();
      else vReset(true);
    }
    g.mode = 'none';
  }, { passive: false });

  // Ratón / trackpad del iPad
  st.addEventListener('wheel', e => {
    e.preventDefault();
    if (e.ctrlKey) { V.s = clamp(V.s * (1 - e.deltaY / 200), 1, 6); if (V.s <= 1.01) vReset(); else { vClamp(); vApply(); } }
    else if (V.s > 1.01) { V.tx -= e.deltaX; V.ty -= e.deltaY; vClamp(); vApply(); }
  }, { passive: false });
  document.addEventListener('keydown', e => {
    if ($('#viewer').hidden || !$('#sheet').hidden) return;
    if (e.key === 'ArrowRight') vGo(1);
    else if (e.key === 'ArrowLeft') vGo(-1);
    else if (e.key === 'Escape') closeViewer();
  });
}

/* =========================================================
   TUTORIAL (recorrido resaltado)
   ========================================================= */
const TOUR = [
  { sel: '#counter', t: 'Este número es lo que te queda por decidir. Baja cada vez que mueves, borras o terminas una foto.' },
  { sel: '#btn-import', t: 'Importa fotos desde Archivos. Puedes elegir muchas a la vez; las repetidas se ignoran solas.' },
  { sel: '#btn-filter', t: 'Elige qué se ve en el feed: solo Por decidir, alguna carpeta o todo. Las fotos con carpeta llevan un borde de su color.' },
  { sel: '#feed', t: 'Toca una foto para verla en grande. Mantenla pulsada medio segundo para borrarla, moverla a una carpeta o marcarla como Hecho.' },
  { sel: '#feed .tile .cb:not(:empty)', t: 'Este icono indica un carrusel de Pinterest y cuántas fotos tiene. Tócalo para verlas todas; si la mantienes pulsada, decides sobre todas a la vez.' },
  { sel: '[data-tab="folders"]', t: () => `Tus carpetas, con su nota y lo próximo que vas a hacer. Máximo ${S.activeLimit} activas (lo cambias en Ajustes); el resto, Algún día.` },
  { sel: '[data-tab="month"]', t: 'Fotos para tener presentes durante un mes. Se envían con la estrella al mantener pulsada una foto; al cumplirse el mes vuelven solas a Por decidir.' },
  { sel: '[data-tab="done"]', t: 'Todo lo que has completado, con su fecha.' },
  { sel: '[data-tab="settings"]', t: 'Exportar e importar tu copia, el espacio que ocupa la app y este tutorial.' }
];
async function startTour(force = false) {
  if (!force && await metaGet('tourDone', false)) return;
  if (S.view !== 'feed') showTab('feed');
  scrollTo(0, 0);
  await sleep(250);
  const steps = TOUR.filter(s => { const el = $(s.sel); if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4; });
  if (!steps.length) return;
  const tour = $('#tour'), hole = $('.tour-hole', tour), box = $('.tour-box', tour);
  $('#tour-never').checked = false;
  tour.hidden = false; document.body.classList.add('locked');
  let i = 0;
  const show = () => {
    const s = steps[i], r = $(s.sel).getBoundingClientRect();
    const top = Math.max(r.top - 6, 6), bottom = Math.min(r.bottom + 6, innerHeight - 6);
    Object.assign(hole.style, { left: Math.max(r.left - 6, 4) + 'px', top: top + 'px', width: Math.min(r.width + 12, innerWidth - 8) + 'px', height: Math.max(0, bottom - top) + 'px' });
    $('#tour-step').textContent = `${i + 1} de ${steps.length}`;
    $('#tour-text').textContent = typeof s.t === 'function' ? s.t() : s.t;
    $('#tour-next').textContent = i === steps.length - 1 ? 'Entendido' : 'Siguiente';
    if (bottom < innerHeight * 0.55) { box.style.top = (bottom + 14) + 'px'; box.style.bottom = 'auto'; }
    else if (top > innerHeight * 0.45) { box.style.top = 'auto'; box.style.bottom = (innerHeight - top + 14) + 'px'; }
    else { box.style.top = 'auto'; box.style.bottom = 'calc(env(safe-area-inset-bottom) + 90px)'; }
  };
  const end = async finished => {
    tour.hidden = true; document.body.classList.remove('locked');
    if (finished || $('#tour-never').checked) await metaSet('tourDone', true);
  };
  $('#tour-next').onclick = () => { i++; if (i >= steps.length) end(true); else show(); };
  $('#tour-x').onclick = () => end(false);
  show();
}

/* =========================================================
   CONEXIÓN DE BOTONES
   ========================================================= */
function bindUI() {
  $$('#tabs button').forEach(b => b.addEventListener('click', () => {
    const t = b.dataset.tab;
    if (t === S.view) { scrollTo({ top: 0, behavior: 'smooth' }); return; }
    showTab(t);
  }));

  $('#btn-import').onclick = openImportChoice;
  $('#file-folder').onchange = async e => {
    const files = e.target.files; if (!files || !files.length) return;
    const copy = [...files]; e.target.value = '';
    await importFiles(copy);
  };
  $('#file-photos').onchange = async e => {
    const files = e.target.files; if (!files || !files.length) return;
    const copy = [...files]; e.target.value = '';
    await importFiles(copy);
  };
  $('#btn-filter').onclick = openFilters;
  $('#btn-shuffle').onclick = () => reshuffle();
  $('#feed-empty').onclick = async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    if (b.dataset.act === 'import') openImportChoice();
    if (b.dataset.act === 'archive-today') { await dayNext('archive'); return; }
    if (b.dataset.act === 'exit-archive') { await exitArchive(); return; }
    if (b.dataset.act === 'more-today') { await dayNext('more'); return; }
    if (b.dataset.act === 'next-batch') { await reshuffle(false); return; }   // sale también del modo archivo
    if (b.dataset.act === 'reset-filters') { S.filters = { pending: true, show: [] }; await saveFilters(); renderFeed(); }
  };
  $('#rem-export').onclick = exportBackup;
  $('#rem-close').onclick = async () => { S.snoozeUntil = Date.now() + 3 * 864e5; await metaSet('snoozeUntil', S.snoozeUntil); updateReminder(); };

  // Carpetas
  $('#btn-new-folder').onclick = async () => { const f = await newFolderDialog(); if (f) renderFolders(); };
  $('#folders-list').onclick = e => { const c = e.target.closest('[data-f]'); if (c) openFolder(c.dataset.f); };
  $('#fd-back').onclick = () => { const pid = parentOf(S.curFolder); if (pid) openFolder(pid); else showTab('folders'); };
  setupSwipeBack($('#scr-folder'), () => $('#fd-back').click());
  const setCarMode = on => { S.carMode = on; $('#car-exit').hidden = !on; $('#btn-shuffle').hidden = $('#btn-filter').hidden = on; $('#btn-import').hidden = on; S.dirty.feed = true; };
  $('#set-car-see').onclick = () => { setCarMode(true); S.scroll.feed = 0; showTab('feed'); };
  $('#car-exit').onclick = () => { setCarMode(false); renderFeed(); scrollTo(0, 0); };
  $('#arch-exit').onclick = exitArchive;
  $('#car-back').onclick = closeCar;
  setupSwipeBack($('#scr-car'), closeCar);
  $('#car-actions').onclick = async e => {
    const b = e.target.closest('[data-car]'); if (!b) return;
    const ids = carUndecided().map(p => p.id); if (ids.length) await runAction(ids, b.dataset.car);
  };
  $('#v-origin').onclick = e => { const b = e.target.closest('[data-k]'); if (b) { closeViewer(); openCar(b.dataset.k); } };
  $('#fd-priv').onchange = async e => {
    const f = S.folderById.get(S.curFolder); if (!f) return;
    f.priv = e.target.checked; await putFolders([f]); indexFolders();
    markAllDirty(); renderFolder(true); updateCounter();
    toast(f.priv ? 'Sus fotos solo se verán aquí dentro' : 'Sus fotos vuelven a verse en las carpetas de arriba');
  };
  $('#fd-crumbs').onclick = e => { const b = e.target.closest('[data-go]'); if (b) openFolder(b.dataset.go); };
  $('#fd-subs').onclick = async e => {
    const b = e.target.closest('[data-sub]'); if (!b) return;
    const f = S.folderById.get(S.curFolder); if (!f) return;
    if (b.dataset.sub === '__new') { const nf = await newFolderDialog(f.id); if (nf) renderSubs(f); }
    else if (b.dataset.sub === '__move') moveFolderDialog(f);
    else openFolder(b.dataset.sub);
  };
  $('#fd-color').onclick = () => { const f = S.folderById.get(S.curFolder); if (f) colorDialog(f); };
  $('#fd-delete').onclick = () => { const f = S.folderById.get(S.curFolder); if (f) deleteFolder(f); };
  $('#fd-name').addEventListener('input', () => debounceSave('name', async () => {
    const f = S.folderById.get(S.curFolder); const v = $('#fd-name').value.trim();
    if (f && v) { f.name = v.slice(0, 40); await putFolders([f]); refreshSuggestions(); }
  }));
  $('#fd-name').addEventListener('blur', () => { const f = S.folderById.get(S.curFolder); if (f && !$('#fd-name').value.trim()) $('#fd-name').value = f.name; });
  $('#fd-next').addEventListener('input', () => debounceSave('next', async () => {
    const f = S.folderById.get(S.curFolder); if (f) { f.next = $('#fd-next').value.trim(); await putFolders([f]); }
  }));
  $('#fd-note').addEventListener('input', () => {
    autoGrow($('#fd-note'));
    const fid = S.curFolder, val = $('#fd-note').value;
    debounceSave('note', async () => { const f = S.folderById.get(fid); if (f) { f.note = val; await putFolders([f]); } });
  });
  $('#fd-state').onclick = async e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    const f = S.folderById.get(S.curFolder); if (!f) return;
    if (b.dataset.s === 'active') await setActive(f);
    else if (f.state !== 'someday') { f.state = 'someday'; await putFolders([f]); }
    $$('#fd-state button').forEach(x => x.classList.toggle('on', x.dataset.s === f.state));
  };

  // Nube
  $('#cloud-connect').onclick = connectCloud;
  $('#cloud-key').addEventListener('keydown', e => { if (e.key === 'Enter') connectCloud(); });
  $('#cache-input').addEventListener('change', () => setCacheLimit(parseFloat(String($('#cache-input').value).replace(',', '.'))));
  $('#video-mode').onclick = async e => {
    const b = e.target.closest('[data-v]'); if (!b) return;
    C.videoMode = b.dataset.v; await metaSet('videoMode', C.videoMode); renderCacheUI(); uploadLoop();
  };
  $('#video-mb').addEventListener('change', async () => {
    C.videoMB = clamp(parseInt($('#video-mb').value, 10) || 30, 1, 5000); await metaSet('videoMB', C.videoMB); renderCacheUI(); uploadLoop();
  });
  $('#cloud-lighten').onchange = async e => { C.lighten = e.target.checked; await metaSet('cloudLighten', C.lighten); updateCloudUI(); };
  $('#cloud-sync').onclick = () => { C.full = false; C.failed.clear(); runSync({ manual: true }); };
  $('#cloud-disconnect').onclick = async () => {
    const ok = await ask('Desconectar la nube', 'Las fotos se quedan en este dispositivo y en la nube. Solo deja de sincronizar.', [{ label: 'Desconectar', kind: 'primary', v: true }, { label: 'Cancelar', v: false }]);
    if (!ok) return;
    C.key = ''; try { localStorage.removeItem('mi_sync_key'); } catch (e) {}
    updateCloudUI();
  };
  addEventListener('online', () => scheduleSync(1000));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') scheduleSync(500); });
  setInterval(() => { if (document.visibilityState === 'visible') scheduleSync(0); }, 3 * 60 * 1000);

  // Ajustes
  $('#set-export').onclick = exportBackup;
  $('#set-import-backup').onclick = () => $('#file-backup').click();
  $('#file-backup').onchange = async e => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) await importBackup(f); };
  $('#set-tour').onclick = () => startTour(true);
  $('#set-forget').onclick = async () => {
    const ok = await ask('Olvidar fotos borradas', 'Si vuelves a importarlas, entrarán de nuevo como Por decidir.', [{ label: 'Olvidar', kind: 'primary', v: true }, { label: 'Cancelar', v: false }]);
    if (!ok) return;
    S.deletedKeys.clear(); await saveDeleted();
    S.forgetAt = Date.now(); await metaSet('forgetAt', S.forgetAt); scheduleSync();
    renderSettings();
  };

  // Visor
  $('#v-close').onclick = closeViewer;
  $('#v-act').onclick = () => { const id = V.list[V.i]; if (!id) return; const r = $('#v-act').getBoundingClientRect(); openRadial(id, r.left + r.width / 2, r.top + r.height / 2, { held: false }); };
  $('#v-save').onclick = () => { const id = V.list[V.i]; if (id) openSaveSheet(id); };
  $('#v-noteb').onclick = () => { const id = V.list[V.i]; if (id) openNoteSheet(id); };
  $('#v-note').onclick = () => { const id = V.list[V.i]; if (id) openNoteSheet(id); };
  $('#v-share').onclick = () => { const id = V.list[V.i]; if (id) shareOriginal(id); };

  // Ajustes: tamaño de las fotos
  const sizeStep = async d => {
    const w = document.documentElement.clientWidth;
    const next = S.size + d;
    if (layoutFor(w) === layoutFor(w, next)) return;   // ya en el límite
    S.size = next; markAllDirty(); renderSizeLimit();
    await metaSet('size', S.size);
  };
  $('#size-plus').onclick = () => sizeStep(1);
  $('#size-minus').onclick = () => sizeStep(-1);
  // Ajustes: fotos por día
  const setDay = async n => {
    n = clamp(isNaN(n) ? S.dayLimit : n, 0, 9999);
    S.dayLimit = n; await metaSet('dayLimit', n);
    if (S.day) S.day.doneShown = false;
    markAllDirty(); renderSizeLimit(); updateCounter();
  };
  $('#day-minus').onclick = () => setDay(S.dayLimit <= 10 ? 0 : S.dayLimit - 10);
  $('#day-plus').onclick = () => setDay(S.dayLimit + 10);
  $('#day-input').addEventListener('change', () => setDay(parseInt($('#day-input').value || '0', 10)));
  $('#set-hidden').onclick = openHiddenOrigins;
  // Ajustes: mostrar la carpeta de origen
  $('#set-origin').onchange = async e => { S.showOrigin = e.target.checked; document.body.classList.toggle('no-origin', !S.showOrigin); await metaSet('showOrigin', S.showOrigin); };
  // Ajustes: carpetas activas permitidas
  $('#lim-minus').onclick = () => changeLimit(S.activeLimit - 1);
  $('#lim-plus').onclick = () => changeLimit(S.activeLimit + 1);
  $('#lim-input').addEventListener('change', () => changeLimit(parseInt($('#lim-input').value, 10)));
  setupViewerGestures();

  // iOS: que no amplíe toda la página con dos dedos
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('contextmenu', e => { if (e.target.closest('.tile, #viewer')) e.preventDefault(); });

  let rT;
  addEventListener('resize', () => {
    clearTimeout(rT);
    rT = setTimeout(() => { const m = masonryOf(S.view); if (m && m.layout !== m.layoutNow()) rerenderCurrent(true); }, 200);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    updateReminder();
    if (S.day && S.day.date !== todayStr2()) { markAllDirty(); if (S.view === 'feed') renderFeed(); else updateCounter(); }
    setTimeout(enterDayCheck, 600);
  });
}

/* =========================================================
   NUBE — Cloudflare R2 a través del Worker
   Cómo funciona:
   1. Cada cambio guarda la hora (u). Cada pocos segundos se envían al Worker
      los cambios nuevos y se recibe el estado completo de la nube.
   2. Gana siempre el cambio más reciente. Los borrados se guardan como
      "marcas" con su hora, para que el resto de dispositivos también borren.
   3. Las fotos se suben de una en una (miniatura + original). Las que faltan
      en un dispositivo se descargan cuando hacen falta.
   4. El Worker se niega a pasar de 9 GB: nunca se sale del plan gratis.
   ========================================================= */
const WORKER_URL = (() => { try { return localStorage.getItem('mi_worker_url') || 'https://myinterest.carlita.workers.dev'; } catch (e) { return 'https://myinterest.carlita.workers.dev'; } })();
const C = { failed: new Set(), cache: {}, cacheGB: 1, videoMode: 'all', videoMB: 30, cursor: '', legacyDone: false, blobGone: new Set(), blobMine: new Set(), sentUploaded: null, lighten: true, saved: 0, key: '', lastPush: 0, lastSync: 0, busy: false, again: false, timer: null, uploading: false,
  uploaded: new Set(), full: false, monthLimit: false, usage: null, status: '', upLeft: 0, error: '' };
const cloudOn = () => !!C.key;
function loadCloud() { try { C.key = localStorage.getItem('mi_sync_key') || ''; } catch (e) { C.key = ''; } }
async function api(path, opt = {}) {
  return fetch(WORKER_URL + path, { ...opt, headers: { ...(opt.headers || {}), Authorization: 'Bearer ' + C.key } });
}
function scheduleSync(ms = 4000) {
  if (!cloudOn()) return;
  clearTimeout(C.timer); C.timer = setTimeout(() => runSync(), ms);
}

const encP = p => ({ i: p.id, k: p.key, t: p.type || '', v: p.kind === 'video' ? 'v' : 'i', w: p.w, h: p.h,
  f: p.folderId || null, d: p.doneAt || null, n: p.note || '', a: p.addedAt || 0, u: p.u || 0, b: p.b ? 1 : 0, o: p.origin || '', x: p.nov ? 1 : 0, r: p.arch || null, m: p.mes || null });
function decP(r) {
  const cut = r.k.lastIndexOf('|');
  const p = { id: r.i, key: r.k, name: r.k.slice(0, cut), size: +r.k.slice(cut + 1), type: r.t || '', w: r.w, h: r.h,
    folderId: r.f || null, doneAt: r.d || null, note: r.n || '', addedAt: r.a || Date.now(), u: r.u || 0, b: !!r.b, origin: r.o || '', nov: !!r.x, arch: r.r || null, mes: r.m || null };
  if (r.v === 'v') p.kind = 'video';
  return p;
}
const encF = f => ({ id: f.id, name: f.name, color: f.color, note: f.note || '', next: f.next || '', state: f.state, createdAt: f.createdAt || 0, u: f.u || 0, parentId: f.parentId || null, priv: !!f.priv });

/* Sincronizar (v2): 1) enviar cambios  2) recibir cambios  3) de vez en cuando, subir una foto fija */
const PUSH_CHUNK = 700;      // fotos por envío
const COMPACT_AT = 25;       // con tantos envíos acumulados, se sube una foto fija
async function readJSON(r) { return JSON.parse(await r.text()); }
async function runSync(opts = {}) {
  if (!cloudOn()) return;
  if (!navigator.onLine) { setCloudStatus('Sin conexión'); return; }
  if (C.busy) { C.again = true; return; }
  C.busy = true; setCloudStatus('Sincronizando…');
  try {
    const started = Date.now();
    // 1) Enviar lo que ha cambiado aquí
    const since = C.lastPush;
    const photos = S.photos.filter(p => (p.u || 0) > since).map(encP);
    const folders = S.folders.filter(f => (f.u || 0) > since).map(encF);
    const tombP = Object.fromEntries(Object.entries(S.tombP).filter(([, t]) => t > since));
    const tombF = Object.fromEntries(Object.entries(S.tombF).filter(([, t]) => t > since));
    const settingsChanged = S.settingsU > since, forgetChanged = S.forgetAt > since;
    const anything = photos.length || folders.length || Object.keys(tombP).length || Object.keys(tombF).length || settingsChanged || forgetChanged || S.delOu > since || C.uploaded.size;
    if (anything) {
      const chunks = [];
      for (let i = 0; i < Math.max(1, photos.length); i += PUSH_CHUNK) chunks.push(photos.slice(i, i + PUSH_CHUNK));
      for (let c = 0; c < chunks.length; c++) {
        const first = c === 0;
        const body = { v: 2, photos: chunks[c] };
        if (first) Object.assign(body, {
          folders, tombP, tombF,
          deleted: [...S.deletedKeys], forgetAt: S.forgetAt,
          settings: { activeLimit: S.activeLimit, u: S.settingsU },
          uploaded: [...C.uploaded],
          ...(S.delOu > since ? { delO: S.delO } : {})
        });
        const r = await api('/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (r.status === 401) { cloudFail('La contraseña de la nube no es correcta.'); return; }
        if (r.status === 429) { C.monthLimit = true; setCloudStatus('Límite del mes alcanzado'); return; }
        if (!r.ok) throw new Error('push ' + r.status);
        const res = await readJSON(r); if (res.usage) C.usage = res.usage;
        if (first) { C.sentUploaded = new Set(C.uploaded); }
      }
      // Las subidas ya comunicadas dejan de enviarse
      for (const id of C.sentUploaded || []) C.uploaded.delete(id);
      C.sentUploaded = null;
      metaSet('cloudUploaded', [...C.uploaded]).catch(() => {});
      C.lastPush = started - 2000; await metaSet('cloudLastPush', C.lastPush);
    }

    // 2) Recibir los cambios de los demás dispositivos
    let meta = null;
    for (let guard = 0; guard < 200; guard++) {
      const r = await api('/pull?after=' + encodeURIComponent(C.cursor || ''));
      if (r.status === 401) { cloudFail('La contraseña de la nube no es correcta.'); return; }
      if (!r.ok) throw new Error('pull ' + r.status);
      const res = await readJSON(r); meta = res.meta;
      if (meta.usage) C.usage = meta.usage;
      // Si este dispositivo se quedó atrás de la foto fija, primero la foto fija
      if (meta.snap && (C.cursor || '') < meta.snap) { await loadSnapshot(); continue; }
      if (!C.cursor && !meta.snap && !C.legacyDone) { await loadLegacy(); }
      for (const d of res.deltas) await applyRemote(d);
      if (meta.last && meta.last !== C.cursor) { C.cursor = meta.last; await metaSet('cloudCursor', C.cursor); }
      if (!meta.more) break;
    }

    // 3) Foto fija para que no se acumulen envíos
    if (meta && (meta.total >= COMPACT_AT || (!meta.snap && meta.total > 0)) && C.cursor) await uploadSnapshot();

    // 4) Borrar de la nube los archivos de fotos borradas hace más de 30 s (da tiempo a deshacer)
    await flushBlobDeletes();

    C.lastSync = Date.now(); C.error = '';
    await metaSet('cloudLastSync', C.lastSync);
    setCloudStatus('');
    uploadLoop();
  } catch (e) {
    console.warn('sync', e);
    setCloudStatus(navigator.onLine ? 'No se pudo conectar con la nube' : 'Sin conexión');
  } finally {
    C.busy = false;
    if (C.again) { C.again = false; scheduleSync(1500); }
    updateCloudUI();
  }
}
function buildSnapshot() {
  return { v: 2, photos: S.photos.map(encP), folders: S.folders.map(encF), tombP: S.tombP, tombF: S.tombF,
    deleted: [...S.deletedKeys], delO: S.delO, forgetAt: S.forgetAt, settings: { activeLimit: S.activeLimit, u: S.settingsU } };
}
async function uploadSnapshot() {
  try {
    const r = await api('/snap?cursor=' + encodeURIComponent(C.cursor), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildSnapshot()) });
    if (!r.ok && r.status !== 409) console.warn('snap', r.status);
  } catch (e) { console.warn('snap', e); }
}
async function loadSnapshot() {
  const r = await api('/snap'); if (!r.ok) return;
  const cur = r.headers.get('X-Cursor') || '';
  await applyRemote(await readJSON(r));
  if (cur) { C.cursor = cur; await metaSet('cloudCursor', C.cursor); }
}
async function loadLegacy() {
  C.legacyDone = true; await metaSet('cloudLegacyDone', true);
  try { const r = await api('/legacy'); if (r.ok) await applyRemote(await readJSON(r)); } catch (e) {}
}
async function flushBlobDeletes() {
  const now = Date.now();
  for (const [id, ts] of Object.entries(S.tombP)) {
    if (now - ts < 30000 || C.blobGone.has(id) || S.byId.has(id)) continue;
    if (!C.blobMine.has(id)) continue;              // solo borra quien borró
    try { const r = await api('/b/' + id, { method: 'DELETE' }); if (r.ok) { const jj = await readJSON(r); C.usage = { bytes: jj.bytes, limit: jj.limit }; C.blobGone.add(id); C.blobMine.delete(id); } } catch (e) { break; }
  }
  metaSet('cloudBlobGone', [...C.blobGone].slice(-5000)).catch(() => {});
  metaSet('cloudBlobMine', [...C.blobMine]).catch(() => {});
}
function cloudFail(msg) { C.error = msg; setCloudStatus(msg); updateCloudUI(); }

/* Unir el estado de la nube con el de este dispositivo */
async function applyRemote(st) {
  if (!st) return;
  let changed = false;
  for (const [id, ts] of Object.entries(st.tombP || {})) if (ts > (S.tombP[id] || 0)) S.tombP[id] = ts;
  for (const [id, ts] of Object.entries(st.tombF || {})) if (ts > (S.tombF[id] || 0)) S.tombF[id] = ts;

  // Carpetas
  const putF = [];
  for (const r of Object.values(st.folders || {})) {
    if ((S.tombF[r.id] || 0) >= (r.u || 0)) continue;
    const l = S.folderById.get(r.id);
    if (!l) { const f = { ...r }; S.folders.push(f); putF.push(f); }
    else if ((r.u || 0) > (l.u || 0)) { Object.assign(l, r); putF.push(l); }
  }
  const goneF = S.folders.filter(f => (S.tombF[f.id] || 0) >= (f.u || 0)).map(f => f.id);
  if (goneF.length) {
    for (const id of goneF) await delFolderDB(id, false);
    S.folders = S.folders.filter(f => !goneF.includes(f.id));
    S.filters.show = S.filters.show.filter(x => !goneF.includes(x)); saveFilters();
  }
  if (putF.length) await putFolders(putF, false);
  if (putF.length || goneF.length) { indexFolders(); changed = true; }

  // Fotos
  const putP = [], adopt = [];
  for (const r of Object.values(st.photos || {})) {
    if ((S.tombP[r.i] || 0) >= (r.u || 0)) continue;
    const l = S.byId.get(r.i);
    if (!l) {
      const p = decP(r);
      // ¿La misma foto importada aquí con otro identificador y aún sin subir? Se adopta la de la nube.
      const twin = S.keys.has(p.key) ? S.photos.find(x => x.key === p.key && x.id !== p.id && !x.b) : null;
      if (twin) adopt.push([twin, p]);
      S.photos.push(p); S.byId.set(p.id, p); S.keys.add(p.key); putP.push(p);
    } else {
      let ch = false;
      if ((r.u || 0) > (l.u || 0)) { const d = decP(r); Object.assign(l, { folderId: d.folderId, doneAt: d.doneAt, note: d.note, w: d.w, h: d.h, u: d.u, origin: d.origin || l.origin || '', nov: d.nov, arch: d.arch, mes: d.mes }); ch = true; }
      // Mismo cambio, pero recibido cuando este dispositivo aún tenía la 2.x (que no conocía "este mes")
      else if (r.m && !l.mes && (r.u || 0) === (l.u || 0)) { l.mes = r.m; ch = true; }
      if (r.b && !l.b) { l.b = true; ch = true; }
      if (ch) putP.push(l);
    }
  }
  for (const [twin, p] of adopt) {
    const [th, o] = await Promise.all([getThumb(twin.id), getOriginal(twin.id)]);
    const t = tx(['photos', 'thumbs', 'originals'], 'readwrite');
    if (th) t.objectStore('thumbs').put(th, p.id);
    if (o) t.objectStore('originals').put(o, p.id);
    ['photos', 'thumbs', 'originals'].forEach(s => t.objectStore(s).delete(twin.id));
    await txDone(t);
    S.photos = S.photos.filter(x => x.id !== twin.id); S.byId.delete(twin.id);
  }
  const goneP = S.photos.filter(p => (S.tombP[p.id] || 0) >= (p.u || 0)).map(p => p.id);
  if (st.delO) noteDeleted(Object.entries(st.delO).map(([key, origin]) => ({ key, origin })));
  if (goneP.length) {
    noteDeleted(goneP.map(id => S.byId.get(id)));
    const t = tx(['photos', 'thumbs', 'originals'], 'readwrite');
    goneP.forEach(id => ['photos', 'thumbs', 'originals'].forEach(s => t.objectStore(s).delete(id)));
    await txDone(t);
    const set = new Set(goneP);
    S.photos.forEach(p => { if (set.has(p.id)) S.keys.delete(p.key); });
    S.photos = S.photos.filter(p => !set.has(p.id)); goneP.forEach(id => S.byId.delete(id));
  }
  if (putP.length) await putPhotos(putP, false);
  if (putP.length || goneP.length || adopt.length) { sortPhotos(); changed = true; }

  // Archivos que otro dispositivo ya ha subido
  const upList = (st.uploaded || []).filter(id => { const l = S.byId.get(id); return l && !l.b; });
  if (upList.length) { const lp = upList.map(id => { const l = S.byId.get(id); l.b = true; return l; }); await putPhotos(lp, false); changed = true; }

  // Borradas recordadas y ajustes
  if ((st.forgetAt || 0) > S.forgetAt) { S.deletedKeys = new Set(st.deleted || []); S.forgetAt = st.forgetAt; metaSet('forgetAt', S.forgetAt); }
  else (st.deleted || []).forEach(k => S.deletedKeys.add(k));
  saveDeleted();
  if (st.settings && (st.settings.u || 0) > S.settingsU) {
    S.settingsU = st.settings.u; S.activeLimit = clamp(parseInt(st.settings.activeLimit, 10) || DEFAULT_LIMIT, 1, 20);
    metaSet('settingsU', S.settingsU); metaSet('activeLimit', S.activeLimit);
  }
  saveTombs();
  if (changed) { markAllDirty(); if ($('#viewer').hidden && $('#sheet').hidden) rerenderCurrent(true); updateCounter(); }
}

/* Subir las fotos que aún no están en la nube, de una en una */
async function uploadLoop() {
  if (C.uploading || !cloudOn() || C.full || C.monthLimit) return;
  C.uploading = true;
  try {
    const skip = new Set();
    for (;;) {
      // Pendientes: sin subir, o vídeos que se subieron sin original y ahora sí se permiten
      const q = S.photos.filter(p => !skip.has(p.id) && (
        (!p.b && !C.uploaded.has(p.id)) || (p.nov && p.kind === 'video' && videoAllowed(p))));
      // Primero todas las fotos; después los vídeos, de más ligero a más pesado
      q.sort((x, y) => ((x.kind === 'video') - (y.kind === 'video')) || (x.kind === 'video' ? (x.size || 0) - (y.size || 0) : 0));
      C.upLeft = q.length; updateCloudUI();
      if (!q.length) break;
      for (const p of q) {
        if (!navigator.onLine || !cloudOn()) return;
        if (!S.byId.has(p.id)) continue;
        const onlyOrig = p.b && p.nov;                    // la miniatura ya está; falta el vídeo
        if (p.b && !onlyOrig) continue;
        const [th, o0] = await Promise.all([getThumb(p.id), getOriginal(p.id)]);
        if (!th || !o0) { skip.add(p.id); continue; }
        // Vídeo que no se debe subir: solo miniatura, y se marca "sin original en la nube"
        // Cloudflare no acepta envíos de más de 100 MB en el plan gratis: esos vídeos van solo con miniatura
        const tooBig = o0.size > 95 * 1024 * 1024;
        const sendOrig = !tooBig && (p.kind !== 'video' || videoAllowed(p));
        if (!sendOrig && onlyOrig) { skip.add(p.id); continue; }
        const o = sendOrig ? (C.lighten ? await lighten(o0, p) : o0) : null;
        if (o && o !== o0) C.saved += o0.size - o.size;
        const parts = onlyOrig ? [['o', o]] : sendOrig ? [['t', th], ['o', o]] : [['t', th]];
        try {
        for (const [k, blob] of parts) {
          const r = await api(`/b/${k}/${p.id}`, { method: 'PUT', headers: { 'Content-Type': blob.type || (k === 't' ? 'image/jpeg' : 'application/octet-stream') }, body: blob });
          if (r.status === 507) {
            C.full = true; try { C.usage = await r.json(); } catch (e) {}
            toast('La nube ha llegado a 9 GB: no se suben más fotos'); return;
          }
          if (r.status === 429) { C.monthLimit = true; return; }
          if (r.status === 401) { cloudFail('La contraseña de la nube no es correcta.'); return; }
          if (!r.ok) throw new Error('subida ' + r.status);
          try { const j = await r.json(); if (j.bytes != null) C.usage = { bytes: j.bytes, limit: j.limit }; } catch (e) {}
        }
        } catch (e) {
          // Sin red: se para y se reintenta más tarde. Otro fallo: se salta ESA foto y se sigue con las demás
          if (!navigator.onLine || (e && e.name === 'TypeError')) throw e;
          console.warn('No se pudo subir', p.name, e);
          C.failed.add(p.id); skip.add(p.id); updateCloudUI();
          continue;
        }
        C.failed.delete(p.id);
        const wasNov = !!p.nov;
        p.b = true; C.uploaded.add(p.id);
        metaSet('cloudSaved', C.saved).catch(() => {});
        if (!sendOrig) { p.nov = true; await putPhotos([p]); }          // se sincroniza la marca
        else if (wasNov) { p.nov = false; await putPhotos([p]); }
        else await putPhotos([p], false);
        C.upLeft--; updateCloudUI();
        if (C.uploaded.size % 20 === 0) { metaSet('cloudUploaded', [...C.uploaded]).catch(() => {}); scheduleSync(300); }
      }
    }
  } catch (e) { console.warn('subida', e); setCloudStatus('Subida interrumpida; se reintentará'); }
  finally {
    C.uploading = false;
    metaSet('cloudUploaded', [...C.uploaded]).catch(() => {});
    if (C.uploaded.size) scheduleSync(800);
    updateCloudUI();
  }
}

/* ¿Se sube este vídeo a la nube? Según el ajuste: todos, solo los ligeros o ninguno */
function videoAllowed(p) {
  if (C.videoMode === 'none') return false;
  if (C.videoMode === 'small') return (p.size || 0) <= C.videoMB * 1024 * 1024;
  return true;
}

/* Aligerar una foto antes de subirla: lado largo como máximo 2560 px, JPEG al 85 %.
   La copia de este dispositivo no se toca; solo se aligera la que va a la nube. */
const LIGHT_MAX = 2560, LIGHT_Q = 0.85, LIGHT_MIN_BYTES = 1.2 * 1024 * 1024;
async function lighten(blob, p) {
  if (p.kind === 'video' || /gif/i.test(blob.type || p.type || '') || /\.gif$/i.test(p.name || '')) return blob;
  if (blob.size < LIGHT_MIN_BYTES && Math.max(p.w || 0, p.h || 0) <= LIGHT_MAX) return blob;
  let d;
  try {
    d = await decode(blob);
    const sc = Math.min(1, LIGHT_MAX / Math.max(d.w, d.h));
    const c = document.createElement('canvas');
    c.width = Math.round(d.w * sc); c.height = Math.round(d.h * sc);
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, c.width, c.height);
    x.imageSmoothingQuality = 'high';
    x.drawImage(d.src, 0, 0, c.width, c.height);
    const out = await new Promise(r => c.toBlob(r, 'image/jpeg', LIGHT_Q));
    c.width = c.height = 0;
    return out && out.size < blob.size * 0.9 ? out : blob;   // si apenas ahorra, se sube la original
  } catch (e) { return blob; }
  finally { if (d) d.close(); }
}

/* Descargas desde la nube: miniaturas (hasta 4 a la vez) y originales */
const fetchQ = []; let fetchN = 0; const fetching = new Map();
async function cloudGet(kind, id) {
  if (!cloudOn()) return null;
  try { const r = await api(`/b/${kind}/${id}`); if (!r.ok) return null; return await r.blob(); } catch (e) { return null; }
}
function cloudThumb(id) {
  if (fetching.has(id)) return fetching.get(id);
  const pr = new Promise(res => { fetchQ.push({ id, res }); pumpFetch(); });
  fetching.set(id, pr); pr.finally(() => fetching.delete(id));
  return pr;
}
function pumpFetch() {
  while (fetchN < 4 && fetchQ.length) {
    const { id, res } = fetchQ.shift(); fetchN++;
    cloudGet('t', id).then(async b => { if (b) { try { await idbPut('thumbs', b, id); } catch (e) {} } res(b); })
      .catch(() => res(null)).finally(() => { fetchN--; pumpFetch(); });
  }
}
async function getThumbAny(id) { const b = await getThumb(id); if (b) return b; const p = S.byId.get(id); return p && p.b ? cloudThumb(id) : null; }
async function getOriginalAny(id) {
  const b = await getOriginal(id);
  if (b) { if (C.cache[id]) { C.cache[id].at = Date.now(); saveCache(); } return b; }
  const p = S.byId.get(id); if (!p || !p.b || p.nov) return null;
  const o = await cloudGet('o', id);
  if (o) {
    if (C.cacheGB > 0) {
      try { await idbPut('originals', o, id); C.cache[id] = { s: o.size, at: Date.now() }; localIds.add(id); saveCache(); await trimCache(C.cacheGB); } catch (e) {}
    }
  }
  return o;
}
/* Fotos abiertas guardadas: solo las que se DESCARGARON de la nube (nunca las importadas aquí) */
let cacheT = null;
function saveCache() { clearTimeout(cacheT); cacheT = setTimeout(() => metaSet('cloudCache', C.cache).catch(() => {}), 800); }
const cacheBytes = () => Object.values(C.cache).reduce((n, e) => n + (e.s || 0), 0);
function cachePlan(gb) {   // qué habría que borrar para quedar por debajo de gb
  const limit = gb * 1024 ** 3; let total = cacheBytes(); const out = [];
  for (const [id, e] of Object.entries(C.cache).sort((a, b) => a[1].at - b[1].at)) {
    if (total <= limit) break;
    out.push(id); total -= e.s || 0;
  }
  return out;
}
async function trimCache(gb, ids = cachePlan(gb)) {
  if (!ids.length) return 0;
  const t = tx('originals', 'readwrite'); ids.forEach(id => t.objectStore('originals').delete(id)); await txDone(t);
  ids.forEach(id => { delete C.cache[id]; localIds.delete(id); }); saveCache();
  return ids.length;
}
async function setCacheLimit(gb) {
  gb = Math.max(0, Math.round((isNaN(gb) ? C.cacheGB : gb) * 10) / 10);
  const ids = cachePlan(gb);
  if (ids.length) {
    const bytes = ids.reduce((n, id) => n + (C.cache[id].s || 0), 0);
    const ok = await ask('Se borrarán fotos de este dispositivo',
      `Con ${gb ? gb.toString().replace('.', ',') + ' GB' : 'el límite a 0'} hay que quitar de este dispositivo ${plural(ids.length, 'foto abierta', 'fotos abiertas')} (${fmtBytes(bytes)}), empezando por las que hace más tiempo que no abres.<br>Siguen en la nube y se vuelven a descargar si las abres.`,
      [{ label: 'Borrar y aplicar', kind: 'primary', v: true }, { label: 'Cancelar', v: false }]);
    if (!ok) { renderCacheUI(); return; }
    await trimCache(gb, ids);
  }
  C.cacheGB = gb; await metaSet('cacheGB', gb);
  renderCacheUI();
  toast(gb ? `Máximo ${gb.toString().replace('.', ',')} GB de fotos abiertas` : 'No se guardan fotos abiertas');
}
function renderCacheUI() {
  const i = $('#cache-input'); if (i) i.value = String(C.cacheGB).replace('.', ',');
  const l = $('#cache-label'); if (l) l.textContent = `Ahora: ${fmtBytes(cacheBytes())} en ${plural(Object.keys(C.cache).length, 'foto', 'fotos')}`;
  $$('#video-mode button').forEach(b => b.classList.toggle('on', b.dataset.v === C.videoMode));
  const vm = $('#video-mb'); if (vm) { vm.value = C.videoMB; vm.closest('.vid-mb').hidden = C.videoMode !== 'small'; }
}

/* Conectar con una contraseña */
async function connectCloud() {
  const key = $('#cloud-key').value.trim();
  if (!key) { $('#cloud-key').focus(); return; }
  $('#cloud-connect').disabled = true; $('#cloud-msg').textContent = 'Comprobando…';
  try {
    const r = await fetch(WORKER_URL + '/usage', { headers: { Authorization: 'Bearer ' + key } });
    if (r.status === 401) { $('#cloud-msg').textContent = 'Contraseña incorrecta.'; return; }
    if (!r.ok) { $('#cloud-msg').textContent = `La nube respondió con un error (${r.status}). ¿Está desplegado el Worker?`; return; }
    C.usage = await r.json();
    C.key = key; C.error = ''; C.full = false; C.monthLimit = false;
    try { if (navigator.storage && navigator.storage.persist) await navigator.storage.persist(); } catch (e) {}
    try { localStorage.setItem('mi_sync_key', key); } catch (e) {}
    $('#cloud-key').value = ''; $('#cloud-msg').textContent = '';
    updateCloudUI();
    toast('Nube conectada');
    runSync({ manual: true });
  } catch (e) {
    $('#cloud-msg').textContent = 'No se pudo llegar a la nube. Revisa la conexión o que el Worker esté desplegado.';
  } finally { $('#cloud-connect').disabled = false; }
}

function setCloudStatus(s) { C.status = s; updateCloudUI(); }
function cloudShort() {
  if (!cloudOn()) return '';
  if (C.error) return 'nube: error';
  if (C.full) return 'nube llena';
  if (C.upLeft > 0) return `subiendo ${C.upLeft.toLocaleString('es-ES')}`;
  if (C.busy) return 'sincronizando';
  return C.lastSync ? 'sincronizado' : '';
}
function updateCloudUI() {
  const fv = $('#feed-ver'); if (fv) { const s = cloudShort(); fv.textContent = VERSION + (s ? ' · ' + s : ''); }
  const on = cloudOn();
  const offEl = $('#cloud-off'), onEl = $('#cloud-on'); if (!offEl) return;
  offEl.hidden = on; onEl.hidden = !on;
  const lt = $('#cloud-lighten'); if (lt) lt.checked = C.lighten;
  renderCacheUI();
  if (!on) return;
  const u = C.usage;
  const ago = C.lastSync ? fmtAgo(C.lastSync) : 'nunca';
  $('#cloud-stats').innerHTML =
    `<span>Estado</span><b>${esc(C.status || (C.error ? C.error : 'Conectada'))}</b>` +
    `<span>Última sincronización</span><b>${ago}</b>` +
    `<span>Espacio usado</span><b>${u ? `${fmtBytes(u.bytes)} de ${fmtBytes(u.limit)}` : '—'}</b>` +
    `<span>Aligerar al subir</span><b>${C.lighten ? 'Sí' : 'No'}</b>` +
    (C.saved ? `<span>Ahorrado al aligerar</span><b>${fmtBytes(C.saved)}</b>` : '') +
    (C.failed.size ? `<span>Con error al subir</span><b>${C.failed.size.toLocaleString('es-ES')}</b>` : '') +
    `<span>Por subir</span><b>${(C.upLeft || S.photos.filter(p => !p.b).length).toLocaleString('es-ES')}</b>` +
    (C.full ? `<span>Aviso</span><b>Nube llena (tope de 9 GB)</b>` : '') +
    (C.monthLimit ? `<span>Aviso</span><b>Límite de escrituras del mes</b>` : '');
}
function fmtAgo(ts) {
  const s = Math.round((Date.now() - ts) / 1000);
  if (s < 60) return 'hace un momento';
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return fmtDate(ts);
}

/* Selector de tableros (carpetas de origen) que no se muestran en el feed */
function openHiddenOrigins() {
  const counts = new Map();
  S.photos.forEach(p => { if (p.origin) counts.set(p.origin, (counts.get(p.origin) || 0) + (isPending(p) ? 1 : 0)); });
  const all = [...counts.keys()].sort((a, b) => a.localeCompare(b, 'es'));
  if (!all.length) { ask('Sin tableros', 'Ninguna foto tiene carpeta de origen todavía. Se rellena al importar con Carpeta entera.', [{ label: 'Vale', kind: 'primary' }]); return; }
  const { panel, close } = openSheet(`<h3 class="sh-title">No mostrar fotos de</h3>
    <div class="search-box">${icon('search')}<input class="inp" id="ho-q" type="search" placeholder="Buscar tablero" autocomplete="off"></div>
    <div class="sh-btns two"><button class="btn" data-b="all">Ocultar todos</button><button class="btn" data-b="none">Mostrar todos</button></div>
    <div class="checks" id="ho-list"></div>`);
  const q = $('#ho-q', panel), list = $('#ho-list', panel);
  const draw = () => {
    const nq = normTxt(q.value);
    list.innerHTML = all.filter(o => !nq || normTxt(o).includes(nq)).map(o => `<div class="crow"><label class="chk">
      <input type="checkbox" data-o="${esc(o)}" ${S.hiddenOrigins.has(o) ? 'checked' : ''}>
      <span class="fname">${esc(o)}</span><span class="muted">${counts.get(o).toLocaleString('es-ES')}</span></label></div>`).join('') || '<p class="muted">Sin resultados.</p>';
  };
  const save = async () => { await metaSet('hiddenOrigins', [...S.hiddenOrigins]); markAllDirty(); renderSizeLimit(); updateCounter(); };
  draw();
  q.addEventListener('input', draw);
  panel.onchange = async e => {
    const c = e.target.closest('input[data-o]'); if (!c) return;
    if (c.checked) S.hiddenOrigins.add(c.dataset.o); else S.hiddenOrigins.delete(c.dataset.o);
    await save();
  };
  panel.onclick = async e => {
    const b = e.target.closest('[data-b]'); if (!b) return;
    const shown = all.filter(o => !normTxt(q.value) || normTxt(o).includes(normTxt(q.value)));
    shown.forEach(o => b.dataset.b === 'all' ? S.hiddenOrigins.add(o) : S.hiddenOrigins.delete(o));
    await save(); draw();
  };
}

/* Elegir qué importar: archivos sueltos o una carpeta con subcarpetas */
function openImportChoice() {
  const { panel, close } = openSheet(`<h3 class="sh-title">Importar</h3>
    <div class="act-grid labeled" style="--n:2">
      <button class="act-btn" data-imp="files">${icon('file')}<span>Archivos</span></button>
      <button class="act-btn" data-imp="folder">${icon('folder')}<span>Carpeta entera</span></button>
    </div>
    <p class="muted small-text">Carpeta entera importa todas las fotos y vídeos de la carpeta y de sus subcarpetas.</p>`);
  panel.onclick = e => {
    const b = e.target.closest('[data-imp]'); if (!b) return;
    close();
    $(b.dataset.imp === 'folder' ? '#file-folder' : '#file-photos').click();
  };
}

/* =========================================================
   SERVICE WORKER (sin conexión + actualización automática)
   ========================================================= */
function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg => {
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
  }).catch(e => console.warn('SW', e));
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had || reloading) return;
    if (S.importing) { S.reloadPending = true; return; }
    reloading = true; location.reload();
  });
}

/* =========================================================
   ARRANQUE
   ========================================================= */
async function init() {
  const t0 = Date.now();
  $$('[data-i]').forEach(el => { el.outerHTML = icon(el.dataset.i); });
  $('#splash-ver').textContent = VERSION;
  $('#set-version').textContent = VERSION;
  $('#feed-ver').textContent = VERSION;
  try { db = await openDB(); }
  catch (e) {
    $('#splash-msg').textContent = 'No se pudo abrir la base de datos. Cierra la app del todo y vuelve a abrirla.';
    console.error(e); return;
  }
  const [photos, folders] = await Promise.all([getAll('photos'), getAll('folders')]);
  S.photos = photos; sortPhotos();
  try { (await reqP(tx('originals').objectStore('originals').getAllKeys())).forEach(k => localIds.add(k)); } catch (e) {}
  photos.forEach(p => { S.byId.set(p.id, p); S.keys.add(p.key); });
  S.folders = folders; indexFolders();
  S.filters = await metaGet('filters', { pending: true, show: [] });
  S.filters.show = (S.filters.show || []).filter(id => S.folderById.has(id));
  S.deletedKeys = new Set(await metaGet('deletedKeys', []));
  S.pendingRestore = await metaGet('pendingRestore', {}) || {};
  S.lastExport = await metaGet('lastExport', 0);
  S.snoozeUntil = await metaGet('snoozeUntil', 0);
  S.size = await metaGet('size', 0);
  S.showOrigin = await metaGet('showOrigin', true);
  S.dayLimit = await metaGet('dayLimit', 50);
  S.hiddenOrigins = new Set(await metaGet('hiddenOrigins', []));
  S.day = await metaGet('dayBatch', null);
  S.lastDay = await metaGet('lastDay', null);
  document.body.classList.toggle('no-origin', !S.showOrigin);
  S.activeLimit = await metaGet('activeLimit', DEFAULT_LIMIT);
  S.tombP = await metaGet('tombP', {}) || {};
  S.tombF = await metaGet('tombF', {}) || {};
  S.delO = await metaGet('delO', {}) || {}; S.delOu = await metaGet('delOu', 0);
  S.forgetAt = await metaGet('forgetAt', 0);
  S.settingsU = await metaGet('settingsU', 0);
  C.lastPush = await metaGet('cloudLastPush', 0);
  C.cursor = await metaGet('cloudCursor', '');
  C.legacyDone = await metaGet('cloudLegacyDone', false);
  C.blobGone = new Set(await metaGet('cloudBlobGone', []));
  C.blobMine = new Set(await metaGet('cloudBlobMine', []));
  // Paso a la sincronización v2: se reenvía todo una vez
  // 3 = se vuelve a leer la nube una vez, por si llegaron fotos de "Este mes" con la versión anterior
  const sv = await metaGet('syncV', 1);
  if (sv < 3) { if (sv < 2) { C.lastPush = 0; await metaSet('cloudLastPush', 0); } C.cursor = ''; await metaSet('cloudCursor', ''); await metaSet('syncV', 3); }
  C.lastSync = await metaGet('cloudLastSync', 0);
  C.uploaded = new Set(await metaGet('cloudUploaded', []));
  loadCloud();
  C.lighten = await metaGet('cloudLighten', true);
  C.cache = await metaGet('cloudCache', {}) || {};
  C.cacheGB = await metaGet('cacheGB', 1);
  C.videoMode = await metaGet('videoMode', 'all');
  C.videoMB = await metaGet('videoMB', 30);
  if (C.key) { try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} }
  C.saved = await metaGet('cloudSaved', 0);
  // Fotos y carpetas de versiones anteriores: sin hora de cambio
  const oldP = S.photos.filter(p => !p.u), oldF = S.folders.filter(f => !f.u);
  oldP.forEach(p => { p.u = p.addedAt || 1; if (p.b === undefined) p.b = false; });
  oldF.forEach(f => { f.u = f.createdAt || 1; });
  if (oldP.length) await putPhotos(oldP, false);
  if (oldF.length) await putFolders(oldF, false);
  S.firstUse = await metaGet('firstUse', 0);
  if (!S.firstUse) { S.firstUse = Date.now(); await metaSet('firstUse', S.firstUse); }

  MF = new Masonry($('#feed'), 'feed');
  MD = new Masonry($('#folder-grid'), 'folder');
  MC = new Masonry($('#car-grid'), 'car', { caption: stateText });
  MM = new Masonry($('#month-grid'), 'month', { caption: p => p.mes ? 'hasta el ' + fmtDay(monthEnd(p.mes)) : '' });
  MH = new Masonry($('#done-grid'), 'done', { caption: p => fmtDate(p.doneAt) + (p.folderId && S.folderById.get(p.folderId) ? ' · ' + S.folderById.get(p.folderId).name : '') });

  bindUI();
  refreshSuggestions();
  showTab('feed');
  const wait = 600 - (Date.now() - t0);
  if (wait > 0) await sleep(wait);
  $('#splash').classList.add('out');
  setTimeout(() => { $('#splash').hidden = true; }, 400);
  registerSW();
  updateCloudUI();
  scheduleSync(1200);
  setTimeout(async () => { await startTour(false); setTimeout(enterDayCheck, 700); }, 450);
}

init();
