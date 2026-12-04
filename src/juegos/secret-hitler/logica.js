// Reglas de Secret Hitler como funciones puras sobre el estado de la sala.
// Cada función devuelve el estado nuevo, o undefined si la acción no vale en ese momento
// (así sirven directamente como función de una transacción).
//
// Información oculta: ni los roles ni el mazo están en el estado. Los guarda el «máster»
// (state.dealer = state.authority): la tele si hay una activa o, si no, el primer móvil.
// El máster escribe a cada jugador su carta en secrets/{sala}/{uid}/carta, al presidente sus
// 3 políticas (…/mano), al canciller las 2 que le pasa el presidente, el resultado de «Prever»
// (…/ver) y de «Investigar» (…/inv). Lo que tiene que saber toda la mesa (si el canciller es
// Hitler, la política del caos, si el ejecutado era Hitler) lo publica en
// rooms/{sala}/public/{gameId}/r{n}, y cualquier móvil lo aplica al estado (resolver).
//
// Peticiones al máster: state.pide = { n, tipo, … }. n crece con cada petición.

export const MIN_JUGADORES = 5;
export const MAX_JUGADORES = 10;
export const LIB_TOTAL = 6;
export const FAS_TOTAL = 11;
export const TOTAL = LIB_TOTAL + FAS_TOTAL;
export const LIB_GANA = 5;
export const FAS_GANA = 6;
export const VETO_DESDE = 5;
export const HITLER_DESDE = 3;
export const DEFAULT_SETTINGS = {};

// Fascistas además de Hitler
export const FASCISTAS = { 5: 1, 6: 1, 7: 2, 8: 2, 9: 3, 10: 3 };

// Poderes del tablero fascista (al aprobar la política fascista n.º k)
export const TABLEROS = {
  pequeno: { 3: 'ver', 4: 'ejecutar', 5: 'ejecutar' },
  mediano: { 2: 'investigar', 3: 'especial', 4: 'ejecutar', 5: 'ejecutar' },
  grande: { 1: 'investigar', 2: 'investigar', 3: 'especial', 4: 'ejecutar', 5: 'ejecutar' },
};
export const tableroDe = (n) => (n <= 6 ? 'pequeno' : n <= 8 ? 'mediano' : 'grande');
export const poderesDe = (n) => TABLEROS[tableroDe(n)];

export const PODERES = {
  ver: { icono: '👁', nombre: 'Prever políticas', texto: 'El presidente mira las 3 políticas de arriba del mazo.' },
  investigar: { icono: '🔍', nombre: 'Investigar lealtad', texto: 'El presidente ve el partido de un jugador.' },
  especial: { icono: '🗳', nombre: 'Elecciones especiales', texto: 'El presidente elige al siguiente candidato a presidente.' },
  ejecutar: { icono: '🔫', nombre: 'Ejecución', texto: 'El presidente ejecuta a un jugador.' },
};

// ---------- listas guardadas como texto ----------

const lista = (txt) => (txt ? String(txt).split(',').filter(Boolean) : []);
export const orderOf = (s) => lista(s?.order);
export const muertosDe = (s) => lista(s?.muertos);
export const investigadosDe = (s) => lista(s?.investigados);
export const vivos = (s) => orderOf(s).filter((u) => !muertosDe(s).includes(u));
export const vivo = (s, uid) => vivos(s).includes(uid);
export const nameOf = (s, players, uid) => players?.[uid]?.name || s?.names?.[uid] || '¿?';
const add = (txt, x) => [...lista(txt), x].join(',');

// Historial de gobiernos: «p.c.R» con los índices en el orden de la mesa y el resultado
// (L/F aprobada, X rechazado, V veto, H Hitler canciller, C caos L/F en «c.L»)
export const histDe = (s) => (s?.hist ? String(s.hist).split(';').filter(Boolean) : []);
const anotar = (s, entrada) => [...histDe(s), entrada].join(';');
const idx = (s, uid) => orderOf(s).indexOf(uid);

export const EN_PARTIDA = ['reparto', 'nominar', 'votar', 'gobierno', 'legPres', 'legCanc', 'veto', 'caos', 'poder', 'ejecutando'];

