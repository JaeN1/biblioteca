// Reglas de Seas of Strife (versión «Strife» del autor) como funciones puras sobre el estado de la sala.
// Cada función devuelve el estado nuevo, o undefined si la acción no vale en ese momento
// (así sirven directamente como función de una transacción).
//
// Información oculta: las manos no están en el estado. Quien reparte (state.dealer) escribe a cada
// jugador su mano en secrets/{sala}/{uid} = { key, mano: '0,12,47,…' }. Al jugar, la carta pasa al
// estado (`trick`) y a la lista de cartas jugadas de ese jugador (`usadas`); lo que le queda en la mano
// es su mano repartida menos sus cartas jugadas.

export const DEFAULT_SETTINGS = { ayuda: true };
export const MIN_JUGADORES = 3;
export const MAX_JUGADORES = 6;

// ---------- cartas ----------

export const PALOS = [
  { id: 0, nombre: 'Calma chicha', color: 'naranja', icono: '⛵', min: 0, max: 10, hex: '#f59e0b' },
  { id: 1, nombre: 'Arrecife', color: 'rojo', icono: '🪸', min: 11, max: 20, hex: '#e63946' },
  { id: 2, nombre: 'Niebla', color: 'gris', icono: '🌫️', min: 21, max: 29, hex: '#8d94a3' },
  { id: 3, nombre: 'Iceberg', color: 'azul', icono: '🧊', min: 31, max: 38, hex: '#3b82f6' },
  { id: 4, nombre: 'Rocas', color: 'verde', icono: '🪨', min: 41, max: 47, hex: '#22a35a' },
  { id: 5, nombre: 'Tormenta', color: 'morado', icono: '⛈️', min: 51, max: 56, hex: '#8b5cf6' },
  { id: 6, nombre: 'Remolino', color: 'turquesa', icono: '🌀', min: 61, max: 65, hex: '#14b8a6' },
  { id: 7, nombre: 'Kraken', color: 'granate', icono: '🐙', min: 71, max: 74, hex: '#a3243b' },
];

export const paloDe = (n) => PALOS.findIndex((p) => n >= p.min && n <= p.max);
export const esFigura = (n) => PALOS.some((p) => p.max === n);
export const tamanoPalo = (p) => PALOS[p].max - PALOS[p].min + 1;
export const rangoEnPalo = (n) => n - PALOS[paloDe(n)].min + 1; // 1 = la más baja del palo

