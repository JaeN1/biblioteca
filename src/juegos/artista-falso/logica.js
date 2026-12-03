// Reglas de Artista falso como funciones puras sobre el estado de la sala.
// Cada función devuelve el estado nuevo, o undefined si la acción no vale en ese momento
// (así sirven directamente como función de una transacción).
//
// Información oculta: ni el título ni quién es el artista falso están en el estado.
// Quien reparte (state.dealer) escribe a cada jugador su carta en secrets/{sala}/{uid}:
//   artista → { key, role: 'artist', category, title, idx }
//   falso   → { key, role: 'fake', category }
//   Maestro → { key, role: 'qm', category, title, idx, fake }
// Al contar los votos, el propio móvil del falso (o el del Maestro) lo desvela.

export const DEFAULT_SETTINGS = { autoTitulo: false, vueltas: 2, target: 5 };

// Rotuladores (un color por jugador; máx. 10 jugadores)
export const COLORES = [
  { hex: '#e63946', nombre: 'rojo' },
  { hex: '#1d4ed8', nombre: 'azul' },
  { hex: '#16a34a', nombre: 'verde' },
  { hex: '#f97316', nombre: 'naranja' },
  { hex: '#7c3aed', nombre: 'morado' },
  { hex: '#db2777', nombre: 'rosa' },
  { hex: '#8b5a2b', nombre: 'marrón' },
  { hex: '#0891b2', nombre: 'turquesa' },
  { hex: '#111827', nombre: 'negro' },
  { hex: '#ca8a04', nombre: 'mostaza' },
];

// ---------- consultas ----------

export function seated(players) {
  return Object.entries(players || {})
    .filter(([, p]) => p?.team)
    .map(([uid, p]) => ({ uid, ...p }))
    .sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0) || a.uid.localeCompare(b.uid));
}

// Los artistas de la ronda en orden de turno (se guarda como texto: «uid1,uid2,…»)
export const orderOf = (s) => (s?.order ? s.order.split(',') : []);
export const roundKey = (s) => `${s.gameId}-${s.round}-${s.retry ?? 0}`;
export const totalTurns = (s) => orderOf(s).length * (s.cfg?.vueltas || DEFAULT_SETTINGS.vueltas);
export const lap = (s) => Math.floor((s.turnIdx ?? 0) / Math.max(1, orderOf(s).length)) + 1;
export const colorOf = (s, uid) => COLORES[(s?.colors?.[uid] ?? 0) % COLORES.length];
export const nameOf = (s, players, uid) => players?.[uid]?.name || s?.names?.[uid] || '¿?';
export const winnersOf = (s) => (s?.winners ? s.winners.split(',') : []);

// Recuento de votos: { tally: {uid: n}, leaders: [uid…] }
export function countVotes(s) {
  const tally = {};
  for (const [voter, target] of Object.entries(s.votes || {})) {
    if (orderOf(s).includes(voter) && orderOf(s).includes(target)) tally[target] = (tally[target] || 0) + 1;
  }
  const max = Math.max(0, ...Object.values(tally));
  const leaders = max ? Object.keys(tally).filter((u) => tally[u] === max) : [];
  return { tally, leaders };
}

export const allVoted = (s) => orderOf(s).every((u) => s.votes?.[u]);

// ---------- ronda ----------