export function seated(players) {
  return Object.entries(players || {})
    .filter(([, p]) => p?.team)
    .map(([uid, p]) => ({ uid, ...p }))
    .sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0) || a.uid.localeCompare(b.uid));
}

// ---------- partida ----------

export function startGame(players, settings, azar = Math.random) {
  const list = seated(players);
  const n = list.length;
  if (n < MIN_JUGADORES || n > MAX_JUGADORES) return undefined;
  const names = {};
  for (const p of list) names[p.uid] = p.name || '';
  const pres = list[Math.floor(azar() * n)].uid;
  return {
    phase: 'reparto',
    gameId: Math.random().toString(36).slice(2, 8),
    cfg: { ...DEFAULT_SETTINGS, ...(settings || {}) },
    order: list.map((p) => p.uid).join(','),
    names,
    n,
    lib: 0,
    fas: 0,
    tracker: 0,
    mazo: TOTAL,
    desc: 0,
    pres,
    turno: pres,
    canc: null,
    ultimoPres: null,
    ultimoCanc: null,
    muertos: '',
    investigados: '',
    pide: { n: 0, tipo: 'reparto' },
    dealer: null,
    authority: null,
    intento: 0,
  };
}

// Un móvil propone al máster: la tele (masterUid) o él mismo. La transacción garantiza que solo uno.
export function claimMaster(s, uid, masterUid = uid) {
  if (!s || s.phase !== 'reparto' || s.dealer || !orderOf(s).includes(uid)) return undefined;
  return { ...s, dealer: masterUid, authority: masterUid, intento: (s.intento || 0) + 1 };
}

// La tele elegida como máster no responde: un móvil se queda el papel (solo antes de repartir)
export function tomarMaster(s, uid, anterior) {
  if (!s || s.phase !== 'reparto' || !s.dealer || s.dealer !== anterior || s.dealer === uid || !orderOf(s).includes(uid)) return undefined;
  return { ...s, dealer: uid, authority: uid, intento: (s.intento || 0) + 1 };
}

// ---------- rondas ----------

export function siguienteVivo(s, uid) {
  const o = orderOf(s);
  const muertos = muertosDe(s);
  const i = o.indexOf(uid);
  for (let k = 1; k <= o.length; k++) {
    const u = o[(i + k + o.length) % o.length];
    if (!muertos.includes(u)) return u;
  }
  return uid;
}

// Quién puede ser canciller: vivo, no el presidente y no el último gobierno elegido
// (con 5 jugadores vivos o menos, el último presidente sí puede)
export function elegibles(s) {
  const v = vivos(s);
  return v.filter((u) => u !== s.pres && u !== s.ultimoCanc && !(v.length > 5 && u === s.ultimoPres));
}

const limpiarRonda = { canc: null, votos: null, poder: null, objetivo: null, vetoRechazado: null, descPres: null };

// Nueva ronda: la presidencia pasa al siguiente vivo, o al elegido en unas elecciones especiales
// (después, el turno sigue desde quien las convocó)
export function nuevaRonda(s, especial = null) {
  if (especial) return { ...s, ...limpiarRonda, phase: 'nominar', pres: especial, especial: true };
  const turno = siguienteVivo(s, s.turno);
  return { ...s, ...limpiarRonda, phase: 'nominar', pres: turno, turno, especial: null };
}

const pedir = (s, tipo, extra = {}) => ({ n: (s.pide?.n ?? 0) + 1, tipo, ...extra });

// ---------- elecciones ----------

export function nominar(s, uid, canc) {
  if (!s || s.phase !== 'nominar' || uid !== s.pres || !elegibles(s).includes(canc)) return undefined;
  return { ...s, phase: 'votar', canc, votos: null, voto: null, ejecutado: null };
}

