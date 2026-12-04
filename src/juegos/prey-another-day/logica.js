// Reglas de Prey Another Day (Brett J. Gilbert & Matthew Dunstan) como funciones puras sobre el estado de la sala.
// Cada función devuelve el estado nuevo, o undefined si la acción no vale en ese momento
// (así sirven directamente como función de una transacción).
//
// Información oculta: el animal que elige cada uno NO está en el estado. Cada jugador lo guarda en su
// zona privada secrets/{sala}/{uid} = { key, carta } y marca `listos[uid]`. Al cantar un animal, el móvil
// de cada jugador que sigue escondido responde solo: «s» (lo revela: pasa a `jugada[uid]`) o «n».
// Que alguien diga «no» no desvela nada que no se sepa en la mesa: al cantar el oso, quien no lo
// revela es que no lo jugó.
//
// Fases: elegir → cantar (⇄ cazar) → … → elegir (siguiente cacería) | roundEnd | gameEnd

export const DEFAULT_SETTINGS = {};
export const MIN_JUGADORES = 2;
export const MAX_JUGADORES = 5;
export const FICHAS_PARA_GANAR = 5;
export const CACERIAS = 3;

export const ANIMALES = {
  1: { nombre: 'Oso', icono: '🐻', hex: '#8d5524' },
  2: { nombre: 'Lobo', icono: '🐺', hex: '#5c6b7a' },
  3: { nombre: 'Lince', icono: '🐈', hex: '#c77d26' },
  4: { nombre: 'Búho', icono: '🦉', hex: '#6b4fa3' },
  5: { nombre: 'Ratón', icono: '🐭', hex: '#8a8f98' },
};
export const TODOS = [1, 2, 3, 4, 5];
export const nombreAnimal = (k) => ANIMALES[k]?.nombre || '?';
// «el oso», «el búho»…
export const elAnimal = (k) => `el ${nombreAnimal(k).toLowerCase()}`;

const lista = (txt) => (txt ? String(txt).split(',').filter(Boolean) : []);
export const orderOf = (s) => lista(s?.order);
export const numeros = (txt) => lista(txt).map(Number);
export const usadasDe = (s, uid) => numeros(s?.usadas?.[uid]);
export const nameOf = (s, players, uid) => players?.[uid]?.name || s?.names?.[uid] || '¿?';
export const huntKey = (s) => `${s.gameId}-${s.round}-${s.retry ?? 0}-${s.hunt}`;
export const winnersOf = (s) => lista(s?.winners);
export const registroDe = (s) => (Array.isArray(s?.registro) ? s.registro : Object.values(s?.registro || {}));

// Jugadores que no han sido comidos esta ronda
export const vivos = (s) => orderOf(s).filter((u) => !s.comidos?.[u]);
// Siguen escondidos: vivos que aún no han revelado su animal en esta cacería
export const escondidos = (s) => vivos(s).filter((u) => s.jugada?.[u] === undefined);
// Quién tiene que responder a la llamada en curso: los escondidos y los que acaban de revelarse en ella
export const deben = (s) => vivos(s).filter((u) => s.jugada?.[u] === undefined || s.resp?.[u] !== undefined);
// Lo que le queda en la mano a un jugador (las jugadas en cacerías anteriores se quedan en la mesa)
export const manoDe = (s, uid) => TODOS.filter((k) => !usadasDe(s, uid).includes(k));
// Animales que puede cazar quien revela `k` en solitario: cualquiera con un número más alto
export const presasDe = (k) => TODOS.filter((p) => p > k);

export function seated(players) {
  return Object.entries(players || {})
    .filter(([, p]) => p?.team)
    .map(([uid, p]) => ({ uid, ...p }))
    .sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0) || a.uid.localeCompare(b.uid));
}

const CACERIA_LIMPIA = { listos: null, jugada: null, resp: null, llama: null, modo: null, base: null, cazador: null, registro: null };

