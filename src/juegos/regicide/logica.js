// Reglas de Regicide (Paul Abrahams, Luke Badger y Andy Richdale; Badgers From Mars) como funciones puras
// sobre el estado de la sala. Cada función devuelve el estado nuevo, o undefined si la acción no vale en
// ese momento (así sirven directamente como función de una transacción).
//
// Es cooperativo: todo (manos, mazo de la taberna, castillo y descarte) vive en `state`, para que cada
// acción (robar con Diamantes para varios, curar con Corazones…) sea una sola transacción. La app solo
// enseña a cada uno su mano; como no hay rivales, no hace falta esconderlas en `secrets`.

export const DEFAULT_SETTINGS = { ayuda: false };
export const MIN_JUGADORES = 1;
export const MAX_JUGADORES = 4;

// Jugadores → [Bufones en la taberna, máximo de cartas en la mano]
export const MESA = { 1: [0, 8], 2: [0, 7], 3: [1, 6], 4: [2, 5] };
export const COMODINES_SOLO = 2;

// ---------- cartas ----------
// Código: palo + rango ('h7', 'd1' = Mascota de Diamantes, 'sJ', 'cK') o Bufón ('X1', 'X2').
export const PALOS = {
  h: { nombre: 'Corazones', simbolo: '♥', rojo: true, poder: 'Cura desde el descarte' },
  d: { nombre: 'Diamantes', simbolo: '♦', rojo: true, poder: 'Roba del mazo' },
  c: { nombre: 'Tréboles', simbolo: '♣', rojo: false, poder: 'Daño doble' },
  s: { nombre: 'Picas', simbolo: '♠', rojo: false, poder: 'Reduce el ataque enemigo' },
};
export const ORDEN_PALOS = ['h', 'd', 'c', 's'];
export const ENEMIGOS = { J: { nombre: 'Jota', ataque: 10, vida: 20 }, Q: { nombre: 'Reina', ataque: 15, vida: 30 }, K: { nombre: 'Rey', ataque: 20, vida: 40 } };

export const esBufon = (c) => c?.[0] === 'X';
export const paloDe = (c) => (esBufon(c) ? null : c[0]);
export const rangoDe = (c) => (esBufon(c) ? 'X' : c.slice(1));
export const esMascota = (c) => rangoDe(c) === '1';
export const esFigura = (c) => ['J', 'Q', 'K'].includes(rangoDe(c));
// Valor de ataque (y para cubrir daño): Mascota 1, Bufón 0, Jota 10, Reina 15, Rey 20
export const valorDe = (c) => (esBufon(c) ? 0 : esFigura(c) ? ENEMIGOS[rangoDe(c)].ataque : Number(rangoDe(c)));
export const etiqueta = (c) => (esBufon(c) ? '🃏' : { 1: 'A', J: 'J', Q: 'Q', K: 'K' }[rangoDe(c)] || rangoDe(c));
export function nombreCarta(c) {
  if (esBufon(c)) return 'Bufón';
  const r = rangoDe(c);
  const p = PALOS[paloDe(c)].nombre;
  if (r === '1') return `Mascota de ${p}`;
  if (esFigura(c)) return `${ENEMIGOS[r].nombre} de ${p}`;
  return `${r} de ${p}`;
}

const NUMEROS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

// Orden en la mano: por palo y de menor a mayor; Bufones al final
export function ordenar(cartas) {
  const k = (c) => (esBufon(c) ? 1000 : ORDEN_PALOS.indexOf(paloDe(c)) * 100 + valorDe(c));
  return [...cartas].sort((x, y) => k(x) - k(y) || x.localeCompare(y));
}

export function barajar(arr, azar = Math.random) {
  const m = [...arr];
  for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(azar() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; }
  return m;
}

