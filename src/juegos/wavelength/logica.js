// Reglas de Wavelength como funciones puras sobre el estado de la sala.
// Cada función devuelve el estado nuevo, o undefined si la acción no vale en ese momento
// (así sirven directamente como función de una transacción).
//
// El espectro va de 0 (extremo izquierdo) a 100 (extremo derecho).
// El objetivo lo sortea el móvil del Psíquico y lo guarda en su nodo privado hasta la revelación.
import { enGrupo } from '../../nucleo/asientos.js';

export const TEAMS = ['A', 'B'];
export const other = (t) => (t === 'A' ? 'B' : 'A');
export const DEFAULT_SETTINGS = { pistaEscrita: true, target: 10 };

// Ancho de cada cuña de la diana, en puntos del espectro (5 cuñas: 2-3-4-3-2)
export const CUNA = 4;
export const MAX_PISTA = 60;

export function puntosDe(dial, objetivo) {
  const d = Math.abs(dial - objetivo);
  if (d <= CUNA / 2) return 4;
  if (d <= CUNA * 1.5) return 3;
  if (d <= CUNA * 2.5) return 2;
  return 0;
}

export const clamp = (v) => Math.max(0, Math.min(100, Math.round(Number(v) * 10) / 10 || 0));
export const sortearObjetivo = () => Math.round(Math.random() * 1000) / 10;

// Clave del turno: cambia en cada turno (y si se repite), para que el objetivo sea nuevo
export const turnKey = (s) => `${s.gameId}-${s.turno}`;
export const cartaDe = (s) => (s?.carta ? s.carta.split(',').map(Number) : []);
export const parElegido = (s) => (s?.par === 0 || s?.par === 1 ? cartaDe(s)[s.par] : null);
export const jugadoresDe = (players, team) => enGrupo(players, team);
// El Psíquico es el único móvil de su equipo: tras la pista, su móvil pasa al equipo para mover el dial
export const psiquicoSolo = (s, players) => jugadoresDe(players, s.equipo).length <= 1;
export const EN_TURNO = ['pista', 'equipo', 'lado', 'revelar'];

// ---------- inicio y turnos ----------

export function startGame(players, settings) {
  const s = {
    gameId: Math.random().toString(36).slice(2, 8),
    cfg: { ...DEFAULT_SETTINGS, ...(settings || {}) },
    // El equipo que empieza sale con 0 puntos y el otro con 1
    score: { A: 0, B: 1 },
    turnos: { A: 0, B: 0 },
    turno: 0,
  };
  return nuevoTurno(s, players, 'A');
}

// El Psíquico rota dentro de cada equipo por orden de llegada
function nuevoTurno(s, players, equipo) {
  let team = equipo;
  if (!jugadoresDe(players, team).length) team = other(team);
  const list = jugadoresDe(players, team);
  const n = s.turnos?.[team] ?? 0;
  return {
    phase: 'pista',
    gameId: s.gameId,
    cfg: s.cfg,
    score: s.score,
    turnos: { A: 0, B: 0, ...(s.turnos || {}), [team]: n + 1 },
    turno: (s.turno || 0) + 1,
    equipo: team,
    psiquico: list.length ? list[n % list.length].uid : null,
    usadas: s.usadas || null,
    desempate: s.desempate || null,
    remontada: s.remontada || null,
    ultimo: s.result || s.ultimo || null,
    dial: 50,
  };
}

// El móvil del Psíquico saca una carta (dos espectros) que no haya salido
export function ponerCarta(s, uid, total, azar = Math.random) {
  if (!s || s.phase !== 'pista' || uid !== s.psiquico || s.carta) return undefined;
  const libres = [];
  for (let i = 0; i < total; i++) if (!s.usadas?.['p' + i]) libres.push(i);
  const pool = libres.length >= 2 ? libres : [...Array(total).keys()];
  const a = pool.splice(Math.floor(azar() * pool.length), 1)[0];
  const b = pool[Math.floor(azar() * pool.length)];
  return { ...s, carta: `${a},${b}` };
}

export function elegirPar(s, uid, k) {
  if (!s || s.phase !== 'pista' || uid !== s.psiquico || !s.carta) return undefined;
  if (s.par === 0 || s.par === 1 || (k !== 0 && k !== 1)) return undefined;
  return { ...s, par: k };
}