export function setupRound(s, players, round, retry = 0) {
  const list = seated(players).slice(0, MAX_JUGADORES);
  if (list.length < MIN_JUGADORES) return { phase: 'lobby' };
  const names = { ...(s.names || {}) };
  const score = { ...(s.score || {}) };
  for (const p of list) { names[p.uid] = p.name || names[p.uid] || ''; score[p.uid] = score[p.uid] || 0; }
  return {
    ...CACERIA_LIMPIA,
    phase: 'elegir',
    gameId: s.gameId,
    round,
    retry,
    hunt: 1,
    order: list.map((p) => p.uid).join(','),
    names,
    score,
    comidos: null,
    usadas: null,
    ultima: null,
    result: null,
    winners: null,
  };
}

export function startGame(players) {
  return setupRound({ gameId: Math.random().toString(36).slice(2, 8) }, players, 1);
}

// 1. Elegir animal: el animal va a la zona privada; aquí solo «ya ha elegido» (se puede cambiar hasta el último)
export function listo(s, uid) {
  if (!s || s.phase !== 'elegir' || !vivos(s).includes(uid)) return undefined;
  const listos = { ...(s.listos || {}), [uid]: true };
  if (!vivos(s).every((u) => listos[u])) return { ...s, listos };
  return { ...s, listos, phase: 'cantar', llama: 1, modo: 'animal', base: null, resp: null, jugada: null, registro: [] };
}

// 2. Cantar: el móvil de cada jugador responde con su animal; solo se publica si coincide
export function responder(s, uid, carta) {
  if (!s || s.phase !== 'cantar' || !deben(s).includes(uid) || s.resp?.[uid] !== undefined) return undefined;
  if (!manoDe(s, uid).includes(carta)) return undefined;
  const si = carta === s.llama;
  const t = {
    ...s,
    resp: { ...(s.resp || {}), [uid]: si ? 's' : 'n' },
    jugada: si ? { ...(s.jugada || {}), [uid]: carta } : (s.jugada || null),
  };
  return resolverSiCompleto(t);
}

function resolverSiCompleto(s) {
  const todos = deben(s);
  if (!todos.every((u) => s.resp?.[u])) return s;
  const si = todos.filter((u) => s.resp[u] === 's');
  const registro = [...registroDe(s)];
  if (s.modo === 'presa') {
    // Los que jugaron la presa quedan comidos para el resto de la ronda
    registro.push({ t: 'p', k: s.llama, c: s.cazador, q: si.join(',') });
    const comidos = { ...(s.comidos || {}) };
    for (const u of si) comidos[u] = true;
    return avanzar({ ...s, registro, comidos: Object.keys(comidos).length ? comidos : null }, s.base);
  }
  registro.push({ t: 'a', k: s.llama, q: si.join(',') });
  // Exactamente uno: caza (salvo el ratón, que no tiene a quién). Ninguno o varios: no pasa nada.
  if (si.length === 1 && presasDe(s.llama).length) return { ...s, registro, phase: 'cazar', cazador: si[0] };
  return avanzar({ ...s, registro }, s.llama);
}

function avanzar(s, desde) {
  const k = desde + 1;
  if (!escondidos(s).length || k > 5) return finCaceria(s);
  return { ...s, phase: 'cantar', llama: k, modo: 'animal', base: null, resp: null, cazador: null };
}

// Quien ha revelado su animal en solitario elige una presa con número más alto
export function cazar(s, uid, presa) {
  if (!s || s.phase !== 'cazar' || s.cazador !== uid || !presasDe(s.llama).includes(presa)) return undefined;
  return resolverSiCompleto({ ...s, phase: 'cantar', modo: 'presa', base: s.llama, llama: presa, resp: null });
}

// 3. Fin de la cacería
function finCaceria(s) {
  const usadas = { ...(s.usadas || {}) };
  for (const [u, k] of Object.entries(s.jugada || {})) usadas[u] = [...numeros(usadas[u]), k].join(',');
  const registro = registroDe(s);
  const ultima = {
    hunt: s.hunt,
    registro,
    jugada: s.jugada || null,
    comidos: registro.filter((e) => e.t === 'p').flatMap((e) => lista(e.q)).join(','),
  };
  const t = { ...s, ...CACERIA_LIMPIA, usadas, ultima };
  if (vivos(t).length <= 1 || s.hunt >= CACERIAS) return finRonda(t);
  return { ...t, phase: 'elegir', hunt: s.hunt + 1 };
}

