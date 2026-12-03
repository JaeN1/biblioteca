// Biblioteca: sala de estar común.
// - Cualquiera entra con su nombre (sesión anónima) y aparece en «Conectados».
// - El admin (socio) inicia sesión, abre salas, lanza partidas, cierra salas y expulsa.
// - Los demás se sientan en las salas abiertas; al lanzar, pasan todos al juego.
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import {
  getDatabase, ref, get, set, update, remove, onValue, onDisconnect, runTransaction, serverTimestamp,
} from 'firebase/database';
import { firebaseConfig } from './firebase-config.js';
import { GAMES } from './games.js';
import * as L from './logic.js';
import './style.css';

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const $ = (sel) => document.querySelector(sel);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const NAME_KEY = 'tri-name';
const USER_DOMAIN = 'biblioteca.local';
const toEmail = (u) => (u.includes('@') ? u.trim() : `${u.trim().toLowerCase()}@${USER_DOMAIN}`);
const AUTH_ERRORS = {
  'auth/invalid-credential': 'Usuario o contraseña incorrectos.',
  'auth/invalid-email': 'Ese usuario no es válido.',
  'auth/user-disabled': 'Esta cuenta está desactivada.',
  'auth/too-many-requests': 'Demasiados intentos. Espera un poco y vuelve a probar.',
  'auth/network-request-failed': 'Sin conexión. Revisa tu red.',
};
const PHASE = {
  lobby: 'Esperando jugadores', write: 'En juego · escribiendo pistas', guess: 'En juego · adivinando',
  turnEnd: 'En juego · entre turnos', gameEnd: 'Partida terminada',
};
const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
function ago(ts) {
  if (!ts) return '';
  const min = Math.round((ts - Date.now()) / 60000);
  if (Math.abs(min) < 60) return rtf.format(min, 'minute');
  const h = Math.round(min / 60);
  return Math.abs(h) < 48 ? rtf.format(h, 'hour') : rtf.format(Math.round(h / 24), 'day');
}

// ---------- estado ----------
const st = {
  user: null,
  admin: false,
  adminName: '',
  name: localStorage.getItem(NAME_KEY) || '',
  online: {},
  rooms: {}, // { gameId: { code: room } }
  viewing: null,
  phases: {}, // última fase vista de cada sala, para detectar el lanzamiento
  pending: null, // acción del admin esperando la segunda pulsación
  error: '',
};
let presence = null;
let unsubs = [];

// ---------- presencia ----------
function myStatus() {
  for (const g of GAMES) {
    for (const [code, r] of Object.entries(st.rooms[g.id] || {})) {
      if (r?.players?.[st.user?.uid]) return `sala:${code}`;
    }
  }
  return st.viewing ? `viendo:${st.viewing}` : 'espera';
}

function startPresence() {
  stopPresence();
  const uid = st.user.uid;
  const pRef = ref(db, `lobby/${uid}`);
  const unsub = onValue(ref(db, '.info/connected'), (snap) => {
    if (snap.val() !== true) return;
    onDisconnect(pRef).remove()
      .then(() => set(pRef, { name: st.name, status: myStatus(), at: serverTimestamp() }))
      .catch((e) => console.warn('[presencia]', e));
  });
  presence = { uid, pRef, unsub, last: '' };
}
function stopPresence() {
  if (!presence) return;
  presence.unsub();
  onDisconnect(presence.pRef).cancel().catch(() => {});
  remove(presence.pRef).catch(() => {});
  presence = null;
}
function syncStatus() {
  if (!presence) return;
  const s = myStatus();
  if (s !== presence.last) { presence.last = s; update(presence.pRef, { status: s }).catch(() => {}); }
}

// ---------- pantallas ----------
function renderName() {
  $('#app').innerHTML = `
    <header class="top"><div class="brand"><img src="./icon.svg" alt="" /><span>Biblioteca de juegos</span></div></header>
    <section class="card login">
      <h1>¡Hola! ¿Cómo te llamas?</h1>
      <p class="hint">Es el nombre que verán los demás en la biblioteca y en las partidas.</p>
      <form id="nameForm">
        <label class="field"><span>Tu nombre</span>
          <input name="name" maxlength="20" autocomplete="nickname" value="${esc(st.name)}" required /></label>
        <button class="btn btn-primary" type="submit">Entrar</button>
      </form>
    </section>`;
  $('#nameForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = e.currentTarget.name.value.trim().replace(/\s+/g, ' ').slice(0, 20);
    if (!n) return;
    st.name = n;
    localStorage.setItem(NAME_KEY, n);
    enterLibrary();
  });
}

