import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getDatabase, ref, get } from 'firebase/database';
import { firebaseConfig } from './firebase-config.js';
import { GAMES } from './games.js';
import { mountRooms } from './rooms.js';
import './style.css';

// Mismo proyecto de Firebase y mismo dominio que los juegos: la sesión iniciada aquí
// la ven también los juegos, que así saben que eres socio y te dejan crear salas.
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const root = document.getElementById('app');
let unmountRooms = null;

const NAME_KEY = 'tri-name';
const USER_DOMAIN = 'biblioteca.local';
const toEmail = (u) => (u.includes('@') ? u.trim() : `${u.trim().toLowerCase()}@${USER_DOMAIN}`);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const ERRORS = {
  'auth/invalid-credential': 'Usuario o contraseña incorrectos.',
  'auth/invalid-email': 'Ese usuario no es válido.',
  'auth/user-disabled': 'Esta cuenta está desactivada.',
  'auth/too-many-requests': 'Demasiados intentos. Espera un poco y vuelve a probar.',
  'auth/network-request-failed': 'Sin conexión. Revisa tu red.',
};

const header = (user) => `
  <header class="top">
    <div class="brand"><img src="./icon.svg" alt="" /><span>Biblioteca de juegos</span></div>
    ${user ? '<button class="link" id="logout">Salir</button>' : ''}
  </header>`;

function renderLogin(error = '') {
  root.innerHTML = `
    ${header(null)}
    <section class="card login">
      <h1>Acceso de socios</h1>
      <p class="hint">Entra para elegir un juego y crear la sala. Los invitados no necesitan cuenta:
        solo el enlace o el código de la partida.</p>
      <form id="login" autocomplete="on">
        <label class="field"><span>Usuario</span>
          <input name="user" autocomplete="username" autocapitalize="none" spellcheck="false" required /></label>
        <label class="field"><span>Contraseña</span>
          <input name="pass" type="password" autocomplete="current-password" required /></label>
        <button class="btn btn-primary" type="submit">Entrar</button>
        ${error ? `<p class="error" role="alert">${esc(error)}</p>` : ''}
      </form>
    </section>`;
  const form = root.querySelector('#login');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button');
    btn.disabled = true; btn.textContent = 'Entrando…';
    try {
      await signInWithEmailAndPassword(auth, toEmail(form.user.value), form.pass.value);
    } catch (err) {
      renderLogin(ERRORS[err.code] || 'No se pudo iniciar sesión.');
    }
  });
}

function renderNotMember(user) {
  root.innerHTML = `
    ${header(user)}
    <section class="card">
      <h1>Cuenta pendiente de alta</h1>
      <p>Has entrado como <b>${esc(user.email)}</b>, pero todavía no estás en la lista de socios que pueden crear salas.</p>
      <p class="hint">Pásale este identificador a quien administra la biblioteca:</p>
      <code class="uid">${esc(user.uid)}</code>
    </section>`;
  bindLogout();
}

function renderLibrary(user, memberName) {
  const saved = localStorage.getItem(NAME_KEY) || memberName || '';
  root.innerHTML = `
    ${header(user)}
    <section class="hello">
      <h1>Hola, ${esc(memberName || user.email.split('@')[0])}</h1>
      <label class="field"><span>Tu nombre en las partidas</span>
        <input id="playerName" maxlength="20" value="${esc(saved)}" placeholder="Cómo te verán los demás" /></label>
    </section>
    <section class="games">
      ${GAMES.map((g) => `
        <article class="card game" style="--game:${g.color}">
          <h2>${esc(g.title)}</h2>
          <p>${esc(g.tagline)}</p>
          <p class="meta"><span>👥 ${esc(g.players)} jugadores</span><span>⏱ ${esc(g.time)}</span></p>
          <div class="row">
            <button class="btn btn-primary" data-create="${esc(g.id)}">Crear sala</button>
            <a class="btn" href="${esc(g.url)}">Unirse con código</a>
          </div>
        </article>`).join('')}
      <article class="card game soon"><h2>Próximamente</h2><p>Más juegos de la asociación.</p></article>
    </section>
    <section id="rooms" class="rooms"></section>`;
  bindLogout();
  unmountRooms?.();
  unmountRooms = mountRooms(db, root.querySelector('#rooms'), GAMES[0].url);
  const nameInput = root.querySelector('#playerName');
  nameInput.addEventListener('input', () => localStorage.setItem(NAME_KEY, nameInput.value.trim()));
  root.querySelectorAll('[data-create]').forEach((b) => b.addEventListener('click', () => {
    const name = nameInput.value.trim();
    if (!name) { nameInput.focus(); nameInput.classList.add('invalid'); return; }
    localStorage.setItem(NAME_KEY, name);
    const game = GAMES.find((g) => g.id === b.dataset.create);
    location.href = `${game.url}?crear`;
  }));
}

function bindLogout() {
  root.querySelector('#logout')?.addEventListener('click', () => signOut(auth));
}

onAuthStateChanged(auth, async (user) => {
  unmountRooms?.(); unmountRooms = null;
  // Un jugador invitado tiene sesión anónima: para la biblioteca cuenta como "sin sesión"
  if (!user || user.isAnonymous) return renderLogin();
  root.innerHTML = `${header(user)}<p class="hint center">Comprobando tu cuenta…</p>`;
  let memberName = null;
  try { memberName = (await get(ref(db, `members/${user.uid}`))).val(); } catch { /* sin permiso = no socio */ }
  if (!memberName) return renderNotMember(user);
  renderLibrary(user, typeof memberName === 'string' ? memberName : '');
});