// Prepara una ronda: Maestro (rota hacia la izquierda), orden de dibujo, colores y marcador
export function setupRound(s, players, round, retry = 0) {
  const list = seated(players);
  const n = list.length;
  const auto = !!s.cfg?.autoTitulo;
  const start = n ? (round - 1) % n : 0;
  const rotated = [...list.slice(start), ...list.slice(0, start)].map((p) => p.uid);
  const qm = auto ? null : rotated[0] || null;
  const order = auto ? rotated : rotated.slice(1);

  const colors = { ...(s.colors || {}) };
  const usedColors = new Set(Object.values(colors));
  for (const p of list) {
    if (colors[p.uid] !== undefined) continue;
    let c = 0;
    while (usedColors.has(c) && c < COLORES.length - 1) c++;
    colors[p.uid] = c;
    usedColors.add(c);
  }
  const names = { ...(s.names || {}) };
  const score = { ...(s.score || {}) };
  for (const p of list) { names[p.uid] = p.name || names[p.uid] || ''; score[p.uid] = score[p.uid] || 0; }

  return {
    phase: auto ? 'deal' : 'title',
    gameId: s.gameId,
    cfg: s.cfg,
    round,
    retry,
    qm,
    dealer: qm, // con Maestro reparte él; sin Maestro, el primer móvil que lo pide (claimDeal)
    order: order.join(','),
    colors,
    names,
    score,
    used: s.used || null,
    history: s.history || null,
  };
}

export function startGame(players, settings) {
  const cfg = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  return setupRound({ gameId: Math.random().toString(36).slice(2, 8), cfg }, players, 1);
}

// Sin Maestro: un móvil cualquiera se ofrece para repartir (la transacción garantiza que solo uno)
export function claimDeal(s, uid) {
  if (!s || s.phase !== 'deal' || s.dealer) return undefined;
  return { ...s, dealer: uid };
}

// Tras escribir las cartas secretas, quien reparte abre la ronda de dibujo
export function startDrawing(s, uid, category) {
  if (!s || (s.phase !== 'title' && s.phase !== 'deal') || s.dealer !== uid) return undefined;
  const order = orderOf(s);
  if (!order.length) return undefined;
  return { ...s, phase: 'draw', category: String(category || '').slice(0, 40), turnIdx: 0, turn: order[0], votes: null };
}

// El que tiene el turno ha hecho su trazo (o alguien salta el turno de un desconectado)
export function advanceTurn(s, n) {
  if (!s || s.phase !== 'draw' || (s.turnIdx ?? 0) !== n) return undefined;
  const next = n + 1;
  if (next >= totalTurns(s)) return { ...s, turnIdx: next, turn: null, phase: 'vote', votes: null };
  return { ...s, turnIdx: next, turn: orderOf(s)[next % orderOf(s).length] };
}

// Cada artista señala a quien cree que es el falso (puede cambiar hasta que voten todos)
export function vote(s, uid, target) {
  if (!s || s.phase !== 'vote') return undefined;
  const order = orderOf(s);
  if (!order.includes(uid) || !order.includes(target) || uid === target) return undefined;
  const next = { ...s, votes: { ...(s.votes || {}), [uid]: target } };
  return allVoted(next) ? { ...next, phase: 'reveal' } : next;
}

// El Maestro o el organizador cierran la votación si alguien no vota (p. ej. desconectado)
export function closeVotes(s) {
  if (!s || s.phase !== 'vote' || !Object.keys(s.votes || {}).length) return undefined;
  return { ...s, phase: 'reveal' };
}

// Lo ejecuta el móvil del falso (o el del Maestro, que también lo sabe) al cerrar la votación
export function resolveVotes(s, uid, fake) {
  if (!s || s.phase !== 'reveal' || !orderOf(s).includes(fake)) return undefined;
  if (uid !== fake && uid !== s.qm) return undefined;
  const { leaders } = countVotes(s);
  const caught = leaders.length === 1 && leaders[0] === fake;
  const st = { ...s, fake };
  return caught ? { ...st, phase: 'guess' } : finishRound(st, 'escapa');
}

// Pillado: dice el título en voz alta y cualquiera que lo conoce marca si ha acertado
export function judgeFake(s, uid, correct, title, idx) {
  if (!s || s.phase !== 'guess' || uid === s.fake) return undefined;
  if (!orderOf(s).includes(uid) && uid !== s.qm) return undefined;
  return finishRound({ ...s, judgedBy: uid }, correct ? 'adivina' : 'pillado', title, idx);
}

