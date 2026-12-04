// Reglas de Schadenfreude (Yoshiharu Nakahara / Office Dog Games) como funciones puras sobre el estado de la sala.
// Cada función devuelve el estado nuevo, o undefined si la acción no vale en ese momento
// (así sirven directamente como función de una transacción).
//
// Información oculta: las manos no están en el estado. Quien reparte (state.dealer) escribe a cada
// jugador su mano en secrets/{sala}/{uid} = { key, mano: 'r-3,a5,B0,…' }. Al jugar, la carta pasa a la
// baza (`trick`) y a las jugadas de ese jugador (`usadas`); lo que le queda = mano repartida − usadas.
// Las pilas de puntuación (`pilas`) son públicas, como en la mesa.

export const DEFAULT_SETTINGS = { ayuda: true };
export const MIN_JUGADORES = 3;
export const MAX_JUGADORES = 5;
export const LIMITE = 40;

// ---------- cartas ----------
// Código de carta: letra del palo + valor ('r7', 'a-3') o Bufón ('B0', 'B10').

export const PALOS = {
  r: { nombre: 'rojo', hex: '#c7323f', forma: 'circulo' },
  a: { nombre: 'azul', hex: '#2c67b8', forma: 'rombo' },
  n: { nombre: 'naranja', hex: '#d9820f', forma: 'triangulo' },
  v: { nombre: 'verde', hex: '#2f9a4c', forma: 'cuadrado' },
};
export const ORDEN_PALOS = ['r', 'a', 'n', 'v'];
export const VALORES = [-3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9];
export const BUFONES = ['B0', 'B10'];

export const esBufon = (c) => c?.[0] === 'B';
export const paloDe = (c) => (esBufon(c) ? null : c[0]);
export const valorDe = (c) => Number(c.slice(1));
export const nombreCarta = (c) => (esBufon(c) ? `Bufón ${valorDe(c)}` : `${valorDe(c)} ${PALOS[c[0]].nombre}`);

// Mazo según el número de jugadores: a 3 se quitan los -2, -1 y 9 de cada palo
export function mazoPara(n) {
  const valores = n === 3 ? VALORES.filter((v) => v !== -2 && v !== -1 && v !== 9) : VALORES;
  const cartas = [...ORDEN_PALOS.flatMap((p) => valores.map((v) => `${p}${v}`)), ...BUFONES];
  return { cartas, porJugador: n === 5 ? 10 : 12 };
}

// Orden en la mano: por palo y de menor a mayor; los Bufones al final
export function ordenar(cartas) {
  const k = (c) => (esBufon(c) ? 100 + valorDe(c) : ORDEN_PALOS.indexOf(c[0]) * 20 + valorDe(c));
  return [...cartas].sort((x, y) => k(x) - k(y));
}

// ---------- textos guardados como listas ----------

export const lista = (txt) => (txt ? String(txt).split(',').filter(Boolean) : []);
export const orderOf = (s) => lista(s?.order);
// Baza en juego: «uid:carta,uid:carta» en el orden en que se han jugado
export const bazaDe = (txt) => lista(txt).map((x) => { const i = x.indexOf(':'); return { uid: x.slice(0, i), c: x.slice(i + 1) }; });
const bazaATexto = (cartas) => cartas.map((x) => `${x.uid}:${x.c}`).join(',');

export const roundKey = (s) => `${s.gameId}-${s.round}-${s.retry ?? 0}`;
export const nameOf = (s, players, uid) => players?.[uid]?.name || s?.names?.[uid] || '¿?';
export const winnersOf = (s) => lista(s?.winners);
export const siguienteDe = (s, uid) => { const o = orderOf(s); return o[(o.indexOf(uid) + 1) % o.length]; };

export function manoRestante(mano, s, uid) {
  const jugadas = new Set(lista(s?.usadas?.[uid]));
  return ordenar((Array.isArray(mano) ? mano : lista(mano)).filter((c) => !jugadas.has(c)));
}

// ---------- pila de puntuación ----------

export const pilaDe = (s, uid) => lista(s?.pilas?.[uid]);
export const sumaPila = (pila) => pila.reduce((t, c) => t + valorDe(c), 0);
// Lo que tendría al acabar la ronda si acabara ya (nunca por debajo de 0)
export const proyeccion = (s, uid) => Math.max(0, (s?.score?.[uid] || 0) + sumaPila(pilaDe(s, uid)));

// Añadir cartas a una pila: las de valor repetido se anulan de dos en dos
// (con 3 iguales se descartan 2 y queda 1). Devuelve la pila nueva y las descartadas.
export function anadirAPila(pila, nuevas) {
  const resultado = [...pila];
  const descartadas = [];
  for (const c of nuevas) {
    const i = resultado.findIndex((x) => valorDe(x) === valorDe(c));
    if (i >= 0) descartadas.push(resultado.splice(i, 1)[0], c);
    else resultado.push(c);
  }
  return { pila: resultado, descartadas };
}

