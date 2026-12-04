// Reglas de Skull King (Grandpa Beck's Games) como funciones puras sobre el estado de la sala.
// Cada función devuelve el estado nuevo, o undefined si la acción no vale en ese momento
// (así sirven directamente como función de una transacción).
//
// Información oculta: las manos no están en el estado. Quien reparte (state.dealer) escribe a cada
// jugador en secrets/{sala}/{uid} = { key, mano: 'v3,n14,P2,…', resto? }. `resto` son las cartas no
// repartidas (solo con «Habilidades de piratas», para Bendt y Juanita Jade). Al jugar, la carta pasa
// al estado (`trick`) y a las jugadas de ese jugador (`usadas`); lo que le queda es mano − usadas.
// Las apuestas sí van en el estado (`pujas`), pero la app no las enseña hasta que han apostado todos
// (igual que los votos de Secret Hitler).

export const DEFAULT_SETTINGS = {
  puntuacion: 'calavera', reparto: 'normal', ayuda: true,
  kraken: false, ballena: false, botin: false, habilidades: false,
};
export const MIN_JUGADORES = 3;
export const MAX_JUGADORES = 8;

// ---------- cartas ----------
// Palo: v (verde, loro), a (amarillo, cofre), l (lila, mapa), n (negro, Jolly Roger = triunfo), del 1 al 14.
// Especiales: P1–P5 piratas, T Tigresa (en la baza: Tp como pirata, Th como huida), K Rey Calavera,
// S1–S2 sirenas, H1–H5 huidas, B1–B2 botín, X Kraken, W Ballena Blanca.

export const PALOS = {
  v: { nombre: 'Loro', color: 'verde', icono: '🦜', hex: '#2f9e44' },
  a: { nombre: 'Cofre del Tesoro', color: 'amarillo', icono: '💰', hex: '#d9a106' },
  l: { nombre: 'Mapa del Tesoro', color: 'lila', icono: '🗺️', hex: '#8e6bd6' },
  n: { nombre: 'Jolly Roger', color: 'negro', icono: '☠️', hex: '#25262b' },
};

export const PIRATAS = {
  P1: { nombre: 'Rosie D’Laney', habilidad: 'Elige quién abre la siguiente baza (puedes ser tú).' },
  P2: { nombre: 'Bendt el Bandido', habilidad: 'Roba 2 cartas de las no repartidas y descarta 2.' },
  P3: { nombre: 'Bribón de Roatán', habilidad: 'Apuesta 0, 10 o 20 puntos: los ganas si aciertas tu apuesta y los pierdes si fallas.' },
  P4: { nombre: 'Juanita Jade', habilidad: 'Mira en secreto las cartas que no se han repartido esta ronda.' },
  P5: { nombre: 'Harry el Gigante', habilidad: 'Cambia tu apuesta en +1 o −1, o déjala igual.' },
};

export const ESPECIALES = {
  P: { nombre: 'Pirata', icono: '⚔️', hex: '#c0392b' },
  T: { nombre: 'Tigresa', icono: '🐯', hex: '#e8590c' },
  K: { nombre: 'Rey Calavera', icono: '💀', hex: '#111' },
  S: { nombre: 'Sirena', icono: '🧜‍♀️', hex: '#0c8599' },
  H: { nombre: 'Huida', icono: '🏳️', hex: '#868e96' },
  B: { nombre: 'Botín', icono: '🪙', hex: '#b08900' },
  X: { nombre: 'Kraken', icono: '🐙', hex: '#5f3dc4' },
  W: { nombre: 'Ballena Blanca', icono: '🐋', hex: '#4dabf7' },
};

export const esPalo = (c) => /^[valn]\d+$/.test(c);
export const paloDe = (c) => (esPalo(c) ? c[0] : null);
export const numDe = (c) => (esPalo(c) ? Number(c.slice(1)) : null);
export const tipoDe = (c) => (esPalo(c) ? 'palo' : c[0]); // 'palo', P, T, K, S, H, B, X, W
export const base = (c) => (c === 'Tp' || c === 'Th' ? 'T' : c); // la Tigresa jugada vuelve a ser T
export const esPirata = (c) => tipoDe(c) === 'P' || c === 'Tp';
export const esHuida = (c) => tipoDe(c) === 'H' || c === 'Th' || tipoDe(c) === 'B';