// `conObjetivo`: el móvil del Psíquico ya tiene el objetivo guardado (si no, no se puede dar la pista)
export function darPista(s, uid, texto, conObjetivo) {
  if (!s || s.phase !== 'pista' || uid !== s.psiquico || parElegido(s) === null || !conObjetivo) return undefined;
  const pista = (texto || '').trim().replace(/\s+/g, ' ').slice(0, MAX_PISTA);
  if (s.cfg?.pistaEscrita && !pista) return undefined;
  return { ...s, phase: 'equipo', pista: pista || null, dial: 50 };
}

// El equipo del Psíquico fija el dial (el Psíquico solo puede si es el único móvil de su equipo)
export function fijarDial(s, uid, team, dial, players) {
  if (!s || s.phase !== 'equipo' || team !== s.equipo) return undefined;
  if (uid === s.psiquico && !psiquicoSolo(s, players)) return undefined;
  const v = clamp(dial);
  return { ...s, phase: 'lado', dial: v, dialFinal: v, fijadoPor: uid };
}

// El otro equipo apuesta si el centro de la diana está a la izquierda o a la derecha del dial
export function elegirLado(s, uid, team, lado) {
  if (!s || s.phase !== 'lado' || team !== other(s.equipo)) return undefined;
  if (lado !== 'izq' && lado !== 'der') return undefined;
  return { ...s, phase: 'revelar', lado, ladoPor: uid };
}

// El móvil del Psíquico desvela el objetivo y se reparten los puntos
export function revelar(s, uid, objetivo) {
  if (!s || s.phase !== 'revelar' || uid !== s.psiquico) return undefined;
  const obj = clamp(objetivo);
  const dial = s.dialFinal ?? s.dial ?? 50;
  const T = s.equipo;
  const O = other(T);
  const puntos = puntosDe(dial, obj);
  const ladoOk = puntos < 4 && ((s.lado === 'izq' && obj < dial) || (s.lado === 'der' && obj > dial));
  const score = { A: 0, B: 0, ...(s.score || {}) };
  score[T] += puntos;
  if (ladoOk) score[O] += 1;

  const usadas = { ...(s.usadas || {}) };
  for (const i of cartaDe(s)) usadas['p' + i] = true;
  const result = {
    turno: s.turno, equipo: T, psiquico: s.psiquico, par: parElegido(s), pista: s.pista || null,
    dial, objetivo: obj, puntos, lado: s.lado || null, ladoOk, rival: ladoOk ? 1 : 0,
  };

  const target = s.cfg?.target || DEFAULT_SETTINGS.target;
  let desempate = s.desempate || null;
  let winner = null;
  let siguiente = O;
  let remontada = null;

  if (desempate) {
    // Muerte súbita: cada equipo juega un turno; gana quien más sume (contando el izquierda/derecha)
    const jugados = (desempate.jugados || 0) + 1;
    if (jugados >= 2) {
      const gA = score.A - desempate.A;
      const gB = score.B - desempate.B;
      if (gA !== gB) winner = gA > gB ? 'A' : 'B';
      else desempate = { A: score.A, B: score.B, jugados: 0 };
    } else {
      desempate = { ...desempate, jugados };
    }
  } else if (score.A >= target || score.B >= target) {
    if (score.A !== score.B) winner = score.A > score.B ? 'A' : 'B';
    else desempate = { A: score.A, B: score.B, jugados: 0 };
  } else if (puntos === 4 && score[T] < score[O]) {
    // Regla de remontada: si aciertas de lleno y sigues perdiendo, vuelves a jugar
    siguiente = T;
    remontada = T;
  }

  return {
    ...s,
    phase: winner ? 'gameEnd' : 'resultado',
    winner,
    score,
    usadas,
    desempate,
    remontada,
    result: { ...result, siguiente, remontada, desempate: !!desempate && !winner },
  };
}

export function siguienteTurno(s, players) {
  if (!s || s.phase !== 'resultado' || !s.result) return undefined;
  return nuevoTurno({ ...s, remontada: null }, players, s.result.siguiente);
}

// Repite el turno con otro Psíquico del mismo equipo, sin puntos (p. ej. si el Psíquico se ha ido
// o ha dado pistas de más). Lo puede hacer un socio.
export function repetirTurno(s, players) {
  if (!s || !EN_TURNO.includes(s.phase)) return undefined;
  return nuevoTurno({ ...s, result: null }, players, s.equipo);
}

// Si sale (o expulsan) al Psíquico en pleno turno, el turno pasa a otro Psíquico de su equipo
export function afterPlayerLeft(s, players, uid) {
  if (!s || !EN_TURNO.includes(s.phase) || s.psiquico !== uid) return null;
  return repetirTurno(s, players) || null;
}