export const OUTCOMES = ['escapa', 'adivina', 'pillado'];

function finishRound(s, outcome, title = null, idx = null) {
  const score = { ...(s.score || {}) };
  const gained = {};
  const add = (u, n) => { if (u) { score[u] = (score[u] || 0) + n; gained[u] = n; } };
  if (outcome === 'pillado') {
    for (const u of orderOf(s)) if (u !== s.fake) add(u, 1);
  } else {
    add(s.fake, 2);
    add(s.qm, 2);
  }
  const { tally } = countVotes(s);
  const result = {
    rk: roundKey(s),
    outcome,
    fake: s.fake,
    qm: s.qm || null,
    category: s.category || null,
    title: title || null,
    tally,
    gained,
    judgedBy: s.judgedBy || null,
  };
  const history = { ...(s.history || {}), [roundKey(s)]: { round: s.round, ...result } };
  const target = s.cfg?.target || DEFAULT_SETTINGS.target;
  const winners = Object.keys(score).filter((u) => score[u] >= target);
  return withTitle({
    ...s,
    phase: winners.length ? 'gameEnd' : 'roundEnd',
    winners: winners.length ? winners.join(',') : null,
    score,
    result,
    history,
    turn: null,
    judgedBy: null,
  }, title, idx);
}

function withTitle(s, title, idx) {
  if (!title) return s;
  const used = { ...(s.used || {}) };
  if (Number.isInteger(idx) && idx >= 0) used['w' + idx] = true;
  const rk = s.result.rk;
  return {
    ...s,
    used,
    result: { ...s.result, title },
    history: { ...(s.history || {}), [rk]: { ...(s.history?.[rk] || {}), title } },
  };
}

// Si el falso no ha sido pillado, nadie ha dicho el título: lo desvela un móvil que lo conoce
export function revealTitle(s, title, idx) {
  if (!s || (s.phase !== 'roundEnd' && s.phase !== 'gameEnd') || !s.result || s.result.title || !title) return undefined;
  return withTitle(s, title, idx);
}

export function nextRound(s, players) {
  if (!s || s.phase !== 'roundEnd') return undefined;
  return setupRound(s, players, (s.round || 1) + 1);
}

// Si sale (o expulsan) a alguien que juega la ronda, la ronda vuelve a empezar sin él
export function afterPlayerLeft(s, players, uid) {
  if (!s || !['title', 'deal', 'draw', 'vote', 'reveal', 'guess'].includes(s.phase)) return null;
  if (!orderOf(s).includes(uid) && s.qm !== uid) return null;
  return setupRound(s, players, s.round || 1, (s.retry || 0) + 1);
}

// ---------- trazos ----------
// Un trazo se guarda como texto: color (1 carácter base 36) + puntos (x e y de 0 a 1000, 2 caracteres base 36 cada uno)

export const MAX_POINTS = 1900;
const enc = (n) => Math.max(0, Math.min(1000, Math.round(n))).toString(36).padStart(2, '0');

export function encodeStroke({ c, pts }) {
  return c.toString(36) + pts.slice(0, MAX_POINTS).map(([x, y]) => enc(x) + enc(y)).join('');
}

export function decodeStroke(str) {
  if (!str || typeof str !== 'string') return null;
  const c = parseInt(str[0], 36) || 0;
  const pts = [];
  for (let i = 1; i + 4 <= str.length; i += 4) {
    pts.push([parseInt(str.slice(i, i + 2), 36), parseInt(str.slice(i + 2, i + 4), 36)]);
  }
  return pts.length ? { c, pts } : null;
}

// Trazos guardados de una ronda ({ t0, t1, … }) en orden
export function strokesInOrder(node) {
  return Object.entries(node || {})
    .filter(([k]) => /^t\d+$/.test(k))
    .sort(([a], [b]) => Number(a.slice(1)) - Number(b.slice(1)))
    .map(([, v]) => v);
}