// Puntos de un superviviente: la suma de los animales que ha jugado en la ronda
export const puntosDe = (s, uid) => usadasDe(s, uid).reduce((a, b) => a + b, 0);

// Reparto de comida al acabar la ronda
export function repartoComida(s) {
  const sup = vivos(s);
  const fichas = {};
  const puntos = {};
  if (sup.length === 1) {
    fichas[sup[0]] = 2;
  } else {
    for (const u of sup) puntos[u] = puntosDe(s, u);
    const max = Math.max(...Object.values(puntos));
    for (const u of sup) fichas[u] = puntos[u] === max ? 2 : 1;
  }
  return { fichas, puntos, solo: sup.length === 1 ? sup[0] : null };
}

// Gana quien llega a 5 o más con más fichas que nadie; si hay empate en cabeza, se sigue jugando
export function ganadores(score) {
  const max = Math.max(0, ...Object.values(score));
  if (max < FICHAS_PARA_GANAR) return [];
  const top = Object.keys(score).filter((u) => score[u] === max);
  return top.length === 1 ? top : [];
}

function finRonda(s) {
  const res = repartoComida(s);
  const score = { ...(s.score || {}) };
  for (const [u, f] of Object.entries(res.fichas)) score[u] = (score[u] || 0) + f;
  const w = ganadores(Object.fromEntries(orderOf(s).map((u) => [u, score[u] || 0])));
  const empate = !w.length && Math.max(0, ...orderOf(s).map((u) => score[u] || 0)) >= FICHAS_PARA_GANAR;
  return {
    ...s,
    score,
    result: { ...res, empate },
    phase: w.length ? 'gameEnd' : 'roundEnd',
    winners: w.length ? w.join(',') : null,
  };
}

export function nextRound(s, players) {
  if (!s || s.phase !== 'roundEnd') return undefined;
  return setupRound(s, players, (s.round || 1) + 1);
}

export const EN_RONDA = ['elegir', 'cantar', 'cazar'];

// Si sale alguien en plena ronda, la ronda empieza de nuevo sin él (las fichas se conservan)
export function afterPlayerLeft(s, players, uid) {
  if (!s || !orderOf(s).includes(uid)) return null;
  if (EN_RONDA.includes(s.phase)) return setupRound(s, players, s.round || 1, (s.retry || 0) + 1);
  if (s.phase === 'roundEnd' && seated(players).length < MIN_JUGADORES) return { phase: 'lobby' };
  return null;
}

export function repetirRonda(s, players) {
  if (!s || !EN_RONDA.includes(s.phase)) return undefined;
  return setupRound(s, players, s.round || 1, (s.retry || 0) + 1);
}

export function clasificacion(s) {
  return orderOf(s).map((u) => ({ uid: u, fichas: s.score?.[u] || 0 })).sort((a, b) => b.fichas - a.fichas);
}

// Frase de un paso de la cacería, para el registro
export function textoPaso(e, nom) {
  const q = lista(e.q);
  const quien = q.map(nom).join(', ');
  const A = ANIMALES[e.k];
  if (e.t === 'p') {
    return q.length
      ? `${nom(e.c)} caza ${elAnimal(e.k)}: se come a ${quien} ${A.icono}`
      : `${nom(e.c)} caza ${elAnimal(e.k)}… pero nadie lo había jugado`;
  }
  if (!q.length) return `${A.icono} ${A.nombre}: nadie`;
  if (q.length > 1) return `${A.icono} ${A.nombre}: ${quien} — no se ponen de acuerdo y nadie caza`;
  if (!presasDe(e.k).length) return `${A.icono} ${A.nombre}: ${quien} — el ratón no caza`;
  return `${A.icono} ${A.nombre}: ${quien} — ¡sale a cazar!`;
}
