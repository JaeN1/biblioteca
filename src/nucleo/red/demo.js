// Modo demo: imita la red de Firebase dentro del navegador (IndexedDB + BroadcastChannel).
// Cada pestaña es un usuario distinto. Para entrar como admin: cualquier usuario y contraseña «demo».
// Sirve para probar todo sin conexión y para los tests automáticos.

const DB_NAME = 'biblioteca-demo';
const STORE = 'kv';
const parts = (p) => p.split('/').filter(Boolean);

function clean(v) {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'object') return v;
  const out = {};
  for (const [k, val] of Object.entries(v)) {
    const c = clean(val);
    if (c !== null) out[k] = c;
  }
  return Object.keys(out).length ? out : null;
}
function getAt(tree, path) {
  let n = tree;
  for (const k of parts(path)) {
    if (n === null || typeof n !== 'object') return null;
    n = n[k];
  }
  return n === undefined ? null : n;
}
function setAt(tree, path, value) {
  const ks = parts(path);
  if (!ks.length) return clean(value) ?? {};
  const root = tree ?? {};
  let n = root;
  for (const k of ks.slice(0, -1)) {
    if (n[k] === null || typeof n[k] !== 'object') n[k] = {};
    n = n[k];
  }
  n[ks.at(-1)] = value;
  return clean(root) ?? {};
}
const copy = (v) => (v === null || v === undefined ? null : JSON.parse(JSON.stringify(v)));

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function createDemoNet() {
  const db = await openDb();
  const chan = new BroadcastChannel(DB_NAME);
  let uid = sessionStorage.getItem('demo-uid');
  if (!uid) { uid = 'demo-' + Math.random().toString(36).slice(2, 10); sessionStorage.setItem('demo-uid', uid); }

  let tree = {};
  const subs = new Set();
  const notify = () => {
    for (const s of subs) {
      const json = JSON.stringify(getAt(tree, s.path));
      if (json !== s.last) { s.last = json; s.cb(JSON.parse(json)); }
    }
  };
  const refresh = () => new Promise((resolve) => {
    const req = db.transaction(STORE, 'readonly').objectStore(STORE).get('tree');
    req.onsuccess = () => { tree = req.result || {}; notify(); resolve(); };
    req.onerror = () => resolve();
  });
  chan.onmessage = refresh;

  const write = (mutate) => new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    const store = tx.objectStore(STORE);
    let result;
    const req = store.get('tree');
    req.onsuccess = () => {
      result = mutate(req.result || {});
      if (result !== undefined) store.put(result.tree, 'tree');
    };
    tx.oncomplete = () => {
      if (result !== undefined) { tree = result.tree; notify(); chan.postMessage('change'); }
      resolve(result);
    };
    tx.onerror = () => reject(tx.error);
  });

  await refresh();
  const memberName = getAt(tree, `members/${uid}`);

  // Firebase rechaza cualquier valor `undefined` dentro de lo que se escribe: el modo demo también,
  // para que los fallos salgan en las pruebas y no solo en la web
  const comprobar = (v, ruta) => {
    if (v === undefined) throw new Error(`[demo] valor undefined en ${ruta} (Firebase lo rechazaría)`);
    if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) comprobar(x, `${ruta}/${k}`);
    return v;
  };

  const api = {
    mode: 'demo',
    uid,
    member: !!memberName,
    memberName: typeof memberName === 'string' ? memberName : '',
    stamp: () => Date.now(),
    get: async (path) => { await refresh(); return copy(getAt(tree, path)); },
    set: (path, value) => write((t) => ({ tree: setAt(t, path, copy(comprobar(value, path))) })),
    update: (updates) => write((t) => {
      for (const [p, v] of Object.entries(updates)) t = setAt(t, p, copy(comprobar(v, p)));
      return { tree: t };
    }),
    remove: (path) => write((t) => ({ tree: setAt(t, path, null) })),
    subscribe(path, cb) {
      const s = { path, cb, last: undefined };
      subs.add(s);
      queueMicrotask(notify);
      return () => subs.delete(s);
    },
    async transaction(path, fn) {
      const res = await write((t) => {
        const next = fn(copy(getAt(t, path)));
        return next === undefined ? undefined : { tree: setAt(t, path, copy(comprobar(next, path))), value: next };
      });
      return res ? { committed: true, value: res.value } : { committed: false, value: copy(getAt(tree, path)) };
    },
    presenceOnline(path) {
      api.update({ [`${path}/online`]: true });
      const off = () => api.update({ [`${path}/online`]: false });
      window.addEventListener('pagehide', off);
      return () => window.removeEventListener('pagehide', off);
    },
    presenceEntry(path, value) {
      api.set(path, { ...value, at: Date.now() });
      const off = () => api.remove(path);
      window.addEventListener('pagehide', off);
      return {
        update(patch) { return api.update(Object.fromEntries(Object.entries(patch).map(([k, v]) => [`${path}/${k}`, v]))); },
        stop() { window.removeEventListener('pagehide', off); return off(); },
      };
    },
    async login(userName, pass) {
      if (pass !== 'demo') { const e = new Error('bad'); e.code = 'auth/invalid-credential'; throw e; }
      // En demo, entrar como admin te da de alta como socio con un usuario nuevo
      const adminUid = 'admin-' + Math.random().toString(36).slice(2, 8);
      await api.set(`members/${adminUid}`, userName.trim() || 'Admin');
      sessionStorage.setItem('demo-uid', adminUid);
      location.reload();
    },
    async logout() {
      sessionStorage.removeItem('demo-uid');
      location.reload();
    },
  };
  return api;
}