function renderShell() {
  $('#app').innerHTML = `
    <header class="top">
      <div class="brand"><img src="./icon.svg" alt="" /><span>Biblioteca de juegos</span></div>
      <div class="who">
        <button class="link" id="rename" title="Cambiar nombre">${esc(st.name)} ✎</button>
        ${st.admin ? '<span class="badge">admin</span><button class="link" id="logout">Salir de admin</button>'
          : '<button class="link" id="adminLogin">Acceso admin</button>'}
      </div>
    </header>
    <section class="card online"><h2>Conectados <small id="onlineCount"></small></h2><ul id="online" class="online-list"></ul></section>
    <section><div class="section-head"><h2>Salas</h2></div><div id="rooms" class="rooms"></div></section>
    <section><div class="section-head"><h2>Juegos</h2></div><div id="games" class="games"></div></section>
    <div id="modal"></div>`;
  $('#rename').addEventListener('click', () => { st.name = ''; stopPresence(); renderName(); });
  $('#adminLogin')?.addEventListener('click', openLogin);
  $('#logout')?.addEventListener('click', adminLogout);
  renderGames();
  renderOnline();
  renderRooms();
}

function renderGames() {
  $('#games').innerHTML = GAMES.map((g) => `
    <article class="card game" style="--game:${g.color}">
      <button class="game-open" data-info="${esc(g.id)}">
        <h3>${esc(g.title)}</h3>
        <p>${esc(g.tagline)}</p>
        <p class="meta"><span>👥 ${esc(g.players)} jugadores</span><span>⏱ ${esc(g.time)}</span><span class="more">Ver reglas →</span></p>
      </button>
      ${st.admin ? `<button class="btn btn-primary" data-open="${esc(g.id)}">Abrir sala</button>` : ''}
    </article>`).join('') + '<article class="card game soon"><h3>Próximamente</h3><p>Más juegos de la asociación.</p></article>';
}

function statusText(s) {
  if (!s || s === 'espera') return 'en espera';
  if (s.startsWith('viendo:')) return `mirando ${GAMES.find((g) => g.id === s.slice(7))?.title || 'un juego'}`;
  if (s.startsWith('sala:')) return `sentado en ${s.slice(5)}`;
  return s;
}

function renderOnline() {
  const el = $('#online');
  if (!el) return;
  const list = Object.entries(st.online).filter(([, p]) => p?.name)
    .sort(([, a], [, b]) => (a.at || 0) - (b.at || 0));
  $('#onlineCount').textContent = list.length;
  el.innerHTML = list.map(([uid, p]) => `
    <li class="${uid === st.user?.uid ? 'me' : ''}"><span class="dot"></span>
      <b>${esc(p.name)}</b>${uid === st.user?.uid ? ' <em>(tú)</em>' : ''}
      <span class="status">${esc(statusText(p.status))}</span></li>`).join('') || '<li class="hint">Nadie por aquí todavía.</li>';
}

function allRooms() {
  const out = [];
  for (const g of GAMES) {
    for (const [code, r] of Object.entries(st.rooms[g.id] || {})) if (r?.host) out.push({ g, code, r });
  }
  // Primero las que esperan jugadores, luego las demás; las más nuevas arriba
  return out.sort((a, b) => ((a.r.state?.phase || 'lobby') === 'lobby' ? 0 : 1) - ((b.r.state?.phase || 'lobby') === 'lobby' ? 0 : 1)
    || (b.r.createdAt || 0) - (a.r.createdAt || 0));
}