export function nombreCarta(c) {
  if (esPalo(c)) return `${numDe(c)} ${PALOS[paloDe(c)].color}`;
  if (tipoDe(c) === 'P') return PIRATAS[c]?.nombre || 'Pirata';
  if (c === 'Tp') return 'Tigresa (pirata)';
  if (c === 'Th') return 'Tigresa (huida)';
  return ESPECIALES[tipoDe(c)]?.nombre || c;
}

export function mazoPara(cfg = {}) {
  const m = [];
  for (const p of 'valn') for (let i = 1; i <= 14; i++) m.push(`${p}${i}`);
  m.push('P1', 'P2', 'P3', 'P4', 'P5', 'T', 'K', 'S1', 'S2', 'H1', 'H2', 'H3', 'H4', 'H5');
  if (cfg.botin) m.push('B1', 'B2');
  if (cfg.kraken) m.push('X');
  if (cfg.ballena) m.push('W');
  return m;
}

// Orden de la mano en pantalla: palos (verde, amarillo, lila, negro) y luego especiales
const ORDEN_ESP = ['K', 'S', 'P', 'T', 'X', 'W', 'B', 'H'];
const peso = (c) => (esPalo(c) ? 'valn'.indexOf(paloDe(c)) * 100 + numDe(c) : 1000 + ORDEN_ESP.indexOf(tipoDe(c)) * 10 + (Number(c.slice(1)) || 0));
export const ordenar = (cs) => [...cs].sort((x, y) => peso(x) - peso(y));

// ---------- repartos ----------