// ---------- textos guardados como listas ----------
export const lista = (txt) => (txt ? String(txt).split(',').filter(Boolean) : []);
const texto = (arr) => arr.join(',');
export const orderOf = (s) => lista(s?.order);
export const manoDe = (s, uid) => lista(s?.manos?.[uid]);
export const nameOf = (s, players, uid) => players?.[uid]?.name || s?.names?.[uid] || '¿?';
export const siguienteDe = (s, uid) => { const o = orderOf(s); return o[(o.indexOf(uid) + 1) % o.length]; };
// Jugadas contra el enemigo actual: «uid:c1+c2,uid:X1» en orden
export const mesaDe = (s) => lista(s?.mesa).map((x) => { const i = x.indexOf(':'); return { uid: x.slice(0, i), cartas: x.slice(i + 1).split('+') }; });
const mesaATexto = (m) => m.map((x) => `${x.uid}:${x.cartas.join('+')}`).join(',');

// ---------- enemigo ----------
export const datosEnemigo = (c) => (c ? ENEMIGOS[rangoDe(c)] : null);
// ¿El poder de este palo funciona contra el enemigo actual? (inmune a su palo, salvo con el Bufón)
export const poderActivo = (s, palo) => !!s?.bufon || paloDe(s?.enemigo) !== palo;
// Escudo: todas las Picas jugadas contra este enemigo (por el valor total de su jugada), si no es inmune
export function escudoDe(s) {
  if (!poderActivo(s, 's')) return 0;
  return mesaDe(s).filter((j) => j.cartas.some((c) => paloDe(c) === 's')).reduce((t, j) => t + valorJugada(j.cartas), 0);
}
export const ataqueEfectivo = (s) => Math.max(0, (datosEnemigo(s?.enemigo)?.ataque || 0) - escudoDe(s));
export const vidaRestante = (s) => Math.max(0, (datosEnemigo(s?.enemigo)?.vida || 0) - (s?.danio || 0));

// ---------- jugadas ----------
export const valorJugada = (cartas) => cartas.reduce((t, c) => t + valorDe(c), 0);
export const sumaMano = (cartas) => cartas.reduce((t, c) => t + valorDe(c), 0);

// ¿Se pueden jugar juntas estas cartas? Una sola carta siempre (el Bufón, siempre solo). Mascota + otra
// carta cualquiera (o + otra Mascota). Combos: 2–4 cartas del mismo número que sumen 10 o menos.
export function esJugadaValida(cartas) {
  if (!cartas?.length || new Set(cartas).size !== cartas.length) return false;
  if (cartas.length === 1) return true;
  if (cartas.some(esBufon)) return false;
  if (cartas.length === 2 && cartas.some(esMascota)) return true;
  const r = rangoDe(cartas[0]);
  return cartas.length <= 4 && r !== '1' && !esFigura(cartas[0]) && cartas.every((c) => rangoDe(c) === r) && valorJugada(cartas) <= 10;
}

// Qué haría una jugada: ataque, poderes que se activan (y los anulados por inmunidad), daño y si lo derrota
export function previsualizar(s, cartas) {
  const v = valorJugada(cartas);
  const palos = ORDEN_PALOS.filter((p) => cartas.some((c) => paloDe(c) === p));
  const activos = palos.filter((p) => poderActivo(s, p));
  const inmunes = palos.filter((p) => !activos.includes(p));
  const danio = activos.includes('c') ? v * 2 : v;
  const vida = vidaRestante(s);
  const derrota = !cartas.some(esBufon) && danio >= vida;
  const escudoNuevo = activos.includes('s') ? v : 0;
  const recibe = derrota || cartas.some(esBufon) ? 0 : Math.max(0, ataqueEfectivo(s) - escudoNuevo);
  return { valor: v, palos, activos, inmunes, danio, derrota, justo: derrota && danio === vida, recibe };
}

// ---------- preparación ----------

export function seated(players) {
  return Object.entries(players || {})
    .filter(([, p]) => p?.team)
    .map(([uid, p]) => ({ uid, ...p }))
    .sort((a, b) => (a.joinedAt ?? 0) - (b.joinedAt ?? 0) || a.uid.localeCompare(b.uid));
}