// ¡Ja! (true) o ¡Nein! (false). Se puede cambiar hasta que vota el último; entonces se revela.
export function votar(s, uid, ja) {
  if (!s || s.phase !== 'votar' || !vivo(s, uid)) return undefined;
  const votos = { ...(s.votos || {}), [uid]: ja ? 'ja' : 'nein' };
  const v = vivos(s);
  if (!v.every((u) => votos[u])) return { ...s, votos };
  const jas = v.filter((u) => votos[u] === 'ja');
  const neins = v.filter((u) => votos[u] === 'nein');
  const aprobado = jas.length > v.length / 2;
  const voto = { pres: s.pres, canc: s.canc, ja: jas.join(','), nein: neins.join(','), ok: aprobado };
  if (aprobado) {
    return {
      ...s, votos: null, voto, phase: 'gobierno', tracker: 0, ultimoPres: s.pres, ultimoCanc: s.canc,
      pide: pedir(s, 'gobierno', { hitler: s.fas >= HITLER_DESDE }),
    };
  }
  const st = { ...s, votos: null, voto, tracker: (s.tracker || 0) + 1, hist: anotar(s, `${idx(s, s.pres)}.${idx(s, s.canc)}.X`) };
  if (st.tracker >= 3) return caos(st);
  return nuevaRonda(st);
}

// Tres gobiernos fallidos seguidos: se aprueba la política de arriba del mazo
function caos(s) {
  return { ...s, ...limpiarRonda, phase: 'caos', tracker: 3, pide: pedir(s, 'caos') };
}

// ---------- respuestas del máster (publicadas en rooms/{sala}/public/{gameId}/r{n}) ----------

export function resolver(s, n, valor) {
  if (!s || s.pide?.n !== n || valor == null) return undefined;
  const t = s.pide.tipo;
  if (t === 'reparto' && s.phase === 'reparto') return { ...s, phase: 'nominar' };
  if (t === 'gobierno' && s.phase === 'gobierno') {
    if (valor === 'H') return fin({ ...s, hist: anotar(s, `${idx(s, s.pres)}.${idx(s, s.canc)}.H`) }, 'fascistas', 'hitlerCanciller');
    return { ...s, phase: 'legPres', mazo: s.mazo - 3 };
  }
  if (t === 'caos' && s.phase === 'caos' && (valor === 'L' || valor === 'F')) {
    const st = { ...s, mazo: s.mazo - 1, ultimoPres: null, ultimoCanc: null, hist: anotar(s, `c.${valor}`) };
    return aprobarPolitica(st, valor, true);
  }
  if (t === 'ejecutar' && s.phase === 'ejecutando') {
    if (valor === 'H') return fin({ ...s, muertos: add(s.muertos, s.pide.obj) }, 'liberales', 'hitlerEjecutado');
    return nuevaRonda({ ...s, muertos: add(s.muertos, s.pide.obj), ejecutado: s.pide.obj });
  }
  return undefined;
}

// Lo que el máster debe responder en público para que la partida avance
export const esperaRespuesta = (s) => !!s?.pide && (
  (s.pide.tipo === 'reparto' && s.phase === 'reparto')
  || (s.pide.tipo === 'gobierno' && s.phase === 'gobierno')
  || (s.pide.tipo === 'caos' && s.phase === 'caos')
  || (s.pide.tipo === 'ejecutar' && s.phase === 'ejecutando'));

// ---------- sesión legislativa ----------

// El presidente descarta una de sus 3 políticas (por su posición; el máster sabe cuál es)
export function descartarPres(s, uid, i) {
  if (!s || s.phase !== 'legPres' || uid !== s.pres || ![0, 1, 2].includes(i)) return undefined;
  return { ...s, phase: 'legCanc', desc: (s.desc || 0) + 1, descPres: i, pide: pedir(s, 'canciller', { i }) };
}

// El canciller aprueba una de las 2 (su móvil sabe de qué tipo es)
export function aprobar(s, uid, tipo) {
  if (!s || s.phase !== 'legCanc' || uid !== s.canc || s.pide?.tipo !== 'canciller' || !['L', 'F'].includes(tipo)) return undefined;
  const st = { ...s, desc: (s.desc || 0) + 1, hist: anotar(s, `${idx(s, s.pres)}.${idx(s, s.canc)}.${tipo}`) };
  return aprobarPolitica(st, tipo, false);
}

// Derecho a veto (desde la 5.ª política fascista): el canciller lo propone…
export function pedirVeto(s, uid) {
  if (!s || s.phase !== 'legCanc' || uid !== s.canc || s.fas < VETO_DESDE || s.vetoRechazado) return undefined;
  return { ...s, phase: 'veto' };
}

