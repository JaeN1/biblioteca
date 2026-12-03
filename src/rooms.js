// Panel de salas abiertas (solo socios): ver en tiempo real, cerrar salas y expulsar jugadores.
// Las reglas de la base de datos son las que permiten estas acciones solo a socios.
import { ref, onValue, update } from 'firebase/database';

const PHASE = {
  lobby: 'En la sala de espera',
  write: 'Escribiendo pistas',
  guess: 'Adivinando',
  turnEnd: 'Entre turnos',
  gameEnd: 'Partida terminada',
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rtf = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
function ago(ts) {
  if (!ts) return '';
  const min = Math.round((ts - Date.now()) / 60000);
  if (Math.abs(min) < 60) return rtf.format(min, 'minute');
  const h = Math.round(min / 60);
  return Math.abs(h) < 48 ? rtf.format(h, 'hour') : rtf.format(Math.round(h / 24), 'day');
}

// Igual que en el juego: el Insider rota por orden de llegada dentro de cada equipo
function teamPlayers(players, team) {
  return Object.entries(players || {}).filter(([, p]) => p.team === team).map(([uid, p]) => ({ uid, ...p }))
    .sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0) || a.uid.localeCompare(b.uid));
}
function pickInsiders(players, round) {
  const out = {};
  for (const t of ['A', 'B']) {
    const list = teamPlayers(players, t);
    out[t] = list.length ? list[(round - 1) % list.length].uid : null;
  }
  return out;
}
// Si se expulsa a un Insider en plena ronda, la ronda vuelve a empezar con otro Insider
function needsRestart(s, uid) {
  if (!s || !Object.values(s.insiders || {}).includes(uid)) return false;
  return s.phase === 'write' || s.phase === 'guess' || (s.phase === 'turnEnd' && (s.turnIdx ?? 0) === 0);
}
function restartRound(s, players) {
  const round = s.round || 1;
  return {
    phase: 'write', gameId: s.gameId, cfg: s.cfg || null, round, retry: (s.retry || 0) + 1,
    insiders: pickInsiders(players, round), score: s.score || null, used: s.used || null, history: s.history || null,
  };
}