// ---------- quién se lleva la baza ----------

// Palo de salida: el de la primera carta que no sea Bufón (null si aún no hay)
export const paloSalida = (baza) => { const x = baza.find((y) => !esBufon(y.c)); return x ? paloDe(x.c) : null; };

// Los Bufones siempre cuentan como palo de salida. Gana la SEGUNDA carta más alta del palo de salida;
// si solo hay una, gana esa. Se lleva su carta y las que no son Bufón ni siguen el palo; el resto se descarta.
export function ganadorDe(baza) {
  if (!baza.length) return null;
  const palo = paloSalida(baza);
  const delPalo = baza.filter((x) => esBufon(x.c) || paloDe(x.c) === palo).sort((x, y) => valorDe(y.c) - valorDe(x.c));
  const g = delPalo.length === 1 ? delPalo[0] : delPalo[1];
  const recoge = [g.c, ...baza.filter((x) => !esBufon(x.c) && paloDe(x.c) !== palo).map((x) => x.c)];
  return { uid: g.uid, c: g.c, palo, unica: delPalo.length === 1, alta: delPalo[0].c, recoge };
}

export function porQue(g) {
  if (!g) return '';
  const palo = g.palo ? `del ${PALOS[g.palo].nombre}` : 'de salida';
  const base = g.unica ? `Es la única carta ${palo}.` : `Es la segunda más alta ${palo} (la más alta es el ${nombreCarta(g.alta)}).`;
  const otras = g.recoge.length - 1;
  return otras ? `${base} Se lleva también ${otras === 1 ? 'la carta que no siguió' : `las ${otras} cartas que no siguieron`} el palo.` : base;
}

// ---------- qué se puede jugar ----------
// Hay que seguir el palo de salida si se puede; los Bufones se pueden jugar siempre.
// Si la baza la abre un Bufón, la primera carta normal fija el palo.
export function jugables(s, restante) {
  const palo = paloSalida(bazaDe(s?.trick));
  if (!palo) return [...restante];
  const siguen = restante.filter((c) => paloDe(c) === palo);
  return siguen.length ? restante.filter((c) => paloDe(c) === palo || esBufon(c)) : [...restante];
}

// ---------- ronda ----------

export function seated(players) {
  return Object.entries(players || {})
    .filter(([, p]) => p?.team)
    .map(([uid, p]) => ({ uid, ...p }))
    .sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0) || a.uid.localeCompare(b.uid));
}

// Quién abre la ronda: el de menos puntos. Si hay empate en lo más bajo se ignora a esos y se mira
// la siguiente puntuación más baja. Si no queda nadie (todos empatados), null: lo sortea quien reparte.
export function abreSegun(order, score) {
  const grupos = {};
  for (const u of order) (grupos[score?.[u] || 0] ||= []).push(u);
  const puntos = Object.keys(grupos).map(Number).sort((a, b) => a - b);
  const solo = puntos.find((p) => grupos[p].length === 1);
  return solo === undefined ? null : grupos[solo][0];
}

export function setupRound(s, players, round, retry = 0) {
  const list = seated(players);
  if (list.length < MIN_JUGADORES) return { phase: 'lobby' };
  const order = list.map((p) => p.uid);
  const names = { ...(s.names || {}) };
  const score = {};
  for (const p of list) { names[p.uid] = p.name || names[p.uid] || ''; score[p.uid] = s.score?.[p.uid] || 0; }
  return {
    phase: 'deal',
    gameId: s.gameId,
    cfg: s.cfg,
    round,
    retry,
    dealer: null, // el primer móvil que lo pide reparte (claimDeal)
    order: order.join(','),
    names,
    score,
    hand: mazoPara(order.length).porJugador,
    // La primera ronda la abre alguien al azar; después, el de menos puntos
    abre: round > 1 ? abreSegun(order, score) : null,
    history: s.history || null,
  };
}

export function startGame(players, settings) {
  const cfg = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  return setupRound({ gameId: Math.random().toString(36).slice(2, 8), cfg }, players, 1);
}

export function claimDeal(s, uid) {
  if (!s || s.phase !== 'deal' || s.dealer || !orderOf(s).includes(uid)) return undefined;
  return { ...s, dealer: uid };
}