// …y el presidente lo acepta (se descartan las dos y avanza el contador) o no (el canciller elige)
export function responderVeto(s, uid, si) {
  if (!s || s.phase !== 'veto' || uid !== s.pres) return undefined;
  if (!si) return { ...s, phase: 'legCanc', vetoRechazado: true };
  const st = rebarajar({
    ...s, desc: (s.desc || 0) + 2, tracker: (s.tracker || 0) + 1, vetos: (s.vetos || 0) + 1,
    hist: anotar(s, `${idx(s, s.pres)}.${idx(s, s.canc)}.V`), ultimaPolitica: null,
  });
  if (st.tracker >= 3) return caos(st);
  return nuevaRonda(st);
}

// Si quedan menos de 3 políticas en el mazo, se baraja con los descartes
function rebarajar(s) {
  if (s.mazo >= 3) return { ...s, barajado: false };
  return { ...s, mazo: TOTAL - s.lib - s.fas, desc: 0, barajado: true };
}

function aprobarPolitica(s0, tipo, porCaos) {
  const s = rebarajar({
    ...s0,
    lib: s0.lib + (tipo === 'L' ? 1 : 0),
    fas: s0.fas + (tipo === 'F' ? 1 : 0),
    tracker: 0,
    ultimaPolitica: { tipo, caos: porCaos },
  });
  if (s.lib >= LIB_GANA) return fin(s, 'liberales', 'politicas');
  if (s.fas >= FAS_GANA) return fin(s, 'fascistas', 'politicas');
  const poder = !porCaos && tipo === 'F' ? poderesDe(s.n)[s.fas] : null;
  if (!poder) return nuevaRonda(s);
  const st = { ...s, ...limpiarRonda, canc: s.canc, phase: 'poder', poder };
  return poder === 'ver' ? { ...st, pide: pedir(s, 'ver') } : st;
}

// ---------- acción ejecutiva (solo el presidente) ----------

export function puedeSer(s, uid, obj) {
  if (!s || s.phase !== 'poder' || uid !== s.pres || obj === uid || !vivo(s, obj)) return false;
  if (s.poder === 'investigar') return !investigadosDe(s).includes(obj);
  return ['especial', 'ejecutar'].includes(s.poder);
}

export function investigar(s, uid, obj) {
  if (s?.poder !== 'investigar' || s.objetivo || !puedeSer(s, uid, obj)) return undefined;
  return { ...s, objetivo: obj, investigados: add(s.investigados, obj), pide: pedir(s, 'investigar', { obj }) };
}

export function especial(s, uid, obj) {
  if (s?.poder !== 'especial' || !puedeSer(s, uid, obj)) return undefined;
  return nuevaRonda({ ...s, ultimoEspecial: obj }, obj);
}

export function ejecutar(s, uid, obj) {
  if (s?.poder !== 'ejecutar' || !puedeSer(s, uid, obj)) return undefined;
  return { ...s, phase: 'ejecutando', objetivo: obj, pide: pedir(s, 'ejecutar', { obj }) };
}

// Tras ver las 3 políticas o el partido investigado, el presidente pulsa «Hecho»
export function terminarPoder(s, uid) {
  if (!s || s.phase !== 'poder' || uid !== s.pres) return undefined;
  if (s.poder === 'ver' && s.pide?.tipo === 'ver') return nuevaRonda(s);
  if (s.poder === 'investigar' && s.objetivo && s.pide?.tipo === 'investigar') return nuevaRonda(s);
  return undefined;
}

// ---------- final ----------

function fin(s, ganador, motivo) {
  return { ...s, ...limpiarRonda, canc: s.canc, phase: 'gameEnd', ganador, motivo };
}

// Si sale (o expulsan) a alguien, la partida no puede seguir: se anula y se desvelan los roles
export function afterPlayerLeft(s, players, uid) {
  if (!s || !EN_PARTIDA.includes(s.phase) || !orderOf(s).includes(uid)) return null;
  return { ...fin(s, null, 'abandono'), abandono: uid };
}