export function mountRooms(db, el, gameUrl) {
  let rooms = {};
  let pending = null; // acción esperando confirmación: { key, timer }
  let error = '';

  const confirmOr = (key, fn) => {
    if (pending?.key === key) { clearTimeout(pending.timer); pending = null; fn(); return; }
    if (pending) clearTimeout(pending.timer);
    pending = { key, timer: setTimeout(() => { pending = null; render(); }, 4000) };
    render();
  };
  const run = (p) => p.then(() => { error = ''; render(); }).catch((e) => { error = e.message || String(e); render(); });

  const closeRooms = (codes) => run(update(ref(db), Object.fromEntries(
    codes.flatMap((c) => [[`rooms/${c}`, null], [`secrets/${c}`, null]]),
  )));

  const kick = (code, uid) => {
    const room = rooms[code];
    const rest = { ...room.players };
    delete rest[uid];
    const updates = { [`rooms/${code}/players/${uid}`]: null, [`rooms/${code}/banned/${uid}`]: true };
    if (needsRestart(room.state, uid)) updates[`rooms/${code}/state`] = restartRound(room.state, rest);
    run(update(ref(db), updates));
  };

  function render() {
    const list = Object.entries(rooms).filter(([, r]) => r && r.host)
      .sort(([, a], [, b]) => (b.createdAt || 0) - (a.createdAt || 0));
    const idle = list.filter(([, r]) => !Object.values(r.players || {}).some((p) => p.online !== false)).map(([c]) => c);

    el.innerHTML = `
      <div class="rooms-head">
        <h2>Salas abiertas <small>${list.length}</small></h2>
        ${idle.length ? `<button class="btn btn-small ${pending?.key === 'idle' ? 'danger' : ''}" data-act="idle">
          ${pending?.key === 'idle' ? `¿Cerrar ${idle.length === 1 ? '1 sala' : `${idle.length} salas`}? Pulsa otra vez` : (idle.length === 1 ? 'Cerrar la sala sin nadie conectado' : `Cerrar las ${idle.length} salas sin nadie conectado`)}</button>` : ''}
      </div>
      ${error ? `<p class="error">${esc(error)}</p>` : ''}
      ${!list.length ? '<p class="hint">No hay ninguna sala abierta ahora mismo.</p>' : ''}
      ${list.map(([code, r]) => {
        const s = r.state || {};
        const players = Object.entries(r.players || {}).sort(([, a], [, b]) => (a.team || '').localeCompare(b.team || '') || (a.joinedAt || 0) - (b.joinedAt || 0));
        const online = players.filter(([, p]) => p.online !== false).length;
        const insiders = Object.values(s.insiders || {});
        const playing = s.phase && s.phase !== 'lobby' && s.phase !== 'gameEnd';
        return `
        <article class="card room">
          <header>
            <a class="code" href="${esc(gameUrl)}#${esc(code)}" title="Abrir la sala">${esc(code)}</a>
            <span class="phase">${esc(PHASE[s.phase] || 'Sala')}${playing && s.round ? ` · ronda ${esc(s.round)}` : ''}</span>
            ${s.score ? `<span class="score">A ${esc(s.score.A ?? 0)} · ${esc(s.score.B ?? 0)} B</span>` : ''}
          </header>
          <p class="hint">Triangulación · creada ${esc(ago(r.createdAt))} por ${esc(r.players?.[r.host]?.name || 'el anfitrión')} · ${online}/${players.length} conectados</p>
          <ul class="room-players">
            ${players.map(([uid, p]) => {
              const key = `kick:${code}:${uid}`;
              const left = teamPlayers(r.players, p.team).length - 1;
              const warn = playing && left < 2 ? ' (su equipo se quedará con menos de 2)' : '';
              return `<li class="${p.online === false ? 'off' : ''}">
                <span class="dot"></span><span class="tag tag-${esc(p.team)}">${esc(p.team)}</span>
                <span class="pname">${esc(p.name)}${uid === r.host ? ' <em>anfitrión</em>' : ''}${insiders.includes(uid) && playing ? ' <em>Insider</em>' : ''}</span>
                <button class="link ${pending?.key === key ? 'danger' : ''}" data-act="kick" data-code="${esc(code)}" data-uid="${esc(uid)}">
                  ${pending?.key === key ? `¿Expulsar?${esc(warn)} Pulsa otra vez` : 'Expulsar'}</button>
              </li>`;
            }).join('') || '<li class="hint">Sin jugadores</li>'}
          </ul>
          ${Object.keys(r.banned || {}).length ? `<p class="hint">Expulsados: ${Object.keys(r.banned).length}</p>` : ''}
          <button class="btn btn-small ${pending?.key === `close:${code}` ? 'danger' : ''}" data-act="close" data-code="${esc(code)}">
            ${pending?.key === `close:${code}` ? '¿Cerrar la sala para todos? Pulsa otra vez' : 'Cerrar sala'}</button>
        </article>`;
      }).join('')}`;
  }

  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const { act, code, uid } = b.dataset;
    if (act === 'close') confirmOr(`close:${code}`, () => closeRooms([code]));
    if (act === 'kick') confirmOr(`kick:${code}:${uid}`, () => kick(code, uid));
    if (act === 'idle') confirmOr('idle', () => closeRooms(Object.entries(rooms)
      .filter(([, r]) => r && !Object.values(r.players || {}).some((p) => p.online !== false)).map(([c]) => c)));
  });

  // Refresca los "hace X minutos" aunque no cambien los datos
  const tick = setInterval(() => { if (!pending) render(); }, 60000);
  const unsub = onValue(ref(db, 'rooms'), (snap) => { rooms = snap.val() || {}; render(); },
    (e) => { error = `No se pueden leer las salas (${e.message}).`; render(); });
  return () => { unsub(); clearInterval(tick); };
}