// Baraja y reparte: { uid: [cartas…] } y quién abre (si no estaba decidido, al azar)
export function repartir(s, azar = Math.random) {
  const order = orderOf(s);
  const m = [...mazoPara(order.length).cartas];
  for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
  const manos = {};
  order.forEach((u, k) => { manos[u] = ordenar(m.slice(k * s.hand, (k + 1) * s.hand)); });
  const abre = s.abre && order.includes(s.abre) ? s.abre : order[Math.floor(azar() * order.length)];
  return { manos, abre };
}

export function startPlay(s, uid, abre) {
  if (!s || s.phase !== 'deal' || s.dealer !== uid || !orderOf(s).includes(abre)) return undefined;
  return { ...s, phase: 'play', dealer: null, abre, trickN: 0, trick: '', lead: abre, turn: abre, usadas: null, pilas: null, last: null, result: null };
}

// Jugar una carta. `mano` es la mano repartida a ese jugador (de su zona privada).
export function jugar(s, uid, c, mano) {
  if (!s || s.phase !== 'play' || s.turn !== uid) return undefined;
  const restante = manoRestante(mano, s, uid);
  if (!jugables(s, restante).includes(c)) return undefined;
  const baza = [...bazaDe(s.trick), { uid, c }];
  const usadas = { ...(s.usadas || {}), [uid]: [...lista(s.usadas?.[uid]), c].join(',') };
  if (baza.length < orderOf(s).length) return { ...s, trick: bazaATexto(baza), usadas, turn: siguienteDe(s, uid) };

  // Baza completa: el ganador se lleva su carta y las que no siguieron el palo, y abre la siguiente
  const g = ganadorDe(baza);
  const { pila, descartadas } = anadirAPila(pilaDe(s, g.uid), g.recoge);
  const pilas = { ...(s.pilas || {}), [g.uid]: pila.join(',') };
  const trickN = (s.trickN ?? 0) + 1;
  const last = { trick: bazaATexto(baza), winner: g.uid, c: g.c, recoge: g.recoge.join(','), anuladas: descartadas.join(','), why: porQue(g), num: trickN };
  const st = { ...s, trick: '', usadas, pilas, last, trickN, lead: g.uid, turn: g.uid };
  return trickN >= s.hand ? finishRound(st) : st;
}

// Ganadores al final: los que no pasan de 40, de más a menos puntos; si hay empate en cabeza, esos
// quedan eliminados y se mira la siguiente puntuación (puede que no gane nadie).
// Si todos pasan de 40 en la misma ronda, se hace lo mismo con todos.
export function ganadoresDe(order, score) {
  const vivos = order.filter((u) => score[u] <= LIMITE);
  const cand = vivos.length ? vivos : order;
  const grupos = {};
  for (const u of cand) (grupos[score[u]] ||= []).push(u);
  const puntos = Object.keys(grupos).map(Number).sort((a, b) => b - a);
  const solo = puntos.find((p) => grupos[p].length === 1);
  return solo === undefined ? [] : grupos[solo];
}

function finishRound(s) {
  const order = orderOf(s);
  const score = { ...(s.score || {}) };
  const ronda = {};
  for (const u of order) {
    ronda[u] = sumaPila(pilaDe(s, u));
    score[u] = Math.max(0, (score[u] || 0) + ronda[u]);
  }
  const result = { rk: roundKey(s), ronda };
  const history = { ...(s.history || {}), [`r${s.round}`]: ronda };
  const base = { ...s, score, result, history, turn: null, lead: null };
  if (!order.some((u) => score[u] > LIMITE)) return { ...base, phase: 'roundEnd', winners: null };
  return { ...base, phase: 'gameEnd', winners: ganadoresDe(order, score).join(',') || null };
}

export function nextRound(s, players) {
  if (!s || s.phase !== 'roundEnd') return undefined;
  return setupRound(s, players, (s.round || 1) + 1);
}

export const EN_RONDA = ['deal', 'play'];

// Si sale (o expulsan) a alguien que juega la ronda, la ronda se reparte de nuevo sin él
// (las pilas de la ronda a medias no cuentan). Con menos de 3 jugadores, vuelta a la sala.
export function afterPlayerLeft(s, players, uid) {
  if (!s || !EN_RONDA.includes(s.phase) || !orderOf(s).includes(uid)) return null;
  return setupRound(s, players, s.round || 1, (s.retry || 0) + 1);
}

// Clasificación: de más a menos puntos, con los que pasan de 40 al final
export function clasificacion(s) {
  const k = (p) => (p > LIMITE ? -1000 + p : p);
  return orderOf(s).map((u) => ({ uid: u, puntos: s.score?.[u] || 0 })).sort((a, b) => k(b.puntos) - k(a.puntos));
}

export function repetirRonda(s, players) {
  if (!s || !EN_RONDA.includes(s.phase)) return undefined;
  return setupRound(s, players, s.round || 1, (s.retry || 0) + 1);
}