export function nuevaPartida(order, names, cfg, azar = Math.random, gameId = Math.random().toString(36).slice(2, 8)) {
  const n = order.length;
  const [bufones, max] = MESA[n];
  // Castillo: Jotas encima, luego Reinas y debajo Reyes (cada grupo barajado)
  const grupo = (r) => barajar(ORDEN_PALOS.map((p) => `${p}${r}`), azar);
  const castillo = [...grupo('J'), ...grupo('Q'), ...grupo('K')];
  const taberna = barajar([
    ...ORDEN_PALOS.flatMap((p) => NUMEROS.map((r) => `${p}${r}`)),
    ...Array.from({ length: bufones }, (_, i) => `X${i + 1}`),
  ], azar);
  const manos = {};
  for (const u of order) manos[u] = texto(ordenar(taberna.splice(0, max)));
  // Empieza quien haya cometido regicidio más recientemente… o, en su defecto, alguien al azar
  const primero = order[Math.floor(azar() * n)];
  return {
    phase: 'play',
    gameId,
    cfg,
    order: texto(order),
    names,
    solo: n === 1,
    max,
    enemigo: castillo[0],
    castillo: texto(castillo.slice(1)),
    caidos: '',
    taberna: texto(taberna),
    descarte: '',
    manos,
    mesa: '',
    danio: 0,
    bufon: false,
    turn: primero,
    paso: 'atacar',
    pases: 0,
    comodines: 0,
    log: '',
    result: null,
  };
}

export function startGame(players, settings, azar = Math.random) {
  const list = seated(players);
  if (list.length < MIN_JUGADORES || list.length > MAX_JUGADORES) return { phase: 'lobby' };
  const cfg = { ...DEFAULT_SETTINGS, ...(settings || {}) };
  const names = Object.fromEntries(list.map((p) => [p.uid, p.name || '']));
  return nuevaPartida(list.map((p) => p.uid), names, cfg, azar);
}

// ---------- registro de lo que pasa (las últimas líneas) ----------
const MAX_LOG = 8;
export const logDe = (s) => (s?.log ? String(s.log).split('\n') : []);
const anotar = (s, ...lineas) => ({ ...s, log: [...logDe(s), ...lineas].slice(-MAX_LOG).join('\n') });
const nom = (s, u) => s.names?.[u] || '¿?';

// ---------- turnos ----------

// ¿Puede pasar? No en solitario, ni si todos los demás han pasado en su último turno
export const puedePasar = (s) => !s.solo && (s.pases || 0) < orderOf(s).length - 1;
export const quedanComodines = (s) => !!s.solo && (s.comodines || 0) < COMODINES_SOLO;

function perder(s, motivo, texto) {
  return anotar({ ...s, phase: 'gameEnd', result: { gana: false, motivo }, paso: null }, texto);
}

// Paso 1 de `uid`. Si no tiene cartas y no puede pasar, perdéis (en solitario, antes puede usar un Bufón).
function empezarTurno(s, uid) {
  const st = { ...s, turn: uid, paso: 'atacar' };
  if (manoDe(st, uid).length || puedePasar(st) || quedanComodines(st)) return st;
  return perder(st, 'sinJugada', `${nom(st, uid)} no puede jugar ni pasar.`);
}

// Paso 4: el enemigo ataca. Si el escudo lo para todo, turno del siguiente. Si no puede cubrir el daño
// con toda su mano, perdéis (en solitario, antes puede usar un Bufón).
function entrarDefensa(s) {
  const d = ataqueEfectivo(s);
  if (d <= 0) return empezarTurno(anotar(s, 'El escudo de Picas para todo el ataque.'), siguienteDe(s, s.turn));
  const st = { ...s, paso: 'defender' };
  if (sumaMano(manoDe(st, st.turn)) >= d || quedanComodines(st)) return st;
  return perder(st, 'defensa', `${nom(st, st.turn)} no puede cubrir ${d} de daño.`);
}

// ---------- poderes ----------

// Corazones: se baraja el descarte y se ponen N cartas bocabajo debajo del mazo de la taberna
function curar(s, n, azar) {
  const desc = barajar(lista(s.descarte), azar);
  const vuelven = desc.splice(0, n);
  return { s: { ...s, descarte: texto(desc), taberna: texto([...lista(s.taberna), ...vuelven]) }, n: vuelven.length };
}