function renderRooms() {
  const el = $('#rooms');
  if (!el) return;
  const me = st.user?.uid;
  const list = allRooms().filter(({ r }) => st.admin || (r.state?.phase || 'lobby') !== 'gameEnd' || r.players?.[me]);
  const idle = allRooms().filter(({ r }) => !Object.values(r.players || {}).some((p) => p.online !== false));
  const P = (k) => st.pending?.key === k;

  el.innerHTML = `
    ${st.error ? `<p class="error">${esc(st.error)}</p>` : ''}
    ${st.admin && idle.length ? `<button class="btn btn-small ${P('idle') ? 'danger' : ''}" data-act="idle">${P('idle')
      ? `¿Cerrar ${idle.length === 1 ? '1 sala' : `${idle.length} salas`}? Pulsa otra vez`
      : idle.length === 1 ? 'Cerrar la sala sin nadie conectado' : `Cerrar las ${idle.length} salas sin nadie conectado`}</button>` : ''}
    ${!list.length ? `<p class="hint">${st.admin ? 'No hay salas abiertas. Abre una desde la lista de juegos.' : 'No hay salas abiertas. Cuando el organizador abra una, aparecerá aquí.'}</p>` : ''}
    ${list.map(({ g, code, r }) => roomCard(g, code, r)).join('')}`;
}