export const REPARTOS = {
  normal: { nombre: 'Normal (1 → 10)', rondas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
  quilla: { nombre: 'Quilla Pareja', rondas: [2, 2, 4, 4, 6, 6, 8, 8, 10, 10] },
  pelea: { nombre: 'Evitar la Pelea', rondas: [6, 7, 8, 9, 10] },
  rapida: { nombre: 'Escaramuza Rápida', rondas: [5, 5, 5, 5, 5] },
  tablon: { nombre: 'Tablón de Borda', rondas: [10, 10, 10, 10, 10, 10, 10, 10, 10, 10] },
  huracan: { nombre: 'Huracán', rondas: [9, 9, 7, 7, 5, 5, 3, 3, 1, 1] },
  dormir: { nombre: 'Tras la Hora de Dormir', rondas: [1] },
};
export const rondasDe = (cfg) => (REPARTOS[cfg?.reparto] || REPARTOS.normal).rondas;
// Con muchos jugadores no hay cartas para todos: se repite el máximo que permite el mazo
export const maxPorJugador = (cfg, n) => Math.floor(mazoPara(cfg).length / n);
export const cartasRonda = (cfg, n, ronda) => Math.min(rondasDe(cfg)[ronda - 1], maxPorJugador(cfg, n));

// ---------- textos guardados como listas ----------

const lista = (txt) => (txt ? String(txt).split(',').filter(Boolean) : []);
export const cartas = lista;
export const orderOf = (s) => lista(s?.order);
export const bazaDe = (txt) => lista(txt).map((x) => { const [uid, c] = x.split(':'); return { uid, c }; });
const bazaATexto = (cs) => cs.map((x) => `${x.uid}:${x.c}`).join(',');

export const roundKey = (s) => `${s.gameId}-${s.round}-${s.retry ?? 0}`;
export const nameOf = (s, players, uid) => players?.[uid]?.name || s?.names?.[uid] || '¿?';
export const winnersOf = (s) => lista(s?.winners);
const siguienteDe = (s, uid) => { const o = orderOf(s); return o[(o.indexOf(uid) + 1) % o.length]; };

export function manoRestante(mano, s, uid) {
  const jugadas = new Set(lista(s?.usadas?.[uid]));
  return ordenar((Array.isArray(mano) ? mano : lista(mano)).filter((c) => !jugadas.has(c)));
}

// ---------- quién se lleva la baza ----------

// Palo que hay que seguir: el de la primera carta numerada, salvo que antes haya salido un personaje
// (pirata, Tigresa pirata, Rey Calavera, sirena, Kraken, Ballena): entonces no hay palo.
// Las huidas, la Tigresa como huida y el botín dejan que el siguiente marque el palo.
export function paloSalida(baza) {
  for (const { c } of baza) {
    if (esHuida(c)) continue;
    return esPalo(c) ? paloDe(c) : null;
  }
  return null;
}

// Ganador sin bestias: { uid, c, por } o null. `por`: 'sirena-rey', 'rey', 'pirata', 'sirena', 'triunfo', 'palo', 'huidas'
function ganadorNormal(baza) {
  if (!baza.length) return null;
  const primera = (f) => baza.find((x) => f(x.c));
  const alta = (xs) => xs.reduce((m, x) => (numDe(x.c) > numDe(m.c) ? x : m));
  const sirena = primera((c) => tipoDe(c) === 'S');
  const rey = primera((c) => c === 'K');
  if (rey && sirena) return { ...sirena, por: 'sirena-rey' };
  if (rey) return { ...rey, por: 'rey' };
  const pirata = primera(esPirata);
  if (pirata) return { ...pirata, por: 'pirata' };
  if (sirena) return { ...sirena, por: 'sirena' };
  const negras = baza.filter((x) => paloDe(x.c) === 'n');
  if (negras.length) return { ...alta(negras), por: 'triunfo' };
  const p = paloSalida(baza);
  if (p) return { ...alta(baza.filter((x) => paloDe(x.c) === p)), por: 'palo' };
  return { ...baza[0], por: 'huidas' };
}

// Resultado de una baza (completa o a medias, para la ayuda):
// { uid|null, c, por, abre, destruida, bestia } — `abre`: quién abre la siguiente.
export function ganadorDe(baza) {
  if (!baza.length) return null;
  const iX = baza.findIndex((x) => x.c === 'X');
  const iW = baza.findIndex((x) => x.c === 'W');
  // Si salen las dos, gana la batalla la que se jugó después
  const bestia = iX >= 0 && iW >= 0 ? (iX > iW ? 'X' : 'W') : iX >= 0 ? 'X' : iW >= 0 ? 'W' : null;
  if (bestia === 'X') {
    const resto = baza.filter((x) => x.c !== 'X' && x.c !== 'W');
    const habria = ganadorNormal(resto);
    return { uid: null, c: 'X', por: 'kraken', destruida: true, bestia, abre: habria?.uid || baza[iX].uid, habria: habria?.uid || null };
  }
  if (bestia === 'W') {
    const nums = baza.filter((x) => esPalo(x.c));
    if (!nums.length) return { uid: null, c: 'W', por: 'ballena-vacia', destruida: true, bestia, abre: baza[iW].uid };
    const g = nums.reduce((m, x) => (numDe(x.c) > numDe(m.c) ? x : m));
    return { uid: g.uid, c: g.c, por: 'ballena', destruida: false, bestia, abre: g.uid };
  }
  const g = ganadorNormal(baza);
  return { ...g, destruida: false, bestia: null, abre: g.uid };
}

// Bonificaciones de una baza ganada: 14 capturados y personajes capturados
export function bonusDe(baza, g) {
  if (!g?.uid) return { puntos: 0, motivos: [] };
  const motivos = [];
  for (const { c } of baza) {
    if (numDe(c) === 14) motivos.push(paloDe(c) === 'n' ? ['14 negro', 20] : [`14 ${PALOS[paloDe(c)].color}`, 10]);
  }
  if (!g.bestia) {
    if (g.por === 'pirata') baza.filter((x) => tipoDe(x.c) === 'S').forEach(() => motivos.push(['Sirena capturada por un pirata', 20]));
    if (g.por === 'rey') baza.filter((x) => esPirata(x.c)).forEach(() => motivos.push(['Pirata capturado por el Rey Calavera', 30]));
    if (g.por === 'sirena-rey') motivos.push(['Rey Calavera capturado por una sirena', 40]);
  }
  return { puntos: motivos.reduce((t, [, p]) => t + p, 0), motivos };
}

// Alianzas de botín: quien jugó un botín se alía con quien se lleva la baza (si no es él mismo)
export function alianzasDe(baza, g) {
  if (!g?.uid || g.bestia) return [];
  return baza.filter((x) => tipoDe(x.c) === 'B' && x.uid !== g.uid).map((x) => [x.uid, g.uid]);
}

const POR = {
  'sirena-rey': 'La sirena atrae al Rey Calavera: gana la sirena.',
  rey: 'El Rey Calavera gana a todos los piratas y a todas las cartas numeradas.',
  pirata: 'Los piratas ganan a sirenas y cartas numeradas (si hay varios, el primero).',
  sirena: 'La sirena gana a todas las cartas numeradas (si hay dos, la primera).',
  triunfo: 'El negro (Jolly Roger) es triunfo: gana la negra más alta.',
  palo: 'Gana la carta más alta del palo de salida.',
  huidas: 'Todas son huidas: gana la primera carta jugada.',
  kraken: 'El Kraken se lo traga todo: nadie gana la baza.',
  ballena: 'La Ballena Blanca destruye las especiales y gana el número más alto, sea del palo que sea.',
  'ballena-vacia': 'La Ballena Blanca destruye las especiales y no hay números: nadie gana la baza.',
};
export const porQue = (g) => (g ? POR[g.por] || '' : '');

// ---------- qué se puede jugar ----------
// Las especiales se pueden jugar siempre. Si hay palo de salida y tienes cartas de ese palo,
// las numeradas que juegues tienen que ser de ese palo.
export function jugables(s, restante) {
  const p = paloSalida(bazaDe(s?.trick));
  if (!p || !restante.some((c) => paloDe(c) === p)) return [...restante];
  return restante.filter((c) => !esPalo(c) || paloDe(c) === p);
}

// ---------- puntuación ----------
// puntuacion: 'calavera' (clásica), 'bribon' o 'canon' (Bribón con Bola de Cañón / Metralla)
export function puntosRonda({ puntuacion, puja, bazas, cartasRonda: n, bonus = 0, canon = false, roatan = 0 }) {
  const dif = Math.abs(puja - bazas);
  const acierta = dif === 0;
  const extra = roatan ? (acierta ? roatan : -roatan) : 0;
  if (puntuacion === 'bribon' || puntuacion === 'canon') {
    if (canon) return { base: acierta ? 15 * n : 0, bonus: acierta ? bonus : 0, extra, acierta, dif };
    const f = acierta ? 1 : dif === 1 ? 0.5 : 0;
    return { base: 10 * n * f, bonus: Math.floor(bonus * f), extra, acierta, dif };
  }
  if (puja === 0) return { base: acierta ? 10 * n : -10 * n, bonus: acierta ? bonus : 0, extra, acierta, dif };
  return { base: acierta ? 20 * puja : -10 * dif, bonus: acierta ? bonus : 0, extra, acierta, dif };
}

// ---------- partida ----------

export function seated(players) {
  return Object.entries(players || {})
    .filter(([, p]) => p?.team)
    .map(([uid, p]) => ({ uid, ...p }))
    .sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0) || a.uid.localeCompare(b.uid));
}