// Mazo y primera carta según el número de jugadores.
// A 3 jugadores (reglas «Strife») se quitan naranja, rojo y gris, y abre quien tiene el 31.
export function mazoPara(n) {
  const palos = n === 3 ? [3, 4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
  const cartas = palos.flatMap((p) => Array.from({ length: tamanoPalo(p) }, (_, i) => PALOS[p].min + i));
  return { cartas, primera: n === 3 ? 31 : 0, porJugador: cartas.length / n };
}

// Puntos de penalización a los que termina la partida
export const limitePara = (n) => (n <= 4 ? 15 : n === 5 ? 12 : 10);

// ---------- textos guardados como listas ----------

const lista = (txt) => (txt ? String(txt).split(',').filter(Boolean) : []);
export const numeros = (txt) => lista(txt).map(Number);
export const orderOf = (s) => lista(s?.order);
// Baza en juego: «uid:carta,uid:carta» en el orden en que se han jugado
export const bazaDe = (txt) => lista(txt).map((x) => { const [uid, n] = x.split(':'); return { uid, n: Number(n) }; });
const bazaATexto = (cartas) => cartas.map((c) => `${c.uid}:${c.n}`).join(',');

export const roundKey = (s) => `${s.gameId}-${s.round}-${s.retry ?? 0}`;
export const nameOf = (s, players, uid) => players?.[uid]?.name || s?.names?.[uid] || '¿?';
export const winnersOf = (s) => lista(s?.winners);
export const siguienteDe = (s, uid) => { const o = orderOf(s); return o[(o.indexOf(uid) + 1) % o.length]; };

// Lo que le queda en la mano a un jugador: su mano repartida menos lo que ya ha jugado
export function manoRestante(mano, s, uid) {
  const jugadas = new Set(numeros(s?.usadas?.[uid]));
  return (Array.isArray(mano) ? mano : numeros(mano)).filter((n) => !jugadas.has(n)).sort((a, b) => a - b);
}

// ---------- quién se lleva la baza ----------
// 1. Cada Figura (la carta más alta de un palo) anula su palo: ninguna carta de ese palo puede ganar.
// 2. De los palos que quedan, el que más cartas tiene manda; si empatan varios, mandan todos ellos.
//    Gana la carta más alta de los palos que mandan.
// 3. Si todos los palos de la baza están anulados, gana la carta más alta de la baza.
export function ganadorDe(cartas) {
  if (!cartas.length) return null;
  const anulados = [...new Set(cartas.filter((c) => esFigura(c.n)).map((c) => paloDe(c.n)))].sort((a, b) => a - b);
  const cuenta = {};
  for (const c of cartas) {
    const p = paloDe(c.n);
    if (!anulados.includes(p)) cuenta[p] = (cuenta[p] || 0) + 1;
  }
  const vivos = Object.keys(cuenta).map(Number);
  if (!vivos.length) {
    const mejor = cartas.reduce((a, b) => (b.n > a.n ? b : a));
    return { uid: mejor.uid, n: mejor.n, anulados, mandan: [], cuantas: 0, todosAnulados: true };
  }
  const max = Math.max(...vivos.map((p) => cuenta[p]));
  const mandan = vivos.filter((p) => cuenta[p] === max).sort((a, b) => a - b);
  const mejor = cartas.filter((c) => mandan.includes(paloDe(c.n))).reduce((a, b) => (b.n > a.n ? b : a));
  return { uid: mejor.uid, n: mejor.n, anulados, mandan, cuantas: max, todosAnulados: false };
}

const nombrePalo = (p) => `${PALOS[p].color} (${PALOS[p].nombre.toLowerCase()})`;
const enumerar = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} y ${xs[xs.length - 1]}`);

// Explicación corta de por qué gana esa carta (para los móviles y la tele)
export function porQue(g) {
  if (!g) return '';
  const partes = [];
  if (g.anulados.length) {
    partes.push(g.anulados.length === 1
      ? `La Figura anula el ${nombrePalo(g.anulados[0])}.`
      : `Las Figuras anulan ${enumerar(g.anulados.map((p) => `el ${PALOS[p].color}`))}.`);
  }
  if (g.todosAnulados) partes.push(`Todos los palos están anulados: gana la carta más alta, el ${g.n}.`);
  else if (g.mandan.length === 1) partes.push(`Manda el ${nombrePalo(g.mandan[0])} con ${g.cuantas} ${g.cuantas === 1 ? 'carta' : 'cartas'}: gana su carta más alta, el ${g.n}.`);
  else partes.push(`Empatan ${enumerar(g.mandan.map((p) => `el ${PALOS[p].color}`))} con ${g.cuantas} ${g.cuantas === 1 ? 'carta' : 'cartas'}: gana la más alta de esos palos, el ${g.n}.`);
  return partes.join(' ');
}

// ---------- qué se puede jugar ----------
// Hay que jugar una carta de algún palo que ya esté en la baza, si se tiene. Si no, cualquiera.
// La primera baza de la ronda la abre quien tiene la primera carta (el 0, o el 31 a 3 jugadores), jugándola.
export function jugables(s, restante) {
  const baza = bazaDe(s?.trick);
  if (!baza.length) {
    if ((s?.trickN ?? 0) === 0 && restante.includes(s?.primera)) return [s.primera];
    return [...restante];
  }
  const palos = new Set(baza.map((c) => paloDe(c.n)));
  const siguen = restante.filter((n) => palos.has(paloDe(n)));
  return siguen.length ? siguen : [...restante];
}

// ---------- ronda ----------

export function seated(players) {
  return Object.entries(players || {})
    .filter(([, p]) => p?.team)
    .map(([uid, p]) => ({ uid, ...p }))
    .sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0) || a.uid.localeCompare(b.uid));
}

export function setupRound(s, players, round, retry = 0) {
  const list = seated(players);
  if (list.length < MIN_JUGADORES) return { phase: 'lobby' };
  const n = list.length;
  const { primera, porJugador } = mazoPara(n);
  const names = { ...(s.names || {}) };
  const score = { ...(s.score || {}) };
  for (const p of list) { names[p.uid] = p.name || names[p.uid] || ''; score[p.uid] = score[p.uid] || 0; }
  return {
    phase: 'deal',
    gameId: s.gameId,
    cfg: s.cfg,
    round,
    retry,
    dealer: null, // el primer móvil que lo pide reparte (claimDeal)
    order: list.map((p) => p.uid).join(','),
    names,
    score,
    limite: limitePara(n),
    primera,
    hand: porJugador,
    history: s.history || null,
    // Desempate: jugadores empatados en cabeza al terminar la partida (siguen jugando todos)
    desempate: s.desempate || null,
  };
}

export function startGame(players, settings) {
  const cfg = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  return setupRound({ gameId: Math.random().toString(36).slice(2, 8), cfg }, players, 1);
}

// Un móvil cualquiera se ofrece para repartir (la transacción garantiza que solo uno)
export function claimDeal(s, uid) {
  if (!s || s.phase !== 'deal' || s.dealer || !orderOf(s).includes(uid)) return undefined;
  return { ...s, dealer: uid };
}

// Baraja y reparte: { uid: [cartas…] } y quién tiene la primera carta
export function repartir(s, azar = Math.random) {
  const order = orderOf(s);
  const { cartas } = mazoPara(order.length);
  const m = [...cartas];
  for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
  const manos = {};
  order.forEach((u, k) => { manos[u] = m.slice(k * s.hand, (k + 1) * s.hand).sort((a, b) => a - b); });
  const abre = order.find((u) => manos[u].includes(s.primera));
  return { manos, abre };
}

// Tras escribir las manos secretas, quien reparte abre la ronda: empieza quien tiene la primera carta
export function startPlay(s, uid, abre) {
  if (!s || s.phase !== 'deal' || s.dealer !== uid || !orderOf(s).includes(abre)) return undefined;
  const tricks = Object.fromEntries(orderOf(s).map((u) => [u, 0]));
  return { ...s, phase: 'play', dealer: null, trickN: 0, trick: '', lead: abre, turn: abre, tricks, usadas: null, last: null };
}

// Jugar una carta. `mano` es la mano repartida a ese jugador (de su zona privada).
export function jugar(s, uid, n, mano) {
  if (!s || s.phase !== 'play' || s.turn !== uid) return undefined;
  const restante = manoRestante(mano, s, uid);
  if (!jugables(s, restante).includes(n)) return undefined;
  const baza = [...bazaDe(s.trick), { uid, n }];
  const usadas = { ...(s.usadas || {}), [uid]: [...numeros(s.usadas?.[uid]), n].join(',') };
  const order = orderOf(s);
  if (baza.length < order.length) return { ...s, trick: bazaATexto(baza), usadas, turn: siguienteDe(s, uid) };

  // Baza completa: se la lleva el ganador, que abre la siguiente
  const g = ganadorDe(baza);
  const tricks = { ...(s.tricks || {}), [g.uid]: (s.tricks?.[g.uid] || 0) + 1 };
  const last = { trick: bazaATexto(baza), winner: g.uid, n: g.n, why: porQue(g), num: (s.trickN ?? 0) + 1 };
  const trickN = (s.trickN ?? 0) + 1;
  const st = { ...s, trick: '', usadas, tricks, last, trickN, lead: g.uid, turn: g.uid };
  return trickN >= s.hand ? finishRound(st) : st;
}

function finishRound(s) {
  const order = orderOf(s);
  const score = { ...(s.score || {}) };
  for (const u of order) score[u] = (score[u] || 0) + (s.tricks?.[u] || 0);
  const result = { rk: roundKey(s), tricks: { ...s.tricks } };
  const history = { ...(s.history || {}), [`r${s.round}`]: result.tricks };
  const base = { ...s, score, result, history, turn: null, lead: null };
  // En una ronda de desempate solo optan a ganar los que estaban empatados (si siguen en la partida)
  const aspirantes = desempatados(s);
  const fin = aspirantes.length > 0 || order.some((u) => score[u] >= s.limite);
  if (!fin) return { ...base, phase: 'roundEnd', winners: null };
  const optan = aspirantes.length ? aspirantes : order;
  const min = Math.min(...optan.map((u) => score[u]));
  const empatados = optan.filter((u) => score[u] === min);
  // Empate en cabeza: otra ronda (la juegan todos) hasta que uno de ellos tenga menos puntos
  if (empatados.length > 1) return { ...base, phase: 'roundEnd', winners: null, desempate: empatados.join(',') };
  return { ...base, phase: 'gameEnd', winners: empatados.join(','), desempate: s.desempate || null };
}

// Empatados que siguen sentados en la partida (si se va uno, el desempate es entre los que quedan)
export const desempatados = (s) => lista(s?.desempate).filter((u) => orderOf(s).includes(u));

export function nextRound(s, players) {
  if (!s || s.phase !== 'roundEnd') return undefined;
  return setupRound(s, players, (s.round || 1) + 1);
}

export const EN_RONDA = ['deal', 'play'];

// Si sale (o expulsan) a alguien que juega la ronda, la ronda se reparte de nuevo sin él
// (las bazas de la ronda a medias no cuentan). Con menos de 3 jugadores, vuelta a la sala.
export function afterPlayerLeft(s, players, uid) {
  if (!s || !EN_RONDA.includes(s.phase) || !orderOf(s).includes(uid)) return null;
  return setupRound(s, players, s.round || 1, (s.retry || 0) + 1);
}

// Clasificación (menos puntos, mejor)
export function clasificacion(s) {
  return orderOf(s).map((u) => ({ uid: u, puntos: s.score?.[u] || 0 })).sort((a, b) => a.puntos - b.puntos);
}

// El admin vuelve a repartir la ronda en curso (p. ej. si el móvil que repartía se ha colgado)
export function repetirRonda(s, players) {
  if (!s || !EN_RONDA.includes(s.phase)) return undefined;
  return setupRound(s, players, s.round || 1, (s.retry || 0) + 1);
}
