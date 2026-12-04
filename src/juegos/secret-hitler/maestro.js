// El «máster» de Secret Hitler: el único dispositivo que conoce los roles y el orden del mazo.
// Es la tele si hay una pantalla activa; si no, el primer móvil (que lo sabe todo: hay que fiarse).
// Todo es puro: procesar() recibe el estado y los datos privados del máster (m) y devuelve qué
// escribir. Quien lo llama lo escribe de una vez (una sola actualización atómica).
//
// m (en secrets/{sala}/{máster}/m) = { gk, roles: 'LFHLL…' (en el orden de la mesa), mazo: 'FLF…',
//   mano: 'FFL' (las 3 del presidente en curso), hecho: n de la última petición atendida, final }
import * as L from './logica.js';

const barajar = (xs, azar) => {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export const mazoNuevo = (lib, fas, azar = Math.random) =>
  barajar([...'L'.repeat(L.LIB_TOTAL - lib), ...'F'.repeat(L.FAS_TOTAL - fas)], azar).join('');

export function crearMaestro(s, azar = Math.random) {
  const n = L.orderOf(s).length;
  const f = L.FASCISTAS[n];
  const roles = barajar(['H', ...'F'.repeat(f), ...'L'.repeat(n - f - 1)], azar).join('');
  return { gk: s.gameId, roles, mazo: mazoNuevo(0, 0, azar), mano: '', hecho: 0, final: false };
}

export const rolDe = (s, m, uid) => m?.roles?.[L.orderOf(s).indexOf(uid)] || null;
// La carta de partido: Hitler es del partido fascista
export const partidoDe = (rol) => (rol === 'L' ? 'L' : 'F');

// Carta de identidad que recibe cada jugador. Los fascistas conocen a su equipo y a Hitler;
// Hitler solo conoce al fascista en partidas de 5 y 6.
export function cartaDe(s, m, uid) {
  const rol = rolDe(s, m, uid);
  const o = L.orderOf(s);
  const equipo = o.map((u, i) => [u, m.roles[i]]).filter(([u, r]) => u !== uid && r !== 'L');
  let ve = [];
  if (rol === 'F') ve = equipo;
  if (rol === 'H' && o.length <= 6) ve = equipo;
  return { gk: s.gameId, rol, equipo: ve.map(([u, r]) => `${u}:${r}`).join(',') };
}

// Si quedan menos de 3, se baraja con los descartes: todas las que no están en el tablero
function conMazo(m, s, azar) {
  return m.mazo.length >= 3 ? m : { ...m, mazo: mazoNuevo(s.lib, s.fas, azar) };
}

// Devuelve { m, secretos: { uid: { campo: valor } }, publico: { item: valor } } o null si no hay nada que hacer
export function procesar(s, m0, azar = Math.random) {
  if (!s?.gameId || !s.pide) return null;
  // Fin de la partida: se desvelan todos los roles
  if (s.phase === 'gameEnd') {
    if (!m0 || m0.gk !== s.gameId || m0.final) return null;
    return { m: { ...m0, final: true }, secretos: {}, publico: { roles: m0.roles } };
  }
  const p = s.pide;
  if (p.tipo === 'reparto') {
    if (s.phase !== 'reparto' || (m0 && m0.gk === s.gameId)) return null;
    const m = crearMaestro(s, azar);
    const secretos = {};
    for (const u of L.orderOf(s)) secretos[u] = { carta: cartaDe(s, m, u), mano: null, ver: null, inv: null };
    return { m, secretos, publico: { r0: 'ok' } };
  }
  if (!m0 || m0.gk !== s.gameId || p.n <= (m0.hecho ?? -1)) return null;
  const r = { m: { ...m0, hecho: p.n }, secretos: {}, publico: {} };
  const gk = s.gameId;

  if (p.tipo === 'gobierno') {
    if (p.hitler && rolDe(s, m0, s.canc) === 'H') { r.publico[`r${p.n}`] = 'H'; return r; }
    const m = conMazo(r.m, s, azar);
    const cartas = m.mazo.slice(0, 3);
    r.m = { ...m, mazo: m.mazo.slice(3), mano: cartas };
    r.secretos[s.pres] = { mano: { gk, n: p.n, cartas } };
    r.publico[`r${p.n}`] = 'ok';
    return r;
  }
  if (p.tipo === 'canciller') {
    const cartas = [...(m0.mano || '')].filter((_, i) => i !== p.i).join('');
    r.secretos[s.canc] = { mano: { gk, n: p.n, cartas } };
    return r;
  }
  if (p.tipo === 'caos') {
    const m = conMazo(r.m, s, azar);
    r.m = { ...m, mazo: m.mazo.slice(1) };
    r.publico[`r${p.n}`] = m.mazo[0];
    return r;
  }
  if (p.tipo === 'ver') {
    const m = conMazo(r.m, s, azar);
    r.m = m;
    r.secretos[s.pres] = { ver: { gk, n: p.n, cartas: m.mazo.slice(0, 3) } };
    return r;
  }
  if (p.tipo === 'investigar') {
    r.secretos[s.pres] = { inv: { gk, n: p.n, uid: p.obj, partido: partidoDe(rolDe(s, m0, p.obj)) } };
    return r;
  }
  if (p.tipo === 'ejecutar') {
    r.publico[`r${p.n}`] = rolDe(s, m0, p.obj) === 'H' ? 'H' : 'no';
    return r;
  }
  return r;
}

// Rutas a escribir de una vez (secretos de cada jugador, datos del máster y respuestas públicas)
export function escrituras(code, s, yo, res) {
  const u = { [`secrets/${code}/${yo}/m`]: res.m };
  for (const [uid, campos] of Object.entries(res.secretos)) {
    for (const [k, v] of Object.entries(campos)) u[`secrets/${code}/${uid}/${k}`] = v;
  }
  for (const [k, v] of Object.entries(res.publico)) u[`rooms/${code}/public/${s.gameId}/${k}`] = v;
  return u;
}