// Diamantes: roba una carta cada uno empezando por quien juega y en el sentido del reloj, hasta N cartas.
// Quien tiene la mano llena se salta; si el mazo se acaba, no pasa nada.
function robar(s, n, desde) {
  const o = orderOf(s);
  const taberna = lista(s.taberna);
  const manos = { ...s.manos };
  const max = s.max;
  let i = o.indexOf(desde);
  let robadas = 0;
  let saltos = 0;
  while (robadas < n && taberna.length && saltos < o.length) {
    const u = o[i % o.length];
    const mano = lista(manos[u]);
    if (mano.length < max) {
      manos[u] = texto(ordenar([...mano, taberna.shift()]));
      robadas++;
      saltos = 0;
    } else saltos++;
    i++;
  }
  return { s: { ...s, taberna: texto(taberna), manos }, n: robadas };
}

// ---------- acciones ----------

// Paso 1–3: jugar cartas de la mano contra el enemigo
export function atacar(s, uid, cartas, azar = Math.random) {
  if (!s || s.phase !== 'play' || s.turn !== uid || s.paso !== 'atacar') return undefined;
  const mano = manoDe(s, uid);
  if (!cartas.every((c) => mano.includes(c)) || !esJugadaValida(cartas)) return undefined;
  let st = {
    ...s,
    manos: { ...s.manos, [uid]: texto(mano.filter((c) => !cartas.includes(c))) },
    mesa: mesaATexto([...mesaDe(s), { uid, cartas }]),
    pases: 0,
  };

  // Bufón: anula la inmunidad del enemigo; sin daño ni ataque; elige quién va después
  if (esBufon(cartas[0])) {
    st = anotar({ ...st, bufon: true }, `${nom(s, uid)} juega el Bufón: el enemigo pierde su inmunidad.`);
    return st.solo ? empezarTurno(st, uid) : { ...st, paso: 'elegir' };
  }

  // Paso 2: poderes (Corazones antes que Diamantes)
  const p = previsualizar(s, cartas);
  const notas = [];
  if (p.activos.includes('h')) { const r = curar(st, p.valor, azar); st = r.s; notas.push(`cura ${r.n}`); }
  if (p.activos.includes('d')) { const r = robar(st, p.valor, uid); st = r.s; notas.push(`roba ${r.n}`); }
  if (p.activos.includes('c')) notas.push('daño doble');
  if (p.activos.includes('s')) notas.push(`escudo ${p.valor}`);
  if (p.inmunes.length) notas.push(`${p.inmunes.map((x) => PALOS[x].simbolo).join('')} sin efecto (inmune)`);

  // Paso 3: daño
  st = { ...st, danio: (s.danio || 0) + p.danio };
  st = anotar(st, `${nom(s, uid)} ataca con ${cartas.map(etiquetaPalo).join(' + ')}: ${p.danio} de daño${notas.length ? ` (${notas.join(', ')})` : ''}.`);
  if (st.danio < datosEnemigo(s.enemigo).vida) return entrarDefensa(st);
  return derrotar(st, uid);
}

export const etiquetaPalo = (c) => (esBufon(c) ? '🃏' : `${etiqueta(c)}${PALOS[paloDe(c)].simbolo}`);

// Enemigo derrotado: si el daño es exacto, va bocabajo encima de la taberna; si no, al descarte.
// Lo jugado contra él, al descarte. Se descubre el siguiente y quien lo ha derrotado empieza contra él.
function derrotar(s, uid) {
  const e = s.enemigo;
  const exacto = s.danio === datosEnemigo(e).vida;
  const jugadas = mesaDe(s).flatMap((j) => j.cartas);
  let st = {
    ...s,
    descarte: texto([...lista(s.descarte), ...jugadas, ...(exacto ? [] : [e])]),
    taberna: texto([...(exacto ? [e] : []), ...lista(s.taberna)]),
    caidos: texto([...lista(s.caidos), e]),
    mesa: '',
    danio: 0,
    bufon: false,
  };
  st = anotar(st, `¡${nombreCarta(e)} derrotada${exacto ? ' con daño exacto: se une a la taberna' : ''}!`);
  const castillo = lista(s.castillo);
  if (!castillo.length) {
    const usados = s.comodines || 0;
    return anotar({ ...st, enemigo: null, phase: 'gameEnd', paso: null, result: { gana: true, medalla: s.solo ? ['oro', 'plata', 'bronce'][usados] : null } }, '¡Habéis derrotado al último Rey!');
  }
  st = { ...st, enemigo: castillo[0], castillo: texto(castillo.slice(1)) };
  return empezarTurno(anotar(st, `Aparece ${nombreCarta(castillo[0])}.`), uid);
}