const LIMPIAR = {
  pujas: null, canon: null, trick: '', usadas: null, tricks: null, last: null, bonus: null, motivos: null,
  alianzas: null, roatan: null, harry: null, hab: null, robadas: null, turn: null, lead: null, result: null, trickN: 0,
};

export function setupRound(s, players, round, retry = 0) {
  const list = seated(players);
  if (list.length < MIN_JUGADORES) return { phase: 'lobby' };
  const n = list.length;
  const names = { ...(s.names || {}) };
  const score = { ...(s.score || {}) };
  for (const p of list) { names[p.uid] = p.name || names[p.uid] || ''; score[p.uid] = score[p.uid] || 0; }
  const order = list.map((p) => p.uid);
  return {
    ...LIMPIAR,
    phase: 'deal',
    gameId: s.gameId,
    cfg: s.cfg,
    round,
    rondas: rondasDe(s.cfg).length,
    retry,
    dealer: null,
    order: order.join(','),
    // Reparte por turnos: abre la ronda el jugador a la izquierda de quien reparte
    abre: order[(round - 1) % n],
    names,
    score,
    hand: cartasRonda(s.cfg, n, round),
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

// Baraja y reparte: { manos: { uid: [cartas…] }, resto: [no repartidas] }
export function repartir(s, azar = Math.random) {
  const order = orderOf(s);
  const m = mazoPara(s.cfg);
  for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
  const manos = {};
  order.forEach((u, k) => { manos[u] = ordenar(m.slice(k * s.hand, (k + 1) * s.hand)); });
  return { manos, resto: m.slice(order.length * s.hand) };
}

// Tras escribir las manos, quien reparte pasa a las apuestas
export function startBid(s, uid) {
  if (!s || s.phase !== 'deal' || s.dealer !== uid) return undefined;
  return { ...s, phase: 'bid', dealer: null, pujas: null };
}

// Apuesta oculta: se puede cambiar hasta que apuesta el último. Entonces se revelan todas.
export function pujar(s, uid, n) {
  if (!s || s.phase !== 'bid' || !orderOf(s).includes(uid) || !Number.isInteger(n) || n < 0 || n > s.hand) return undefined;
  const pujas = { ...(s.pujas || {}), [uid]: n };
  if (!orderOf(s).every((u) => pujas[u] !== undefined)) return { ...s, pujas };
  if (s.cfg?.puntuacion === 'canon') return { ...s, pujas, phase: 'canon', canon: null };
  return empezarBazas({ ...s, pujas });
}

// Bribón con cañón: tras ver las apuestas, cada uno elige Metralla ('m') o Bola de Cañón ('c') en secreto
export function elegirCanon(s, uid, v) {
  if (!s || s.phase !== 'canon' || !orderOf(s).includes(uid) || !['m', 'c'].includes(v)) return undefined;
  const canon = { ...(s.canon || {}), [uid]: v };
  if (!orderOf(s).every((u) => canon[u])) return { ...s, canon };
  return empezarBazas({ ...s, canon });
}

function empezarBazas(s) {
  const tricks = Object.fromEntries(orderOf(s).map((u) => [u, 0]));
  return { ...s, phase: 'play', trickN: 0, trick: '', lead: s.abre, turn: s.abre, tricks, usadas: null, last: null };
}

// Jugar una carta. `mano` es la mano repartida a ese jugador. La Tigresa se juega como 'Tp' o 'Th'.
export function jugar(s, uid, c, mano) {
  if (!s || s.phase !== 'play' || s.turn !== uid || s.hab) return undefined;
  const restante = manoRestante(mano, s, uid);
  if (!jugables(s, restante).includes(base(c))) return undefined;
  if (c === 'T') return undefined; // hay que decir cómo se juega
  const baza = [...bazaDe(s.trick), { uid, c }];
  const usadas = { ...(s.usadas || {}), [uid]: [...lista(s.usadas?.[uid]), base(c)].join(',') };
  if (baza.length < orderOf(s).length) return { ...s, trick: bazaATexto(baza), usadas, turn: siguienteDe(s, uid) };

  // Baza completa
  const g = ganadorDe(baza);
  const b = bonusDe(baza, g);
  const tricks = { ...(s.tricks || {}) };
  const bonus = { ...(s.bonus || {}) };
  const motivos = { ...(s.motivos || {}) };
  if (g.uid) {
    tricks[g.uid] = (tricks[g.uid] || 0) + 1;
    if (b.puntos) {
      bonus[g.uid] = (bonus[g.uid] || 0) + b.puntos;
      motivos[g.uid] = [...lista(motivos[g.uid]), ...b.motivos.map(([t, p]) => `${t} +${p}`)].join(',');
    }
  }
  const alianzas = [...lista(s.alianzas), ...alianzasDe(baza, g).map(([a, w]) => `${a}>${w}`)].join(',');
  const trickN = (s.trickN ?? 0) + 1;
  const last = {
    trick: bazaATexto(baza), winner: g.uid, c: g.c, why: porQue(g), num: trickN, abre: g.abre,
    bonus: b.puntos || null, motivo: b.motivos.map(([t, p]) => `${t} +${p}`).join(' · ') || null,
    habria: g.habria || null,
  };
  const fin = trickN >= s.hand;
  const st = { ...s, trick: '', usadas, tricks, bonus, motivos, alianzas, last, trickN, lead: g.abre, turn: g.abre };
  // Habilidad del pirata que gana la baza (solo Harry tras la última)
  const hab = s.cfg?.habilidades && g.uid && !g.bestia && /^P[1-5]$/.test(g.c) && (!fin || g.c === 'P5') ? g.c : null;
  if (hab) return { ...st, turn: null, hab: { uid: g.uid, p: hab, sig: g.abre, fin } };
  return fin ? finishRound(st) : st;
}

// Resolver la habilidad pendiente. dato: Rosie → uid del que abre; Roatán → 0/10/20; Harry → −1/0/+1;
// Bendt → nº de cartas robadas (la mano nueva la escribe el propio jugador en su zona privada); Juanita → nada.
export function resolverHab(s, uid, dato) {
  if (!s || s.phase !== 'play' || !s.hab || s.hab.uid !== uid) return undefined;
  const { p, fin } = s.hab;
  let sig = s.hab.sig;
  const st = { ...s };
  if (p === 'P1') { if (!orderOf(s).includes(dato)) return undefined; sig = dato; }
  if (p === 'P3') { if (![0, 10, 20].includes(dato)) return undefined; st.roatan = { ...(s.roatan || {}), [uid]: (s.roatan?.[uid] || 0) + dato }; }
  if (p === 'P5') {
    if (![-1, 0, 1].includes(dato)) return undefined;
    const nueva = (s.pujas?.[uid] ?? 0) + dato;
    if (nueva < 0 || nueva > s.hand) return undefined;
    st.pujas = { ...s.pujas, [uid]: nueva };
    if (dato) st.harry = { ...(s.harry || {}), [uid]: (s.harry?.[uid] || 0) + dato };
  }
  if (p === 'P2') { if (!Number.isInteger(dato) || dato < 0 || dato > 2) return undefined; st.robadas = (s.robadas || 0) + dato; }
  const out = { ...st, hab: null, lead: sig, turn: sig, last: s.last ? { ...s.last, abre: sig, hab: p, habDato: dato ?? null } : s.last };
  return fin ? finishRound(out) : out;
}

// Bendt: mano nueva tras robar `robadas` del resto y descartar 2 de la mano actual (lo que queda por jugar)
export function manoTrasBendt(mano, s, uid, robadas, descartes) {
  const actual = [...manoRestante(mano, s, uid), ...robadas];
  if (descartes.length !== Math.min(2, actual.length) || descartes.some((c) => !actual.includes(c))) return null;
  const quitar = new Set(descartes);
  // Se conservan las ya jugadas (para que mano − usadas siga cuadrando)
  const repartida = Array.isArray(mano) ? mano : lista(mano);
  return ordenar([...repartida, ...robadas].filter((c) => !quitar.has(c)));
}

function finishRound(s) {
  const order = orderOf(s);
  const cfg = s.cfg || {};
  // Botín: +20 a cada aliado si los dos aciertan
  const exacta = (u) => (s.pujas?.[u] ?? -1) === (s.tricks?.[u] || 0);
  const bonus = { ...(s.bonus || {}) };
  const motivos = { ...(s.motivos || {}) };
  for (const par of lista(s.alianzas)) {
    const [a, w] = par.split('>');
    if (exacta(a) && exacta(w)) for (const u of [a, w]) {
      bonus[u] = (bonus[u] || 0) + 20;
      motivos[u] = [...lista(motivos[u]), 'Botín +20'].join(',');
    }
  }
  const score = { ...(s.score || {}) };
  const res = {};
  for (const u of order) {
    const r = puntosRonda({
      puntuacion: cfg.puntuacion, puja: s.pujas?.[u] ?? 0, bazas: s.tricks?.[u] || 0, cartasRonda: s.hand,
      bonus: bonus[u] || 0, canon: s.canon?.[u] === 'c', roatan: s.roatan?.[u] || 0,
    });
    const total = r.base + r.bonus + r.extra;
    score[u] = (score[u] || 0) + total;
    res[u] = { puja: s.pujas?.[u] ?? 0, bazas: s.tricks?.[u] || 0, base: r.base, bonus: r.bonus, extra: r.extra, total, canon: s.canon?.[u] || null };
  }
  const result = { rk: roundKey(s), hand: s.hand, res };
  const history = { ...(s.history || {}), [`r${s.round}`]: Object.fromEntries(order.map((u) => [u, res[u].total])) };
  const st = { ...s, bonus, motivos, score, result, history, turn: null, lead: null };
  if ((s.round || 1) < (s.rondas || rondasDe(cfg).length)) return { ...st, phase: 'roundEnd', winners: null };
  const max = Math.max(...order.map((u) => score[u]));
  return { ...st, phase: 'gameEnd', winners: order.filter((u) => score[u] === max).join(',') };
}

export function nextRound(s, players) {
  if (!s || s.phase !== 'roundEnd') return undefined;
  return setupRound(s, players, (s.round || 1) + 1);
}

export const EN_RONDA = ['deal', 'bid', 'canon', 'play'];

// Si sale (o expulsan) a alguien en plena ronda, la ronda se reparte de nuevo sin él.
export function afterPlayerLeft(s, players, uid) {
  if (!s || !EN_RONDA.includes(s.phase) || !orderOf(s).includes(uid)) return null;
  return setupRound(s, players, s.round || 1, (s.retry || 0) + 1);
}

export function repetirRonda(s, players) {
  if (!s || !EN_RONDA.includes(s.phase)) return undefined;
  return setupRound(s, players, s.round || 1, (s.retry || 0) + 1);
}

// Clasificación (más puntos, mejor)
export function clasificacion(s) {
  return orderOf(s).map((u) => ({ uid: u, puntos: s.score?.[u] || 0 })).sort((a, b) => b.puntos - a.puntos);
}