function roomCard(g, code, r) {
  const me = st.user?.uid;
  const s = r.state || {};
  const phase = s.phase || 'lobby';
  const lobby = phase === 'lobby';
  const playing = !lobby && phase !== 'gameEnd';
  const seated = r.players?.[me];
  const banned = r.banned?.[me];
  const sizes = L.teamSizes(r.players);
  const settings = { ...g.defaults, ...(r.settings || {}) };
  const insiders = Object.values(s.insiders || {});
  const P = (k) => st.pending?.key === k;
  const opener = st.online[r.host]?.name || r.players?.[r.host]?.name || 'el organizador';

  const teamCol = (t) => {
    const players = L.teamPlayers(r.players, t);
    return `<div class="seat-col seat-${t}">
      <h4><span class="tag tag-${t}">${t}</span> Equipo ${t} <small>${players.length}/${g.maxPerTeam}</small></h4>
      <ul>${players.map((p) => {
        const k = `kick:${code}:${p.uid}`;
        const warn = playing && players.length - 1 < g.minPerTeam ? ' (el equipo se queda corto)' : '';
        return `<li class="${p.online === false ? 'off' : ''}"><span class="dot"></span>
          <span class="pname">${esc(p.name)}${p.uid === me ? ' <em>tú</em>' : ''}${playing && insiders.includes(p.uid) ? ' <em>Insider</em>' : ''}</span>
          ${st.admin && p.uid !== me ? `<button class="link ${P(k) ? 'danger' : ''}" data-act="kick" data-game="${g.id}" data-code="${code}" data-uid="${esc(p.uid)}">${P(k) ? `¿Expulsar?${esc(warn)}` : 'Expulsar'}</button>` : ''}
        </li>`;
      }).join('') || '<li class="hint">Libre</li>'}</ul>
      ${lobby && !banned && seated?.team !== t && sizes[t] < g.maxPerTeam
        ? `<button class="btn btn-small" data-act="sit" data-game="${g.id}" data-code="${code}" data-team="${t}">${seated ? 'Cambiarme aquí' : 'Sentarme aquí'}</button>` : ''}
    </div>`;
  };

  return `
  <article class="card room ${lobby ? 'room-open' : ''}" style="--game:${g.color}">
    <header>
      <span class="code">${esc(code)}</span>
      <span class="phase">${esc(g.title)} · ${esc(PHASE[phase] || '')}${playing && s.round ? ` · ronda ${esc(s.round)}` : ''}</span>
      ${s.score ? `<span class="score">A ${esc(s.score.A ?? 0)} · ${esc(s.score.B ?? 0)} B</span>` : ''}
    </header>
    <p class="hint">Abierta ${esc(ago(r.createdAt))} por ${esc(opener)}</p>
    ${banned ? '<p class="hint">Te han expulsado de esta sala.</p>' : ''}
    <div class="seats">${teamCol('A')}${teamCol('B')}</div>
    ${lobby && st.admin ? `
      <div class="room-opts">
        <label><input type="checkbox" data-opt="casual" data-game="${g.id}" data-code="${code}" ${settings.casual ? 'checked' : ''}/> Modo casual</label>
        <label><input type="checkbox" data-opt="lastChance" data-game="${g.id}" data-code="${code}" ${settings.lastChance ? 'checked' : ''}/> Última oportunidad</label>
        <label>Puntos <select data-opt="target" data-game="${g.id}" data-code="${code}">${[2, 3, 4, 5, 6].map((n) => `<option ${n === settings.target ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      </div>` : ''}
    <div class="row actions">
      ${lobby && seated ? `<button class="btn btn-small" data-act="stand" data-game="${g.id}" data-code="${code}">Levantarme</button>` : ''}
      ${!lobby && seated ? `<a class="btn btn-small btn-primary" href="${esc(g.url)}#${esc(code)}" data-act="go" data-code="${code}">Volver a la partida</a>` : ''}
      ${lobby && st.admin ? `<button class="btn btn-small btn-primary" data-act="launch" data-game="${g.id}" data-code="${code}" ${L.canStart(r.players, g) ? '' : 'disabled'}>
        ${L.canStart(r.players, g) ? 'Lanzar partida' : `Faltan jugadores (mín. ${g.minPerTeam} por equipo)`}</button>` : ''}
      ${phase === 'gameEnd' && st.admin ? `<button class="btn btn-small" data-act="relobby" data-game="${g.id}" data-code="${code}">Otra partida en esta sala</button>` : ''}
      ${st.admin ? `<button class="btn btn-small ${P(`close:${code}`) ? 'danger' : ''}" data-act="close" data-game="${g.id}" data-code="${code}">${P(`close:${code}`) ? '¿Cerrar para todos?' : 'Cerrar sala'}</button>` : ''}
    </div>
  </article>`;
}

// ---------- ventanas emergentes ----------
function openModal(html, onMount) {
  const m = $('#modal');
  m.innerHTML = `<div class="backdrop" data-close></div><div class="dialog" role="dialog" aria-modal="true">
    <button class="close" data-close aria-label="Cerrar">×</button>${html}</div>`;
  m.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeModal));
  onMount?.(m);
}
function closeModal() {
  $('#modal').innerHTML = '';
  if (st.viewing) { st.viewing = null; syncStatus(); }
}

function openInfo(id) {
  const g = GAMES.find((x) => x.id === id);
  st.viewing = id; syncStatus();
  openModal(`
    <h2 style="color:${g.color}">${esc(g.title)}</h2>
    <p>${esc(g.tagline)}</p>
    <p class="meta"><span>👥 ${esc(g.players)} jugadores</span><span>⏱ ${esc(g.time)}</span></p>
    <h3>Cómo se juega</h3>
    <ol class="rules">${g.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ol>
    ${st.admin ? `<button class="btn btn-primary" data-open="${esc(g.id)}">Abrir sala de ${esc(g.title)}</button>` : ''}`,
  (m) => m.querySelector('[data-open]')?.addEventListener('click', (e) => { closeModal(); openRoom(e.currentTarget.dataset.open); }));
}

function openLogin(error = '') {
  openModal(`
    <h2>Acceso admin</h2>
    <p class="hint">Solo para quien organiza: abrir salas, lanzar partidas, cerrar salas y expulsar.</p>
    <form id="login" autocomplete="on">
      <label class="field"><span>Usuario</span><input name="user" autocomplete="username" autocapitalize="none" spellcheck="false" required /></label>
      <label class="field"><span>Contraseña</span><input name="pass" type="password" autocomplete="current-password" required /></label>
      <button class="btn btn-primary" type="submit">Entrar como admin</button>
      ${typeof error === 'string' && error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}
    </form>`, (m) => {
    m.querySelector('#login').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      const btn = f.querySelector('button');
      btn.disabled = true; btn.textContent = 'Entrando…';
      const oldUid = st.user?.uid;
      try {
        await leaveLobbySeats(oldUid);
        stopPresence();
        await signInWithEmailAndPassword(auth, toEmail(f.user.value), f.pass.value);
        closeModal();
      } catch (err) {
        if (!presence && st.user) startPresence();
        openLogin(AUTH_ERRORS[err.code] || 'No se pudo iniciar sesión.');
      }
    });
  });
}

async function adminLogout() {
  await leaveLobbySeats(st.user?.uid);
  stopPresence();
  await signOut(auth); // onAuthStateChanged vuelve a entrar como invitado
}

// Al cambiar de identidad (entrar o salir como admin), se libera el asiento en salas que aún no han empezado
async function leaveLobbySeats(uid) {
  if (!uid) return;
  const updates = {};
  for (const { g, code, r } of allRooms()) {
    if ((r.state?.phase || 'lobby') === 'lobby' && r.players?.[uid]) updates[`${g.rooms}/${code}/players/${uid}`] = null;
  }
  if (Object.keys(updates).length) await update(ref(db), updates).catch(() => {});
}

// ---------- acciones ----------
const act = (p) => p.then(() => { st.error = ''; renderRooms(); }).catch((e) => { st.error = e.message || String(e); renderRooms(); });

async function openRoom(gameId) {
  const g = GAMES.find((x) => x.id === gameId);
  for (let i = 0; i < 6; i++) {
    const code = L.newCode();
    const res = await runTransaction(ref(db, `${g.rooms}/${code}/host`), (cur) => (cur === null ? st.user.uid : undefined));
    if (!res.committed) continue;
    await update(ref(db), {
      [`${g.rooms}/${code}/createdAt`]: serverTimestamp(),
      [`${g.rooms}/${code}/settings`]: g.defaults,
      [`${g.rooms}/${code}/state`]: { phase: 'lobby' },
    });
    return;
  }
  throw new Error('No se pudo abrir la sala. Inténtalo otra vez.');
}

async function sit(g, code, team) {
  const me = st.user.uid;
  const r = st.rooms[g.id]?.[code];
  if (!r || (r.state?.phase || 'lobby') !== 'lobby') return;
  if (L.teamSizes(r.players)[team] >= g.maxPerTeam) throw new Error('Ese equipo ya está completo.');
  const updates = {};
  // Solo se puede estar sentado en una sala a la vez
  for (const { g: og, code: oc, r: or } of allRooms()) {
    if (oc !== code && or.players?.[me] && (or.state?.phase || 'lobby') === 'lobby') updates[`${og.rooms}/${oc}/players/${me}`] = null;
  }
  if (r.players?.[me]) updates[`${g.rooms}/${code}/players/${me}/team`] = team;
  else updates[`${g.rooms}/${code}/players/${me}`] = { name: st.name, team, joinedAt: serverTimestamp(), online: true };
  await update(ref(db), updates);
  onDisconnect(ref(db, `${g.rooms}/${code}/players/${me}/online`)).set(false).catch(() => {});
}

function stand(g, code) {
  const pRef = ref(db, `${g.rooms}/${code}/players/${st.user.uid}`);
  onDisconnect(ref(db, `${g.rooms}/${code}/players/${st.user.uid}/online`)).cancel().catch(() => {});
  return remove(pRef);
}

async function launch(g, code) {
  const r = st.rooms[g.id]?.[code];
  const res = await runTransaction(ref(db, `${g.rooms}/${code}/state`), (cur) => {
    if (cur && cur.phase && cur.phase !== 'lobby') return undefined;
    if (!L.canStart(r.players, g)) return undefined;
    return L.startState(r.players, r.settings, g);
  });
  if (!res.committed) throw new Error('No se pudo lanzar: revisa que haya jugadores suficientes en cada equipo.');
}

const relobby = (g, code) => set(ref(db, `${g.rooms}/${code}/state`), { phase: 'lobby' });

function closeRooms(items) {
  const updates = {};
  for (const { g, code } of items) { updates[`${g.rooms}/${code}`] = null; updates[`secrets/${code}`] = null; }
  return update(ref(db), updates);
}

function kick(g, code, uid) {
  const r = st.rooms[g.id][code];
  const rest = { ...r.players };
  delete rest[uid];
  const updates = { [`${g.rooms}/${code}/players/${uid}`]: null, [`${g.rooms}/${code}/banned/${uid}`]: true };
  if (L.needsRestart(r.state, uid)) updates[`${g.rooms}/${code}/state`] = L.restartRound(r.state, rest);
  return update(ref(db), updates);
}

function confirmTwice(key, fn) {
  if (st.pending?.key === key) { clearTimeout(st.pending.timer); st.pending = null; fn(); return; }
  if (st.pending) clearTimeout(st.pending.timer);
  st.pending = { key, timer: setTimeout(() => { st.pending = null; renderRooms(); }, 4000) };
  renderRooms();
}

document.addEventListener('click', (e) => {
  const info = e.target.closest('[data-info]');
  if (info) { openInfo(info.dataset.info); return; }
  const open = e.target.closest('#games [data-open]');
  if (open) { act(openRoom(open.dataset.open)); return; }
  const b = e.target.closest('#rooms [data-act]');
  if (!b) return;
  const { act: a, code, team, uid } = b.dataset;
  const g = GAMES.find((x) => x.id === b.dataset.game);
  if (a === 'go') { localStorage.setItem('tri-code', code); return; }
  if (a === 'sit') act(sit(g, code, team));
  if (a === 'stand') act(stand(g, code));
  if (a === 'launch') act(launch(g, code));
  if (a === 'relobby') act(relobby(g, code));
  if (a === 'close') confirmTwice(`close:${code}`, () => act(closeRooms([{ g, code }])));
  if (a === 'kick') confirmTwice(`kick:${code}:${uid}`, () => act(kick(g, code, uid)));
  if (a === 'idle') {
    confirmTwice('idle', () => act(closeRooms(allRooms().filter(({ r }) => !Object.values(r.players || {}).some((p) => p.online !== false)))));
  }
});

document.addEventListener('change', (e) => {
  const o = e.target.closest('#rooms [data-opt]');
  if (!o) return;
  const g = GAMES.find((x) => x.id === o.dataset.game);
  const value = o.type === 'checkbox' ? o.checked : Number(o.value);
  act(set(ref(db, `${g.rooms}/${o.dataset.code}/settings/${o.dataset.opt}`), value));
});

document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#modal')?.innerHTML) closeModal(); });

// ---------- datos en tiempo real ----------
function onRooms(g, rooms) {
  const me = st.user?.uid;
  st.rooms[g.id] = rooms || {};
  for (const [code, r] of Object.entries(st.rooms[g.id])) {
    const phase = r?.state?.phase || 'lobby';
    const prev = st.phases[code];
    st.phases[code] = phase;
    // ¡Lanzada! Los que estaban sentados pasan al juego
    if (prev === 'lobby' && phase !== 'lobby' && phase !== 'gameEnd' && r.players?.[me]) {
      localStorage.setItem('tri-code', code);
      localStorage.setItem(NAME_KEY, st.name);
      location.href = `${g.url}#${code}`;
      return;
    }
  }
  renderRooms();
  syncStatus();
}

function subscribe() {
  unsubs.forEach((u) => u());
  unsubs = [
    onValue(ref(db, 'lobby'), (s) => { st.online = s.val() || {}; renderOnline(); }),
    ...GAMES.map((g) => onValue(ref(db, g.rooms), (s) => onRooms(g, s.val()),
      (e) => { st.error = `No se pueden leer las salas (${e.message}).`; renderRooms(); })),
  ];
  setInterval(() => { if (!st.pending) renderRooms(); }, 60000);
}

function enterLibrary() {
  renderShell();
  startPresence();
}

onAuthStateChanged(auth, async (user) => {
  if (!user) { signInAnonymously(auth).catch((e) => { $('#app').innerHTML = `<p class="error">No se pudo conectar: ${esc(e.message)}</p>`; }); return; }
  st.user = user;
  st.admin = false;
  st.phases = {};
  if (!user.isAnonymous) {
    try { const m = (await get(ref(db, `members/${user.uid}`))).val(); st.admin = !!m; st.adminName = typeof m === 'string' ? m : ''; } catch { /* no es socio */ }
    if (!st.name && st.adminName) st.name = st.adminName;
  }
  if (!unsubs.length) subscribe();
  if (!st.name) renderName();
  else enterLibrary();
});