// Paso 1: pasar (salta al paso 4)
export function pasar(s, uid) {
  if (!s || s.phase !== 'play' || s.turn !== uid || s.paso !== 'atacar' || !puedePasar(s)) return undefined;
  return entrarDefensa(anotar({ ...s, pases: (s.pases || 0) + 1 }, `${nom(s, uid)} pasa.`));
}

// Tras el Bufón: quien lo jugó elige quién va después (puede ser él mismo)
export function elegirSiguiente(s, uid, siguiente) {
  if (!s || s.phase !== 'play' || s.turn !== uid || s.paso !== 'elegir' || !orderOf(s).includes(siguiente)) return undefined;
  return empezarTurno(anotar(s, `${nom(s, uid)} elige a ${nom(s, siguiente)}.`), siguiente);
}

// ¿Esta selección cubre el daño sin sobrar cartas? Se descartan de una en una y se para al llegar:
// vale si, dejando la más alta para el final, antes de ella aún no se llegaba.
export function defensaValida(cartas, d) {
  if (!cartas.length) return d <= 0;
  const suma = sumaMano(cartas);
  return suma >= d && suma - Math.max(...cartas.map(valorDe)) < d;
}

// Paso 4: descartar cartas por un valor al menos igual al ataque del enemigo
export function defender(s, uid, cartas) {
  if (!s || s.phase !== 'play' || s.turn !== uid || s.paso !== 'defender') return undefined;
  const mano = manoDe(s, uid);
  if (new Set(cartas).size !== cartas.length || !cartas.every((c) => mano.includes(c))) return undefined;
  const d = ataqueEfectivo(s);
  if (!defensaValida(cartas, d)) return undefined;
  const st = anotar({
    ...s,
    manos: { ...s.manos, [uid]: texto(mano.filter((c) => !cartas.includes(c))) },
    descarte: texto([...lista(s.descarte), ...cartas]),
  }, `${nom(s, uid)} recibe ${d} de daño y descarta ${cartas.map(etiquetaPalo).join(' ')}.`);
  return empezarTurno(st, siguienteDe(s, uid));
}

// Solitario: dar la vuelta a un Bufón para descartar la mano y robar hasta 8.
// Al empezar el paso 1 (antes de jugar) o el paso 4 (antes de recibir daño).
export function usarComodin(s, uid) {
  if (!s || s.phase !== 'play' || s.turn !== uid || !quedanComodines(s) || !['atacar', 'defender'].includes(s.paso)) return undefined;
  const mano = manoDe(s, uid);
  const taberna = lista(s.taberna);
  const nueva = taberna.splice(0, s.max);
  let st = anotar({
    ...s,
    comodines: (s.comodines || 0) + 1,
    descarte: texto([...lista(s.descarte), ...mano]),
    taberna: texto(taberna),
    manos: { ...s.manos, [uid]: texto(ordenar(nueva)) },
  }, `Se da la vuelta a un Bufón: mano nueva de ${nueva.length} cartas.`);
  if (st.paso === 'defender') return entrarDefensa(st);
  return empezarTurno(st, uid);
}

// ---------- salidas y repetición ----------

// Si sale (o expulsan) a alguien que juega, la partida empieza de nuevo con los que quedan
export function afterPlayerLeft(s, players, uid) {
  if (!s || s.phase !== 'play' || !orderOf(s).includes(uid)) return null;
  const list = seated(players).filter((p) => p.uid !== uid);
  if (!list.length) return { phase: 'lobby' };
  return startGame(Object.fromEntries(list.map((p) => [p.uid, p])), s.cfg);
}

export function empezarDeNuevo(s, players) {
  if (!s || !['play', 'gameEnd'].includes(s.phase)) return undefined;
  return startGame(players, s.cfg);
}

export const totalCaidos = (s) => lista(s?.caidos).length;
